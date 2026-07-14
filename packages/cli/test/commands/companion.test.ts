import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { companionPaths, writeCompanionCanvas } from "../../src/commands/companion.js";

const roots: string[] = [];
afterEach(() => roots.splice(0).forEach((root) => fs.rmSync(root, { recursive: true, force: true })));

describe("visual companion", () => {
  it("stores its canvas only under the Trellis runtime directory", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "slc-companion-"));
    roots.push(root);
    const paths = companionPaths(root);
    expect(path.relative(root, paths.runtimeDir)).toBe(".trellis/.runtime/visual-companion");
    writeCompanionCanvas(root);
    expect(fs.readFileSync(paths.canvasFile, "utf8")).toContain("Visual Companion");
  });
});
