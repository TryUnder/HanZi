import { describe, expect, it } from "vitest";

import { isLearningSession } from "./learningSessionValidation";

const validSession = {
  id: "session-1",
  exerciseType: "flashcards",
  status: "in-progress",
  startedAt: "2026-11-28T12:00:00.000Z",
  completedAt: null,
  totalItems: 2,
  completedItems: 0,
};

describe("isLearningSession", () => {
  it("accepts a valid session without exercise data", () => {
    expect(isLearningSession(validSession)).toBe(true);
  });

  it("accepts a session with JSON exercise data", () => {
    expect(
      isLearningSession({
        ...validSession,
        exerciseData: {
          cards: [
            {
              flashcardId: "card-1",
              status: "pending",
            },
            {
              flashcardId: "card-2",
              status: "completed",
            },
          ],
          settings: {
            direction: "chinese-to-meaning",
          },
        },
      }),
    ).toBe(true);
  });

  it("rejects exercise data that is not an object", () => {
    expect(
      isLearningSession({
        ...validSession,
        exerciseData: ["card-1"],
      }),
    ).toBe(false);
  });

  it("rejects exercise data containing non-JSON values", () => {
    expect(
      isLearningSession({
        ...validSession,
        exerciseData: {
          createdAt: new Date(),
        },
      }),
    ).toBe(false);
  });

  it("rejects exercise data containing non-finite numbers", () => {
    expect(
      isLearningSession({
        ...validSession,
        exerciseData: {
          progress: Number.NaN,
        },
      }),
    ).toBe(false);
  });

  it("accepts legacy sessions with a learning context", () => {
    expect(
      isLearningSession({
        ...validSession,
        exerciseType: "writing-practice",
        context: {
          courseId: "hsk-1",
          lessonId: "lesson-1",
          activityId: "writing",
        },
      }),
    ).toBe(true);
  });
});
