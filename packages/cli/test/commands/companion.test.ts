import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  appendCompanionEvent,
  companionPaths,
  createCompanionSession,
  escapeHtml,
  exportCompanionVisual,
  writeCompanionScreen,
} from "../../src/commands/companion.js";

const roots: string[] = [];
afterEach(() =>
  roots.splice(0).forEach((root) =>
    fs.rmSync(root, { recursive: true, force: true }),
  ),
);

describe("visual companion", () => {
  function temporaryRepo(): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "slc-companion-"));
    roots.push(root);
    return root;
  }

  it("isolates each canvas under a validated session directory", () => {
    const root = temporaryRepo();
    const paths = companionPaths(root, "session-a");
    expect(path.relative(root, paths.sessionDir)).toBe(
      ".trellis/.runtime/visual-companion/session-a",
    );
    expect(() => companionPaths(root, "../escape")).toThrow(/session id/);

    createCompanionSession(root, {
      sessionId: "session-a",
      host: "127.0.0.1",
      port: 55848,
    });
    expect(fs.existsSync(paths.heartbeatFile)).toBe(true);
    expect(JSON.parse(fs.readFileSync(paths.sessionFile, "utf8"))).toMatchObject(
      { sessionId: "session-a", status: "starting" },
    );
  });

  it("escapes untrusted screen content and serves the newest screen", () => {
    const root = temporaryRepo();
    createCompanionSession(root, {
      sessionId: "screen-test",
      host: "127.0.0.1",
      port: 55848,
    });
    writeCompanionScreen(root, "screen-test", {
      title: "Choice <one>",
      body: '<script>alert("x")</script>',
    });
    const paths = companionPaths(root, "screen-test");
    const html = fs.readFileSync(paths.currentScreenFile, "utf8");
    expect(html).toContain("Choice &lt;one&gt;");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>alert");
    expect(escapeHtml("a&b")).toBe("a&amp;b");
  });

  it("renders safe clickable visual options without accepting raw scripts", () => {
    const root = temporaryRepo();
    createCompanionSession(root, {
      sessionId: "options-test",
      host: "127.0.0.1",
      port: 55848,
    });
    writeCompanionScreen(root, "options-test", {
      title: "Choose a layout",
      body: "Compare hierarchy and scanning.",
      kind: "comparison",
      options: [
        { id: "a", title: "Single column", description: "Focused" },
        { id: "b", title: "Split view", description: "Parallel" },
      ],
    });
    const html = fs.readFileSync(
      companionPaths(root, "options-test").currentScreenFile,
      "utf8",
    );
    expect(html).toContain('data-choice="a"');
    expect(html).toContain("/api/events");
    expect(html).toContain("Split view");
  });

  it("records structured events and exports only approved visuals", () => {
    const root = temporaryRepo();
    createCompanionSession(root, {
      sessionId: "export-test",
      host: "127.0.0.1",
      port: 55848,
    });
    writeCompanionScreen(root, "export-test", {
      title: "Architecture",
      body: "API → service → database",
    });
    appendCompanionEvent(root, "export-test", {
      type: "choice",
      value: "option-a",
    });
    expect(() =>
      appendCompanionEvent(root, "export-test", { type: "", value: 1 }),
    ).toThrow(/event type/);

    const taskDir = path.join(root, ".trellis", "tasks", "demo");
    const exported = exportCompanionVisual(
      root,
      "export-test",
      taskDir,
      "architecture",
    );
    expect(path.relative(taskDir, exported.visualFile)).toBe(
      "research/visuals/architecture.html",
    );
    expect(fs.existsSync(exported.provenanceFile)).toBe(true);
    expect(fs.existsSync(path.join(taskDir, "research", "visuals", "events.jsonl"))).toBe(false);
  });
});
