import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import type { Command } from "commander";

const DEFAULT_PORT = 55848;

export interface CompanionPaths {
  runtimeDir: string;
  canvasFile: string;
  pidFile: string;
  portFile: string;
}

export function companionPaths(cwd: string): CompanionPaths {
  const runtimeDir = path.join(cwd, ".trellis", ".runtime", "visual-companion");
  return {
    runtimeDir,
    canvasFile: path.join(runtimeDir, "index.html"),
    pidFile: path.join(runtimeDir, "server.pid"),
    portFile: path.join(runtimeDir, "server.port"),
  };
}

export function writeCompanionCanvas(cwd: string): CompanionPaths {
  const paths = companionPaths(cwd);
  fs.mkdirSync(paths.runtimeDir, { recursive: true });
  if (!fs.existsSync(paths.canvasFile)) {
    fs.writeFileSync(paths.canvasFile, `<!doctype html><html><head><meta charset="utf-8"><title>Visual Companion</title><style>body{font-family:system-ui;margin:0;background:#f5f3ee;color:#23211d}main{max-width:960px;margin:8vh auto;padding:40px;background:white;border:1px solid #ddd6c8;border-radius:18px}h1{font-size:42px}section{min-height:240px;border:2px dashed #c8bfae;border-radius:12px;padding:24px}</style></head><body><main><h1>Visual Companion</h1><p>Use this local canvas for Trellis brainstorm diagrams, wireframes, alternatives, and decision notes.</p><section contenteditable="true">Start sketching here…</section></main></body></html>`, "utf8");
  }
  return paths;
}

function isAlive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function readPid(pidFile: string): number | undefined {
  if (!fs.existsSync(pidFile)) return undefined;
  const pid = Number(fs.readFileSync(pidFile, "utf8"));
  return Number.isInteger(pid) && pid > 0 ? pid : undefined;
}

function serve(cwd: string, port: number): void {
  const paths = writeCompanionCanvas(cwd);
  const server = http.createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    response.end(fs.readFileSync(paths.canvasFile));
  });
  server.listen(port, "127.0.0.1", () => {
    fs.writeFileSync(paths.pidFile, String(process.pid));
    fs.writeFileSync(paths.portFile, String(port));
  });
  const close = (): void => {
    server.close(() => process.exit(0));
  };
  process.on("SIGTERM", close);
  process.on("SIGINT", close);
}

export function registerCompanionCommand(program: Command): void {
  const companion = program.command("companion").description("Run the local Visual Companion canvas");
  companion.command("start").option("-p, --port <port>", "localhost port", String(DEFAULT_PORT)).action((options: { port: string }) => {
    const cwd = process.cwd();
    const paths = writeCompanionCanvas(cwd);
    const currentPid = readPid(paths.pidFile);
    if (currentPid && isAlive(currentPid)) {
      console.log(`Visual Companion is already running (pid ${currentPid}).`);
      return;
    }
    const port = Number(options.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`Invalid port: ${options.port}`);
    const child = spawn(process.execPath, [process.argv[1] ?? "", "companion", "serve", "--port", String(port)], { cwd, detached: true, stdio: "ignore" });
    child.unref();
    console.log(`Visual Companion starting at http://127.0.0.1:${port}/`);
  });
  companion.command("status").action(() => {
    const paths = companionPaths(process.cwd());
    const pid = readPid(paths.pidFile);
    const port = fs.existsSync(paths.portFile) ? fs.readFileSync(paths.portFile, "utf8").trim() : String(DEFAULT_PORT);
    console.log(pid && isAlive(pid) ? `running pid=${pid} url=http://127.0.0.1:${port}/` : "stopped");
  });
  companion.command("stop").action(() => {
    const paths = companionPaths(process.cwd());
    const pid = readPid(paths.pidFile);
    if (pid && isAlive(pid)) process.kill(pid, "SIGTERM");
    fs.rmSync(paths.pidFile, { force: true });
    fs.rmSync(paths.portFile, { force: true });
    console.log("Visual Companion stopped.");
  });
  companion.command("serve", { hidden: true }).option("-p, --port <port>", "localhost port", String(DEFAULT_PORT)).action((options: { port: string }) => serve(process.cwd(), Number(options.port)));
}
