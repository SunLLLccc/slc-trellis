import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const TEMPLATE_SCRIPTS = path.resolve(
  __dirname,
  "../../src/templates/trellis/scripts",
);

function hasPython(): boolean {
  try {
    execFileSync("python3", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.skipIf(!hasPython())("PRD Grill gate", () => {
  let repo: string;
  let taskDir: string;

  beforeEach(() => {
    repo = fs.mkdtempSync(path.join(os.tmpdir(), "trellis-prd-grill-"));
    fs.mkdirSync(path.join(repo, ".trellis", "scripts"), { recursive: true });
    fs.cpSync(TEMPLATE_SCRIPTS, path.join(repo, ".trellis", "scripts"), {
      recursive: true,
    });
    taskDir = path.join(repo, ".trellis", "tasks", "complex-task");
    fs.mkdirSync(taskDir, { recursive: true });
    fs.writeFileSync(path.join(taskDir, "prd.md"), "# PRD\n\n## Goal\nShip safely.\n");
    fs.writeFileSync(
      path.join(taskDir, "task.json"),
      `${JSON.stringify({ title: "Complex", status: "planning", meta: {} }, null, 2)}\n`,
    );
  });

  afterEach(() => fs.rmSync(repo, { recursive: true, force: true }));

  function runGrill(...args: string[]): ReturnType<typeof spawnSync> {
    return spawnSync("python3", [".trellis/scripts/prd_grill.py", ...args], {
      cwd: repo,
      encoding: "utf8",
    });
  }

  function runStart(): ReturnType<typeof spawnSync> {
    return spawnSync(
      "python3",
      [".trellis/scripts/task.py", "start", ".trellis/tasks/complex-task"],
      { cwd: repo, encoding: "utf8", env: { ...process.env, TRELLIS_CONTEXT_ID: "test" } },
    );
  }

  it("fails closed until a required complex PRD has a fresh passed review", () => {
    expect(runGrill("require", ".trellis/tasks/complex-task").status).toBe(0);
    const blocked = runStart();
    expect(blocked.status).toBe(1);
    expect(blocked.stderr).toContain("PRD Grill gate");

    const reviewDir = path.join(taskDir, "research");
    fs.mkdirSync(reviewDir, { recursive: true });
    fs.writeFileSync(
      path.join(reviewDir, "prd-grill.md"),
      "# PRD Grill Review\n\n## Coverage\nResolved.\n\n## Evidence\nVerified.\n\n## Remaining Risks\nNone.\n\n## User Confirmation\nApproved.\n",
    );
    expect(runGrill("pass", ".trellis/tasks/complex-task").status).toBe(0);
    expect(runStart().status).toBe(0);

    const data = JSON.parse(fs.readFileSync(path.join(taskDir, "task.json"), "utf8"));
    expect(data.prd_grill.status).toBe("passed");
    expect(data.prd_grill.prd_digest).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(data.prd_grill.review_path).toBe("research/prd-grill.md");
  });

  it("marks a passed review stale when normalized PRD content changes", () => {
    fs.mkdirSync(path.join(taskDir, "research"));
    fs.writeFileSync(
      path.join(taskDir, "research", "prd-grill.md"),
      "# PRD Grill Review\n\n## Coverage\nDone\n\n## Evidence\nDone\n\n## Remaining Risks\nNone\n\n## User Confirmation\nYes\n",
    );
    runGrill("require", ".trellis/tasks/complex-task");
    expect(runGrill("pass", ".trellis/tasks/complex-task").status).toBe(0);
    fs.appendFileSync(path.join(taskDir, "prd.md"), "\nNew requirement.\n");

    const status = runGrill("status", ".trellis/tasks/complex-task", "--json");
    expect(status.status).toBe(1);
    expect(JSON.parse(status.stdout).status).toBe("stale");
    expect(runStart().status).toBe(1);
  });

  it("allows an explicit lightweight skip but never skips a required review", () => {
    expect(runGrill("skip", ".trellis/tasks/complex-task", "--lightweight").status).toBe(0);
    expect(runStart().status).toBe(0);

    const other = path.join(repo, ".trellis", "tasks", "required-task");
    fs.mkdirSync(other, { recursive: true });
    fs.writeFileSync(path.join(other, "prd.md"), "# Required\n");
    fs.writeFileSync(path.join(other, "task.json"), '{"status":"planning"}\n');
    runGrill("require", ".trellis/tasks/required-task");
    const rejected = runGrill("skip", ".trellis/tasks/required-task", "--lightweight");
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain("cannot be skipped");
  });
});
