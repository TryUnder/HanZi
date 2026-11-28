import { describe, expect, it } from "vitest";

import { isFlashcard } from "./flashcardValidation";
import type { Flashcard } from "../types/flashcard";

describe("isFlashcard", () => {
  const validFlashcard: Flashcard = {
    item: {
      kind: "vocabulary",
      id: "ni-hao",
    },
    direction: "chinese-to-meaning",
    scheduler: {
      cardId: "9b207c6a-9ef6-4a8e-af6c-97f3d369c8af",
      stability: 0,
      stabilityFast: 0,
      difficulty: 0,
      state: 0,
      scheduleStatus: "new",
      dueAt: "2026-11-28T15:00:00.000Z",
      lastReviewAt: null,
      reps: 0,
      lapses: 0,
      scheduledDays: 0,
      learningStep: 0,
    },
    createdAt: "2026-11-28T15:00:00.000Z",
    updatedAt: "2026-11-28T15:00:00.000Z",
  };

  it("accepts a valid flashcard", () => {
    expect(isFlashcard(validFlashcard)).toBe(true);
  });

  it("accepts both flashcard directions", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        direction: "meaning-to-chinese",
      }),
    ).toBe(true);
  });

  it("accepts character references", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        item: {
          kind: "character",
          id: "你",
        },
      }),
    ).toBe(true);
  });

  it("rejects null and non-object values", () => {
    expect(isFlashcard(null)).toBe(false);
    expect(isFlashcard(undefined)).toBe(false);
    expect(isFlashcard("flashcard")).toBe(false);
    expect(isFlashcard(123)).toBe(false);
  });

  it("rejects an invalid item reference", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        item: {
          kind: "unknown",
          id: "ni-hao",
        },
      }),
    ).toBe(false);
  });

  it("rejects an empty item ID", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        item: {
          kind: "vocabulary",
          id: " ",
        },
      }),
    ).toBe(false);
  });

  it("rejects an unsupported direction", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        direction: "pinyin-to-meaning",
      }),
    ).toBe(false);
  });

  it("rejects an incomplete scheduler state", () => {
    const scheduler: Record<string, unknown> = {
      ...validFlashcard.scheduler,
    };

    delete scheduler.stabilityFast;

    expect(
      isFlashcard({
        ...validFlashcard,
        scheduler,
      }),
    ).toBe(false);
  });

  it("rejects negative scheduler values", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        scheduler: {
          ...validFlashcard.scheduler,
          stability: -1,
        },
      }),
    ).toBe(false);
  });

  it("rejects invalid scheduler dates", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        scheduler: {
          ...validFlashcard.scheduler,
          dueAt: "not-a-date",
        },
      }),
    ).toBe(false);
  });

  it("accepts a previously reviewed card", () => {
    expect(
      isFlashcard({
        ...validFlashcard,
        scheduler: {
          ...validFlashcard.scheduler,
          stability: 3.9221,
          stabilityFast: 3.13768,
          difficulty: 3.53072398,
          state: 1,
          scheduleStatus: "learning",
          dueAt: "2026-11-28T15:10:00.000Z",
          lastReviewAt: "2026-11-28T15:00:00.000Z",
          reps: 1,
          scheduledDays: 0.006944444444444444,
          learningStep: 1,
        },
      }),
    ).toBe(true);
  });
});
