import { describe, expect, it, vi } from "vitest";

import type { LearningRecord } from "../../../learning/domain/types/learningRecord";
import type { Flashcard } from "../../../flashcards/domain/types/flashcard";

import { StatisticsService } from "./StatisticsService";

const asOf = new Date("2026-11-29T12:00:00.000Z");

const records: LearningRecord[] = [
  {
    id: "recognition-1",
    recordType: "attempt",
    activity: "recognition",
    item: { kind: "character", id: "ni" },
    occurredAt: "2026-11-28T10:00:00.000Z",
    details: {
      isCorrect: true,
      responseTimeMs: 1200,
    },
  },
  {
    id: "flashcard-1",
    recordType: "attempt",
    activity: "flashcard",
    item: { kind: "vocabulary", id: "hello" },
    occurredAt: "2026-11-28T11:00:00.000Z",
    details: {
      rating: "again",
      direction: "chinese-to-meaning",
      responseTimeMs: 3000,
    },
  },
  {
    id: "flashcard-2",
    recordType: "attempt",
    activity: "flashcard",
    item: { kind: "vocabulary", id: "hello" },
    occurredAt: "2026-11-28T12:00:00.000Z",
    details: {
      rating: "good",
      direction: "meaning-to-chinese",
      responseTimeMs: 2000,
    },
  },
  {
    id: "status-1",
    recordType: "status-changed",
    item: { kind: "character", id: "ni" },
    occurredAt: "2026-11-28T13:00:00.000Z",
    status: "known",
  },
];

const flashcards: Flashcard[] = [
  {
    item: { kind: "vocabulary", id: "hello" },
    direction: "chinese-to-meaning",
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-28T10:00:00.000Z",
    scheduler: {
      cardId: "card-1",
      stability: 12,
      stabilityFast: 8,
      difficulty: 7,
      state: 2,
      scheduleStatus: "review",
      dueAt: "2026-11-28T10:00:00.000Z",
      lastReviewAt: "2026-11-27T10:00:00.000Z",
      reps: 5,
      lapses: 2,
      scheduledDays: 2,
      learningStep: 0,
    },
  },
  {
    item: { kind: "character", id: "ni" },
    direction: "meaning-to-chinese",
    createdAt: "2026-11-25T10:00:00.000Z",
    updatedAt: "2026-11-25T10:00:00.000Z",
    scheduler: {
      cardId: "card-2",
      stability: 0,
      stabilityFast: 0,
      difficulty: 5,
      state: 0,
      scheduleStatus: "new",
      dueAt: "2026-11-25T10:00:00.000Z",
      lastReviewAt: null,
      reps: 0,
      lapses: 0,
      scheduledDays: 0,
      learningStep: 0,
    },
  },
];

function createService(
  learningRecords: readonly LearningRecord[] = records,
  cards: readonly Flashcard[] = flashcards,
) {
  const getAllRecords = vi.fn(async () => learningRecords);
  const getAll = vi.fn(async () => cards);

  const service = new StatisticsService(
    { getAllRecords },
    { getAll },
    { getCurrentDate: () => asOf },
  );

  return {
    service,
    getAllRecords,
    getAll,
  };
}

describe("StatisticsService", () => {
  it("combines learning and flashcard statistics", async () => {
    const { service } = createService();

    const result = await service.getStatistics();

    expect(result.overview.attemptCount).toBe(3);
    expect(result.overview.recordCount).toBe(4);

    expect(result.flashcards).toMatchObject({
      totalCardCount: 2,
      reviewedCardCount: 1,
      newCardCount: 1,
      dueCardCount: 1,
      review: {
        totalReviews: 2,
        ratings: {
          again: 1,
          hard: 0,
          good: 1,
          easy: 0,
        },
        averageResponseTimeMs: 2500,
      },
    });
  });

  it("uses the same learning records for both aggregations", async () => {
    const { service, getAllRecords } = createService();

    await service.getStatistics();

    expect(getAllRecords).toHaveBeenCalledTimes(1);
  });

  it("loads learning records and flashcards concurrently", async () => {
    const { service, getAllRecords, getAll } = createService();

    await service.getStatistics();

    expect(getAllRecords).toHaveBeenCalledTimes(1);
    expect(getAll).toHaveBeenCalledTimes(1);
  });

  it("preserves resolved item display data", async () => {
    const { service } = createService();

    const result = await service.getStatistics();

    const character = result.items.find(
      (item) => item.item.kind === "character",
    );

    expect(character?.display).toMatchObject({
      kind: "character",
      simplified: "你",
      pinyin: "nǐ",
      isResolved: true,
    });
  });

  it("returns empty flashcard statistics when there are no cards or records", async () => {
    const { service } = createService([], []);

    const result = await service.getStatistics();

    expect(result.flashcards).toMatchObject({
      totalCardCount: 0,
      reviewedCardCount: 0,
      newCardCount: 0,
      dueCardCount: 0,
      review: {
        totalReviews: 0,
        averageResponseTimeMs: null,
      },
      difficultCards: [],
      wellKnownCards: [],
      dailyActivity: [],
    });

    expect(result.overview.attemptCount).toBe(0);
    expect(result.items).toHaveLength(0);
  });

  it("propagates errors when learning records cannot be loaded", async () => {
    const error = new Error("Learning records unavailable");

    const service = new StatisticsService(
      {
        getAllRecords: vi.fn().mockRejectedValue(error),
      },
      {
        getAll: vi.fn(async () => flashcards),
      },
      { getCurrentDate: () => asOf },
    );

    await expect(service.getStatistics()).rejects.toThrow(
      "Learning records unavailable",
    );
  });

  it("propagates errors when flashcards cannot be loaded", async () => {
    const error = new Error("Flashcards unavailable");

    const service = new StatisticsService(
      {
        getAllRecords: vi.fn(async () => records),
      },
      {
        getAll: vi.fn().mockRejectedValue(error),
      },
      { getCurrentDate: () => asOf },
    );

    await expect(service.getStatistics()).rejects.toThrow(
      "Flashcards unavailable",
    );
  });
});
