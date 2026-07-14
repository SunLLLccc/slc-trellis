import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  collectPlatformTemplates,
  PLATFORM_IDS,
} from "../src/configurators/index.js";
import { getSkillTemplates } from "../src/templates/common/index.js";
import { workflowMdTemplate } from "../src/templates/trellis/index.js";
import { TEMPLATE_INDEX_URL } from "../src/utils/template-fetcher.js";

describe("slc-trellis custom workflow", () => {
  it("ships prd-grill as one shared cross-platform skill", () => {
    const skill = getSkillTemplates().find(({ name }) => name === "prd-grill");
    expect(skill?.content).toContain("PRD digest");
    expect(skill?.content).toContain("must not implement");
    expect(skill?.content).toContain("stale");
    expect(skill?.content).toContain("prd_grill.py require");
    expect(skill?.content).toContain("research/prd-grill.md");
    expect(skill?.content).toContain("prd_grill.py pass");

    for (const platform of PLATFORM_IDS) {
      const templates = collectPlatformTemplates(platform);
      if (!templates) continue;
      expect(
        [...templates.keys()].some((file) =>
          file.includes("trellis-prd-grill"),
        ),
        `${platform} must receive trellis-prd-grill`,
      ).toBe(true);
    }
  });

  it("brainstorm hands complex PRDs to prd-grill and supports the visual companion", () => {
    const root = path.resolve(
      import.meta.dirname,
      "../src/templates/common/skills",
    );
    const brainstorm = fs.readFileSync(
      path.join(root, "brainstorm.md"),
      "utf8",
    );
    expect(brainstorm).toContain("trellis-prd-grill");
    expect(brainstorm).toContain("complex tasks");
    expect(brainstorm).toContain("slctl companion start");
    expect(brainstorm).toContain("Visual Companion");
    expect(brainstorm).toContain("prd_grill.py status");
    expect(brainstorm).toContain("explicit consent");
    expect(brainstorm).toContain("text-only");
    expect(brainstorm).toContain("companion export");
    expect(brainstorm).toContain("--json");
  });

  it("uses the independent slc marketplace", () => {
    expect(TEMPLATE_INDEX_URL).toBe(
      "https://raw.githubusercontent.com/SunLLLccc/slc-trellis-marketplace/main/index.json",
    );
  });

  it("keeps the complex-task PRD Grill gate reachable in workflow breadcrumbs", () => {
    expect(workflowMdTemplate).toContain("prd_grill.py require");
    expect(workflowMdTemplate).toContain("prd_grill.py status");
    const planning =
      /\n\[workflow-state:planning\]\n([\s\S]*?)\n\[\/workflow-state:planning\]/.exec(
        workflowMdTemplate,
      )?.[1];
    expect(planning).toContain("PRD Grill");
    expect(planning).toContain("pass the PRD Grill");
  });
});
