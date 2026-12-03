import { describe, expect, it } from "vitest";
import rawExample from "../../configs/example.game-config.json";
import { ConfigLoader, ConfigValidationError } from "../src/core/ConfigLoader";

function cloneExample(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(rawExample)) as Record<string, unknown>;
}

function section(doc: Record<string, unknown>, key: string): Record<string, unknown> {
  return doc[key] as Record<string, unknown>;
}

const loader = new ConfigLoader();

describe("ConfigLoader", () => {
  it("loads the shared example config that ships with the repository", () => {
    const loaded = loader.load(rawExample, "example");
    expect(loaded.source).toBe("example");
    expect(loaded.config.schemaVersion).toMatch(/^1\./);
    expect(loaded.config.kind).toBe("balance");
    expect(loaded.config.meta.name.length).toBeGreaterThan(0);
  });

  it("applies feature flag defaults and document overrides", () => {
    const loaded = loader.load(rawExample);
    expect(loaded.flag("fastProgression")).toBe(rawExample.flags.fastProgression);
    expect(loaded.flag("doesNotExist")).toBe(false);
    expect(loaded.flag("doesNotExist", true)).toBe(true);
    expect(loaded.flags["debugOverlay"]).toBeTypeOf("boolean");
  });

  it("rejects a document without a schemaVersion", () => {
    const doc = cloneExample();
    delete doc["schemaVersion"];
    expect(() => loader.load(doc)).toThrow(ConfigValidationError);
    expect(() => loader.load(doc)).toThrow(/schemaVersion/);
  });

  it("rejects a non-semver schemaVersion", () => {
    const doc = cloneExample();
    doc["schemaVersion"] = "1.0";
    expect(() => loader.load(doc)).toThrow(/semver/);
  });

  it("rejects an unsupported schema major", () => {
    const doc = cloneExample();
    doc["schemaVersion"] = "2.0.0";
    expect(() => loader.load(doc)).toThrow(/unsupported major 2/);
  });

  it("rejects an unknown kind and a missing meta block", () => {
    const badKind = cloneExample();
    badKind["kind"] = "puzzle";
    expect(() => loader.load(badKind)).toThrow(/"balance" or "economy"/);

    const noMeta = cloneExample();
    delete noMeta["meta"];
    expect(() => loader.load(noMeta)).toThrow(/meta: required/);

    const emptyMeta = cloneExample();
    section(emptyMeta, "meta")["description"] = "";
    expect(() => loader.load(emptyMeta)).toThrow(/meta\.description/);
  });

  it("enforces the mobile UI minimums", () => {
    const doc = cloneExample();
    section(doc, "ui")["minTouchTargetPx"] = 32;
    expect(() => loader.load(doc)).toThrow(/minTouchTargetPx: must be >= 44/);

    const smallFont = cloneExample();
    section(smallFont, "ui")["minBodyFontPx"] = 12;
    expect(() => loader.load(smallFont)).toThrow(/minBodyFontPx: must be >= 14/);

    const wrongLanguage = cloneExample();
    section(wrongLanguage, "ui")["language"] = "fr";
    expect(() => loader.load(wrongLanguage)).toThrow(/English-only/);
  });

  it("enforces the restart budget and positive player values", () => {
    const slowRestart = cloneExample();
    section(slowRestart, "loop")["restartMs"] = 5000;
    expect(() => loader.load(slowRestart)).toThrow(/restartMs: must be <= 2000/);

    const weakPlayer = cloneExample();
    section(weakPlayer, "player")["maxHealth"] = 0;
    expect(() => loader.load(weakPlayer)).toThrow(/maxHealth: must be >= 1/);
  });

  it("rejects unknown fields at the top level and in sections", () => {
    const stray = cloneExample();
    stray["balance"] = {};
    expect(() => loader.load(stray)).toThrow(/balance: unknown field/);

    const straySection = cloneExample();
    section(straySection, "loop")["bonusPhaseMs"] = 1000;
    expect(() => loader.load(straySection)).toThrow(/loop\.bonusPhaseMs: unknown field/);
  });

  it("rejects non-boolean flags and non-finite numbers", () => {
    const badFlag = cloneExample();
    badFlag["flags"] = { fastProgression: "yes" };
    expect(() => loader.load(badFlag)).toThrow(/flags\.fastProgression: expected a boolean/);

    const nan = cloneExample();
    section(nan, "player")["moveSpeedPxPerSec"] = Number.NaN;
    expect(() => loader.load(nan)).toThrow(/finite number/);
  });

  it("reports every issue at once instead of the first", () => {
    const doc = cloneExample();
    section(doc, "ui")["minTouchTargetPx"] = 10;
    section(doc, "loop")["restartMs"] = 9000;

    try {
      loader.load(doc);
      throw new Error("expected the loader to reject this document");
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigValidationError);
      const issues = (error as ConfigValidationError).issues;
      expect(issues.length).toBeGreaterThanOrEqual(2);
      expect(issues.join("\n")).toMatch(/minTouchTargetPx/);
      expect(issues.join("\n")).toMatch(/restartMs/);
    }
  });
});
