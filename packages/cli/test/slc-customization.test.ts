import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { collectPlatformTemplates, PLATFORM_IDS } from "../src/configurators/index.js";
import { getSkillTemplates } from "../src/templates/common/index.js";
import { TEMPLATE_INDEX_URL } from "../src/utils/template-fetcher.js";

describe("slc-trellis custom workflow", () => {
  it("ships prd-grill as one shared cross-platform skill", () => {
    const skill = getSkillTemplates().find(({ name }) => name === "prd-grill");
    expect(skill?.content).toContain("PRD digest");
    expect(skill?.content).toContain("must not implement");
    expect(skill?.content).toContain("stale");

    for (const platform of PLATFORM_IDS) {
      const templates = collectPlatformTemplates(platform);
      if (!templates) continue;
      expect(
        [...templates.keys()].some((file) => file.includes("trellis-prd-grill")),
        `${platform} must receive trellis-prd-grill`,
      ).toBe(true);
    }
  });

  it("brainstorm hands complex PRDs to prd-grill and supports the visual companion", () => {
    const root = path.resolve(import.meta.dirname, "../src/templates/common/skills");
    const brainstorm = fs.readFileSync(path.join(root, "brainstorm.md"), "utf8");
    expect(brainstorm).toContain("trellis-prd-grill");
    expect(brainstorm).toContain("complex tasks");
    expect(brainstorm).toContain("slctl companion start");
    expect(brainstorm).toContain("Visual Companion");
  });

  it("uses the slc marketplace bundled in this distribution", () => {
    expect(TEMPLATE_INDEX_URL).toBe(
      "https://raw.githubusercontent.com/SunLLLccc/slc-trellis/main/slc-marketplace/index.json",
    );
    const marketplace = path.resolve(import.meta.dirname, "../../../slc-marketplace");
    const index = JSON.parse(fs.readFileSync(path.join(marketplace, "index.json"), "utf8")) as { templates: { id: string }[] };
    expect(index.templates.map(({ id }) => id)).toEqual(expect.arrayContaining(["java-vue-enterprise", "flink-java-streaming"]));
    expect(fs.readFileSync(path.join(marketplace, "specs/java-vue-enterprise/backend/index.md"), "utf8")).toContain("Java 21");
    expect(fs.readFileSync(path.join(marketplace, "specs/flink-java-streaming/backend/index.md"), "utf8")).toContain("Flink 1.20");
    expect(fs.readFileSync(path.join(marketplace, "specs/flink-java-streaming/backend/index.md"), "utf8")).toContain("Java 11");
  });
});
