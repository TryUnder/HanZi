import { describe, expect, it } from "vitest";

import { resolveLearningItemDisplay } from "./resolveLearningItemDisplay";

describe("resolveLearningItemDisplay", () => {
  it("resolves a character and preserves its complete library data", () => {
    const result = resolveLearningItemDisplay({
      kind: "character",
      id: "ni",
    });

    expect(result).not.toBeNull();

    if (!result || result.kind !== "character") {
      throw new Error("Expected a resolved character.");
    }

    expect(result.data.simplified).toBe("你");
    expect(result.data.pinyin).toBe("nǐ");
    expect(result.data.meaning).toBe("ty");
    expect(result.data.hskLevel).toBe(1);
  });

  it("resolves vocabulary and preserves separate readings", () => {
    const result = resolveLearningItemDisplay({
      kind: "vocabulary",
      id: "vocab-4e00",
    });

    expect(result).not.toBeNull();

    if (!result || result.kind !== "vocabulary") {
      throw new Error("Expected resolved vocabulary.");
    }

    expect(result.data.simplified).toBe("一");
    expect(result.data.readings.length).toBeGreaterThan(0);
    expect(result.data.readings[0]?.pinyin).toBe("yī");
    expect(result.data.meanings.length).toBeGreaterThan(0);
  });

  it("returns null for an unknown character", () => {
    const result = resolveLearningItemDisplay({
      kind: "character",
      id: "unknown-character-id",
    });

    expect(result).toBeNull();
  });

  it("returns null for unknown vocabulary", () => {
    const result = resolveLearningItemDisplay({
      kind: "vocabulary",
      id: "unknown-vocabulary-id",
    });

    expect(result).toBeNull();
  });
});
