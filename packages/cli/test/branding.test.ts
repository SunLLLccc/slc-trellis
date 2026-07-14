import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PACKAGE_NAME } from "../src/constants/version.js";

interface PackageJson {
  name: string;
  bin: Record<string, string>;
  repository: { url: string };
}

const testDir = path.dirname(fileURLToPath(import.meta.url));
const packageJson = JSON.parse(
  fs.readFileSync(path.resolve(testDir, "../package.json"), "utf-8"),
) as PackageJson;

describe("slc-trellis distribution branding", () => {
  it("publishes the independent package name", () => {
    expect(PACKAGE_NAME).toBe("slc-trellis");
    expect(packageJson.name).toBe("slc-trellis");
  });

  it("registers only the slc-trellis binaries", () => {
    expect(packageJson.bin).toEqual({
      "slc-trellis": "./bin/trellis.js",
      slctl: "./bin/trellis.js",
    });
    expect(packageJson.bin).not.toHaveProperty("trellis");
    expect(packageJson.bin).not.toHaveProperty("tl");
  });

  it("points package metadata at the slc-trellis repository", () => {
    expect(packageJson.repository.url).toBe(
      "https://github.com/SunLLLccc/slc-trellis.git",
    );
  });
});
