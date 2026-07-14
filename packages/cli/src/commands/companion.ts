import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import type { Command } from "commander";

const DEFAULT_PORT = 55848;
const DEFAULT_HOST = "127.0.0.1";
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const MAX_REQUEST_BYTES = 256 * 1024;
const SESSION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

export interface CompanionPaths {
  runtimeRoot: string;
  activeFile: string;
  sessionDir: string;
  sessionFile: string;
  currentScreenFile: string;
  screensDir: string;
  eventsFile: string;
  heartbeatFile: string;
}

export interface CompanionSessionOptions {
  sessionId: string;
  host: string;
  port: number;
}

export interface CompanionScreen {
  title: string;
  body: string;
  kind?: "document" | "options" | "comparison" | "wireframe";
  options?: CompanionVisualOption[];
}

export interface CompanionVisualOption {
  id: string;
  title: string;
  description: string;
}

export interface CompanionEvent {
  type: string;
  value?: unknown;
}

interface SessionRecord {
  sessionId: string;
  status: "starting" | "running" | "stopped" | "orphaned";
  host: string;
  port: number;
  url: string;
  pid: number | null;
  startedAt: string;
  stoppedAt: string | null;
  idleTimeoutMs: number;
}

interface ActiveRecord {
  sessionId: string;
}

export function companionPaths(cwd: string, sessionId: string): CompanionPaths {
  if (!SESSION_ID_PATTERN.test(sessionId)) {
    throw new Error(`Invalid Visual Companion session id: ${sessionId}`);
  }
  const runtimeRoot = path.join(
    cwd,
    ".trellis",
    ".runtime",
    "visual-companion",
  );
  const sessionDir = path.join(runtimeRoot, sessionId);
  return {
    runtimeRoot,
    activeFile: path.join(runtimeRoot, "active.json"),
    sessionDir,
    sessionFile: path.join(sessionDir, "session.json"),
    currentScreenFile: path.join(sessionDir, "current.html"),
    screensDir: path.join(sessionDir, "screens"),
    eventsFile: path.join(sessionDir, "events.jsonl"),
    heartbeatFile: path.join(sessionDir, "heartbeat"),
  };
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function now(): string {
  return new Date().toISOString();
}

function writeJson(file: string, value: unknown): void {
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function readJson<T>(file: string): T | undefined {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return undefined;
  }
}

function renderScreen(screen: CompanionScreen): string {
  const title = escapeHtml(screen.title);
  const body = escapeHtml(screen.body);
  const options = (screen.options ?? [])
    .map(
      (option) =>
        `<button class="option" type="button" data-choice="${escapeHtml(option.id)}"><strong>${escapeHtml(option.title)}</strong><span>${escapeHtml(option.description)}</span></button>`,
    )
    .join("");
  const optionSection = options
    ? `<div class="options ${screen.kind === "comparison" ? "comparison" : ""}">${options}</div>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Visual Companion</title><style>body{font-family:ui-sans-serif,system-ui;margin:0;background:#f5f3ee;color:#23211d}main{max-width:960px;margin:6vh auto;padding:40px;background:#fff;border:1px solid #ddd6c8;border-radius:18px;box-shadow:0 20px 60px #554c3d1a}h1{font-size:40px;margin-top:0}.body{white-space:pre-wrap;line-height:1.65;font-size:18px;border-top:1px solid #e7e0d5;padding-top:24px}.options{display:grid;gap:16px;margin-top:28px}.options.comparison{grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.option{font:inherit;text-align:left;padding:22px;border:2px solid #d8d0c2;border-radius:14px;background:#faf8f4;cursor:pointer}.option:hover,.option.selected{border-color:#6d5f48;background:#f0eadf}.option strong,.option span{display:block}.option span{margin-top:8px;color:#665e52}.hint{color:#756c5d;font-size:13px;margin-top:32px}</style></head><body><main><h1>${title}</h1><div class="body">${body}</div>${optionSection}<p class="hint">Visual Companion is a temporary view. Confirm decisions in the conversation so Trellis can persist them to the PRD.</p></main><script>document.querySelectorAll('.option').forEach((node)=>node.addEventListener('click',async()=>{document.querySelectorAll('.option').forEach((item)=>item.classList.remove('selected'));node.classList.add('selected');await fetch('/api/events',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'choice',value:{choice:node.dataset.choice,text:node.textContent.trim()}})});}));</script></body></html>`;
}

export function createCompanionSession(
  cwd: string,
  options: CompanionSessionOptions,
): CompanionPaths {
  const paths = companionPaths(cwd, options.sessionId);
  fs.mkdirSync(paths.screensDir, { recursive: true });
  const record: SessionRecord = {
    sessionId: options.sessionId,
    status: "starting",
    host: options.host,
    port: options.port,
    url: `http://${options.host}:${options.port}/`,
    pid: null,
    startedAt: now(),
    stoppedAt: null,
    idleTimeoutMs: IDLE_TIMEOUT_MS,
  };
  writeJson(paths.sessionFile, record);
  writeJson(paths.activeFile, { sessionId: options.sessionId });
  fs.writeFileSync(paths.heartbeatFile, record.startedAt, "utf8");
  writeCompanionScreen(cwd, options.sessionId, {
    title: "Visual Companion",
    body: "Waiting for the next visual question…",
  });
  return paths;
}

export function writeCompanionScreen(
  cwd: string,
  sessionId: string,
  screen: CompanionScreen,
): string {
  if (!screen.title.trim() || !screen.body.trim()) {
    throw new Error("Visual Companion screen title and body are required");
  }
  if (
    screen.options?.some(
      (option) =>
        !option.id.trim() ||
        !option.title.trim() ||
        !option.description.trim(),
    )
  ) {
    throw new Error("Visual Companion option fields are required");
  }
  const paths = companionPaths(cwd, sessionId);
  fs.mkdirSync(paths.screensDir, { recursive: true });
  const html = renderScreen(screen);
  const file = path.join(
    paths.screensDir,
    `${Date.now()}-${crypto.randomBytes(3).toString("hex")}.html`,
  );
  fs.writeFileSync(file, html, "utf8");
  fs.writeFileSync(paths.currentScreenFile, html, "utf8");
  touchHeartbeat(paths);
  return file;
}

export function appendCompanionEvent(
  cwd: string,
  sessionId: string,
  event: CompanionEvent,
): void {
  if (!event.type?.trim()) {
    throw new Error("Visual Companion event type is required");
  }
  const paths = companionPaths(cwd, sessionId);
  const payload = { timestamp: now(), type: event.type, value: event.value };
  const line = JSON.stringify(payload);
  if (Buffer.byteLength(line, "utf8") > MAX_REQUEST_BYTES) {
    throw new Error("Visual Companion event is too large");
  }
  fs.appendFileSync(paths.eventsFile, `${line}\n`, "utf8");
  touchHeartbeat(paths);
}

export function exportCompanionVisual(
  cwd: string,
  sessionId: string,
  taskDir: string,
  name: string,
): { visualFile: string; provenanceFile: string } {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(name)) {
    throw new Error(`Invalid visual export name: ${name}`);
  }
  const paths = companionPaths(cwd, sessionId);
  if (!fs.existsSync(paths.currentScreenFile)) {
    throw new Error("Visual Companion has no screen to export");
  }
  const exportDir = path.join(taskDir, "research", "visuals");
  fs.mkdirSync(exportDir, { recursive: true });
  const visualFile = path.join(exportDir, `${name}.html`);
  const provenanceFile = path.join(exportDir, `${name}.provenance.json`);
  fs.copyFileSync(paths.currentScreenFile, visualFile);
  writeJson(provenanceFile, {
    source: "slc-trellis Visual Companion",
    sessionId,
    exportedAt: now(),
    visual: `${name}.html`,
  });
  return { visualFile, provenanceFile };
}

function touchHeartbeat(paths: CompanionPaths): void {
  fs.writeFileSync(paths.heartbeatFile, now(), "utf8");
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function activeSession(
  cwd: string,
): { paths: CompanionPaths; record: SessionRecord } | undefined {
  const root = path.join(cwd, ".trellis", ".runtime", "visual-companion");
  const active = readJson<ActiveRecord>(path.join(root, "active.json"));
  if (!active || !SESSION_ID_PATTERN.test(active.sessionId)) return undefined;
  const paths = companionPaths(cwd, active.sessionId);
  const record = readJson<SessionRecord>(paths.sessionFile);
  if (record?.sessionId !== active.sessionId) return undefined;
  return { paths, record };
}

function cleanupOrphan(cwd: string): void {
  const active = activeSession(cwd);
  if (!active) return;
  if (active.record.pid && isAlive(active.record.pid)) return;
  if (
    active.record.status === "starting" &&
    Date.now() - Date.parse(active.record.startedAt) < 5_000
  ) {
    return;
  }
  active.record.status = "orphaned";
  active.record.stoppedAt = now();
  writeJson(active.paths.sessionFile, active.record);
  fs.rmSync(active.paths.activeFile, { force: true });
}

function parseBody(request: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_REQUEST_BYTES) {
        reject(new Error("request body too large"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown);
      } catch {
        reject(new Error("invalid JSON body"));
      }
    });
    request.on("error", reject);
  });
}

function jsonResponse(
  response: http.ServerResponse,
  status: number,
  value: unknown,
): void {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(`${JSON.stringify(value)}\n`);
}

function serve(cwd: string, options: CompanionSessionOptions): void {
  const paths = companionPaths(cwd, options.sessionId);
  const record = readJson<SessionRecord>(paths.sessionFile);
  if (!record) throw new Error(`Missing Visual Companion session ${options.sessionId}`);
  const server = http.createServer(async (request, response) => {
    try {
      touchHeartbeat(paths);
      if (request.method === "GET" && request.url === "/") {
        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        });
        response.end(fs.readFileSync(paths.currentScreenFile));
        return;
      }
      if (request.method === "GET" && request.url === "/api/status") {
        jsonResponse(response, 200, readJson<SessionRecord>(paths.sessionFile));
        return;
      }
      if (request.method === "POST" && request.url === "/api/events") {
        const body = await parseBody(request);
        if (!body || typeof body !== "object") throw new Error("event must be an object");
        const event = body as CompanionEvent;
        appendCompanionEvent(cwd, options.sessionId, event);
        jsonResponse(response, 202, { accepted: true });
        return;
      }
      if (request.method === "POST" && request.url === "/api/screens") {
        const body = await parseBody(request);
        if (!body || typeof body !== "object") throw new Error("screen must be an object");
        const screen = body as CompanionScreen;
        writeCompanionScreen(cwd, options.sessionId, screen);
        jsonResponse(response, 202, { accepted: true });
        return;
      }
      jsonResponse(response, 404, { error: "not found" });
    } catch (error) {
      jsonResponse(response, 400, {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });
  server.listen(options.port, options.host, () => {
    record.status = "running";
    record.pid = process.pid;
    writeJson(paths.sessionFile, record);
  });
  const timer = setInterval(() => {
    const age = Date.now() - fs.statSync(paths.heartbeatFile).mtimeMs;
    if (age > IDLE_TIMEOUT_MS) close("idle-timeout");
  }, 15_000);
  timer.unref();
  const close = (reason: string): void => {
    clearInterval(timer);
    appendCompanionEvent(cwd, options.sessionId, { type: "server-stop", value: reason });
    record.status = "stopped";
    record.stoppedAt = now();
    writeJson(paths.sessionFile, record);
    const active = readJson<ActiveRecord>(paths.activeFile);
    if (active?.sessionId === options.sessionId) fs.rmSync(paths.activeFile, { force: true });
    server.close(() => process.exit(0));
  };
  process.on("SIGTERM", () => close("signal"));
  process.on("SIGINT", () => close("signal"));
}

function output(value: unknown, asJson: boolean): void {
  console.log(
    asJson
      ? JSON.stringify(value)
      : typeof value === "string"
        ? value
        : JSON.stringify(value, null, 2),
  );
}

export function registerCompanionCommand(program: Command): void {
  const companion = program
    .command("companion")
    .description("Run the local Visual Companion canvas");

  companion
    .command("start")
    .option("-p, --port <port>", "HTTP port", String(DEFAULT_PORT))
    .option("--host <host>", "bind host", DEFAULT_HOST)
    .option("--allow-remote", "allow a non-loopback bind")
    .option("--session <id>", "stable session id")
    .option("--json", "print machine-readable output")
    .action((options: Record<string, unknown>) => {
      const cwd = process.cwd();
      cleanupOrphan(cwd);
      const existing = activeSession(cwd);
      if (existing?.record.pid && isAlive(existing.record.pid)) {
        output(existing.record, Boolean(options.json));
        return;
      }
      const port = Number(options.port);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`Invalid port: ${String(options.port)}`);
      }
      const host = String(options.host ?? DEFAULT_HOST);
      if (host !== "127.0.0.1" && host !== "localhost" && host !== "::1" && !options.allowRemote) {
        throw new Error("Non-loopback binding requires --allow-remote");
      }
      const sessionId = options.session
        ? String(options.session)
        : `${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}`;
      const session = { sessionId, host, port };
      createCompanionSession(cwd, session);
      const child = spawn(
        process.execPath,
        [
          process.argv[1] ?? "",
          "companion",
          "serve",
          "--session",
          sessionId,
          "--host",
          host,
          "--port",
          String(port),
        ],
        { cwd, detached: true, stdio: "ignore" },
      );
      child.unref();
      output(
        {
          status: "starting",
          sessionId,
          url: `http://${host}:${port}/`,
          runtimeDir: path.relative(cwd, companionPaths(cwd, sessionId).sessionDir),
        },
        Boolean(options.json),
      );
    });

  companion
    .command("status")
    .option("--json", "print machine-readable output")
    .action((options: { json?: boolean }) => {
      cleanupOrphan(process.cwd());
      const active = activeSession(process.cwd());
      output(active?.record ?? { status: "stopped" }, Boolean(options.json));
    });

  companion
    .command("stop")
    .option("--json", "print machine-readable output")
    .action((options: { json?: boolean }) => {
      const active = activeSession(process.cwd());
      if (active?.record.pid && isAlive(active.record.pid)) {
        process.kill(active.record.pid, "SIGTERM");
      }
      if (active) fs.rmSync(active.paths.activeFile, { force: true });
      output({ status: "stopped", sessionId: active?.record.sessionId ?? null }, Boolean(options.json));
    });

  companion
    .command("screen")
    .requiredOption("--file <json>", "structured screen JSON file")
    .option("--session <id>", "session id; defaults to active")
    .option("--json", "print machine-readable output")
    .action((options: Record<string, unknown>) => {
      const cwd = process.cwd();
      const active = activeSession(cwd);
      const sessionId = String(options.session ?? active?.record.sessionId ?? "");
      const file = path.resolve(cwd, String(options.file));
      const screen = readJson<CompanionScreen>(file);
      if (!screen) throw new Error(`Invalid Visual Companion screen JSON: ${file}`);
      const screenFile = writeCompanionScreen(cwd, sessionId, screen);
      output(
        { status: "written", sessionId, screen: path.relative(cwd, screenFile) },
        Boolean(options.json),
      );
    });

  companion
    .command("event")
    .requiredOption("--type <type>", "event type")
    .option("--value <value>", "event value")
    .option("--session <id>", "session id; defaults to active")
    .option("--json", "print machine-readable output")
    .action((options: Record<string, unknown>) => {
      const cwd = process.cwd();
      const active = activeSession(cwd);
      const sessionId = String(options.session ?? active?.record.sessionId ?? "");
      appendCompanionEvent(cwd, sessionId, {
        type: String(options.type),
        value: options.value,
      });
      output({ status: "recorded", sessionId }, Boolean(options.json));
    });

  companion
    .command("export")
    .requiredOption("--task <dir>", "active task directory")
    .requiredOption("--name <name>", "export file name")
    .option("--session <id>", "session id; defaults to active")
    .option("--json", "print machine-readable output")
    .action((options: Record<string, unknown>) => {
      const cwd = process.cwd();
      const active = activeSession(cwd);
      const sessionId = String(options.session ?? active?.record.sessionId ?? "");
      const result = exportCompanionVisual(
        cwd,
        sessionId,
        path.resolve(cwd, String(options.task)),
        String(options.name),
      );
      output(
        {
          status: "exported",
          visual: path.relative(cwd, result.visualFile),
          provenance: path.relative(cwd, result.provenanceFile),
        },
        Boolean(options.json),
      );
    });

  companion
    .command("serve", { hidden: true })
    .requiredOption("--session <id>")
    .requiredOption("--host <host>")
    .requiredOption("--port <port>")
    .action((options: { session: string; host: string; port: string }) => {
      serve(process.cwd(), {
        sessionId: options.session,
        host: options.host,
        port: Number(options.port),
      });
    });
}
