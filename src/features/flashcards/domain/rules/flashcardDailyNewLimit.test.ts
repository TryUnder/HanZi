import { describe, expect, it } from "vitest";

import {
  DEFAULT_FLASHCARDS_DAILY_NEW_LIMIT,
  getFlashcardsDailyNewLimit,
} from "./flashcardDailyNewLimit";

describe("getFlashcardsDailyNewLimit", () => {
  it("uses the default limit when the setting is missing", () => {
    expect(getFlashcardsDailyNewLimit({})).toBe(2);
  });

  it("returns the configured limit", () => {
    expect(
      getFlashcardsDailyNewLimit({
        flashcardsDailyNewLimit: 5,
      }),
    ).toBe(5);
  });

  it("allows disabling new cards with zero", () => {
    expect(
      getFlashcardsDailyNewLimit({
        flashcardsDailyNewLimit: 0,
      }),
    ).toBe(0);
  });

  it("uses the default limit for negative values", () => {
    expect(
      getFlashcardsDailyNewLimit({
        flashcardsDailyNewLimit: -1,
      }),
    ).toBe(DEFAULT_FLASHCARDS_DAILY_NEW_LIMIT);
  });

  it("uses the default limit for values above the maximum", () => {
    expect(
      getFlashcardsDailyNewLimit({
        flashcardsDailyNewLimit: 51,
      }),
    ).toBe(DEFAULT_FLASHCARDS_DAILY_NEW_LIMIT);
  });

  it("uses the default limit for non-integer values", () => {
    expect(
      getFlashcardsDailyNewLimit({
        flashcardsDailyNewLimit: 2.5,
      }),
    ).toBe(DEFAULT_FLASHCARDS_DAILY_NEW_LIMIT);
  });

  it("uses the default limit for values of an incorrect type", () => {
    expect(
      getFlashcardsDailyNewLimit({
        flashcardsDailyNewLimit: "3",
      }),
    ).toBe(DEFAULT_FLASHCARDS_DAILY_NEW_LIMIT);
  });
});
