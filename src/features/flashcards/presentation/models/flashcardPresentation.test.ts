import { describe, expect, it } from "vitest";

import { resolveFlashcardPresentation } from "./flashcardPresentation";

describe("resolveFlashcardPresentation", () => {
  describe("character cards", () => {
    it("creates a Chinese-to-meaning card without revealing Pinyin on the front", () => {
      const result = resolveFlashcardPresentation(
        { kind: "character", id: "ni" },
        "chinese-to-meaning",
      );

      expect(result).not.toBeNull();
      expect(result?.direction).toBe("chinese-to-meaning");

      expect(result?.front.primary).toBe("你");
      expect(result?.front.secondary).toBeNull();
      expect(result?.front.details).toEqual([]);

      expect(result?.back.primary).toBe("ty");
      expect(result?.back.secondary).toBeNull();
      expect(result?.back.details).toEqual([
        {
          label: "Pinyin",
          value: "nǐ",
        },
      ]);
    });

    it("creates a meaning-to-Chinese card without revealing Pinyin on the front", () => {
      const result = resolveFlashcardPresentation(
        { kind: "character", id: "ni" },
        "meaning-to-chinese",
      );

      expect(result).not.toBeNull();
      expect(result?.direction).toBe("meaning-to-chinese");

      expect(result?.front.primary).toBe("ty");
      expect(result?.front.secondary).toBeNull();
      expect(result?.front.details).toEqual([]);

      expect(result?.back.primary).toBe("你");
      expect(result?.back.details).toEqual([
        {
          label: "Pinyin",
          value: "nǐ",
        },
      ]);
    });
  });

  describe("vocabulary cards", () => {
    it("creates a Chinese-to-meaning card with reading details on the back", () => {
      const result = resolveFlashcardPresentation(
        { kind: "vocabulary", id: "vocab-4e00" },
        "chinese-to-meaning",
      );

      expect(result).not.toBeNull();
      expect(result?.direction).toBe("chinese-to-meaning");

      expect(result?.front.primary).toBe("一");
      expect(result?.front.details).toEqual([]);

      expect(result?.back.primary.length).toBeGreaterThan(0);
      expect(result?.back.details.length).toBeGreaterThan(0);
      expect(
        result?.back.details.some(
          (detail) => detail.label === "yī" && detail.value.length > 0,
        ),
      ).toBe(true);
    });

    it("creates a meaning-to-Chinese card without revealing Pinyin on the front", () => {
      const result = resolveFlashcardPresentation(
        { kind: "vocabulary", id: "vocab-4e00" },
        "meaning-to-chinese",
      );

      expect(result).not.toBeNull();
      expect(result?.direction).toBe("meaning-to-chinese");

      expect(result?.front.primary.length).toBeGreaterThan(0);
      expect(result?.front.secondary).toBeNull();
      expect(result?.front.details).toEqual([]);

      expect(result?.back.primary).toBe("一");
      expect(result?.back.details.some((detail) => detail.label === "yī")).toBe(
        true,
      );
    });
  });

  it("returns null for an unknown character", () => {
    const result = resolveFlashcardPresentation(
      { kind: "character", id: "unknown-character-id" },
      "chinese-to-meaning",
    );

    expect(result).toBeNull();
  });

  it("returns null for an unknown vocabulary item", () => {
    const result = resolveFlashcardPresentation(
      { kind: "vocabulary", id: "unknown-vocabulary-id" },
      "meaning-to-chinese",
    );

    expect(result).toBeNull();
  });
});
