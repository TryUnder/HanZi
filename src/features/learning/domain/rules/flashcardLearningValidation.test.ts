import { describe, expect, it } from "vitest";
import { isLearningRecord } from "./learningRecordValidation";

const baseFlashcardRecord = {
  id: "flashcard-record-001",
  item: {
    kind: "character",
    id: "ni",
  },
  occurredAt: "2026-11-28T15:00:00.000Z",
  recordType: "attempt",
  activity: "flashcard",
} as const;

describe("flashcard learning record validation", () => {
  it("accepts a legacy flashcard attempt without direction and mode", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          responseTimeMs: 2400,
        },
      }),
    ).toBe(true);
  });

  it("accepts a My learning attempt with a direction", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          direction: "chinese-to-meaning",
          mode: "my-learning",
          responseTimeMs: 2400,
        },
      }),
    ).toBe(true);
  });

  it("accepts a custom practice attempt", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "easy",
          direction: "meaning-to-chinese",
          mode: "custom-practice",
        },
      }),
    ).toBe(true);
  });

  it.each(["again", "hard", "good", "easy"])(
    "accepts the rating %s",
    (rating) => {
      expect(
        isLearningRecord({
          ...baseFlashcardRecord,
          details: { rating },
        }),
      ).toBe(true);
    },
  );

  it.each(["chinese-to-meaning", "meaning-to-chinese"])(
    "accepts the direction %s",
    (direction) => {
      expect(
        isLearningRecord({
          ...baseFlashcardRecord,
          details: {
            rating: "good",
            direction,
          },
        }),
      ).toBe(true);
    },
  );

  it.each(["my-learning", "custom-practice"])("accepts the mode %s", (mode) => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          mode,
        },
      }),
    ).toBe(true);
  });

  it("rejects an invalid rating", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: { rating: "unknown" },
      }),
    ).toBe(false);
  });

  it("rejects an invalid direction", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          direction: "pinyin-to-meaning",
        },
      }),
    ).toBe(false);
  });

  it("rejects an invalid mode", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          mode: "practice",
        },
      }),
    ).toBe(false);
  });

  it("rejects null direction", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          direction: null,
        },
      }),
    ).toBe(false);
  });

  it("rejects null mode", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          mode: null,
        },
      }),
    ).toBe(false);
  });

  it("rejects a negative response time", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          responseTimeMs: -1,
        },
      }),
    ).toBe(false);
  });

  it("rejects a fractional response time", () => {
    expect(
      isLearningRecord({
        ...baseFlashcardRecord,
        details: {
          rating: "good",
          responseTimeMs: 1200.5,
        },
      }),
    ).toBe(false);
  });
});
