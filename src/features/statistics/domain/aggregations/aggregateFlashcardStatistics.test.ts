import { describe, expect, it } from "vitest";

import type { Flashcard } from "../../../flashcards/domain/types/flashcard";
import type { LearningRecord } from "../../../learning/domain/types/learningRecord";

import { aggregateFlashcardStatistics } from "./aggregateFlashcardStatistics";

const asOf = new Date("2026-11-29T12:00:00.000Z");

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
    item: { kind: "vocabulary", id: "hello" },
    direction: "meaning-to-chinese",
    createdAt: "2026-11-21T10:00:00.000Z",
    updatedAt: "2026-11-28T10:00:00.000Z",
    scheduler: {
      cardId: "card-2",
      stability: 30,
      stabilityFast: 20,
      difficulty: 3,
      state: 2,
      scheduleStatus: "review",
      dueAt: "2026-12-10T10:00:00.000Z",
      lastReviewAt: "2026-11-28T10:00:00.000Z",
      reps: 8,
      lapses: 0,
      scheduledDays: 12,
      learningStep: 0,
    },
  },
  {
    item: { kind: "character", id: "ni" },
    direction: "chinese-to-meaning",
    createdAt: "2026-11-25T10:00:00.000Z",
    updatedAt: "2026-11-25T10:00:00.000Z",
    scheduler: {
      cardId: "card-3",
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
  {
    item: { kind: "character", id: "hao" },
    direction: "meaning-to-chinese",
    createdAt: "2026-11-26T10:00:00.000Z",
    updatedAt: "2026-11-26T10:00:00.000Z",
    scheduler: {
      cardId: "card-4",
      stability: 0,
      stabilityFast: 0,
      difficulty: 5,
      state: 0,
      scheduleStatus: "new",
      dueAt: "2026-11-26T10:00:00.000Z",
      lastReviewAt: null,
      reps: 0,
      lapses: 0,
      scheduledDays: 0,
      learningStep: 0,
    },
  },
];

const records: LearningRecord[] = [
  {
    id: "review-1",
    recordType: "attempt",
    activity: "flashcard",
    item: { kind: "vocabulary", id: "hello" },
    occurredAt: "2026-11-27T10:00:00.000Z",
    details: {
      rating: "again",
      direction: "chinese-to-meaning",
      responseTimeMs: 2000,
    },
  },
  {
    id: "review-2",
    recordType: "attempt",
    activity: "flashcard",
    item: { kind: "vocabulary", id: "hello" },
    occurredAt: "2026-11-28T10:00:00.000Z",
    details: {
      rating: "hard",
      direction: "chinese-to-meaning",
      responseTimeMs: 4000,
    },
  },
  {
    id: "review-3",
    recordType: "attempt",
    activity: "flashcard",
    item: { kind: "vocabulary", id: "hello" },
    occurredAt: "2026-11-28T11:00:00.000Z",
    details: {
      rating: "good",
      direction: "meaning-to-chinese",
      responseTimeMs: 3000,
    },
  },
  {
    id: "review-4",
    recordType: "attempt",
    activity: "flashcard",
    item: { kind: "vocabulary", id: "hello" },
    occurredAt: "2026-11-28T12:00:00.000Z",
    details: {
      rating: "easy",
      direction: "meaning-to-chinese",
    },
  },
  {
    id: "recognition-1",
    recordType: "attempt",
    activity: "recognition",
    item: { kind: "character", id: "ni" },
    occurredAt: "2026-11-28T13:00:00.000Z",
    details: {
      isCorrect: true,
    },
  },
  {
    id: "status-1",
    recordType: "status-changed",
    item: { kind: "character", id: "ni" },
    occurredAt: "2026-11-28T14:00:00.000Z",
    status: "known",
  },
];

describe("aggregateFlashcardStatistics", () => {
  it("calculates total, reviewed, new and due cards", () => {
    const result = aggregateFlashcardStatistics(flashcards, records, asOf);

    expect(result.totalCardCount).toBe(4);
    expect(result.reviewedCardCount).toBe(2);
    expect(result.newCardCount).toBe(2);
    expect(result.dueCardCount).toBe(1);
  });

  it("aggregates review ratings without treating them as objective accuracy", () => {
    const result = aggregateFlashcardStatistics(flashcards, records, asOf);

    expect(result.review).toEqual({
      totalReviews: 4,
      ratings: {
        again: 1,
        hard: 1,
        good: 1,
        easy: 1,
      },
      averageResponseTimeMs: 3000,
    });
  });

  it("aggregates cards independently by learning direction", () => {
    const result = aggregateFlashcardStatistics(flashcards, records, asOf);

    expect(result.directions).toEqual([
      {
        direction: "chinese-to-meaning",
        cardCount: 2,
        reviewedCardCount: 1,
        dueCardCount: 1,
      },
      {
        direction: "meaning-to-chinese",
        cardCount: 2,
        reviewedCardCount: 1,
        dueCardCount: 0,
      },
    ]);
  });

  it("aggregates cards independently by item kind", () => {
    const result = aggregateFlashcardStatistics(flashcards, records, asOf);

    expect(result.kinds).toEqual([
      {
        kind: "character",
        cardCount: 2,
        reviewedCardCount: 0,
      },
      {
        kind: "vocabulary",
        cardCount: 2,
        reviewedCardCount: 2,
      },
    ]);
  });

  it("ranks difficult cards by difficulty and lapses", () => {
    const result = aggregateFlashcardStatistics(flashcards, records, asOf);

    expect(result.difficultCards.map((card) => card.direction)).toEqual([
      "chinese-to-meaning",
      "meaning-to-chinese",
    ]);

    expect(result.difficultCards[0]?.difficulty).toBe(7);
    expect(result.difficultCards[0]?.lapses).toBe(2);
  });

  it("ranks well-known cards by stability", () => {
    const result = aggregateFlashcardStatistics(flashcards, records, asOf);

    expect(result.wellKnownCards.map((card) => card.stability)).toEqual([
      30, 12,
    ]);
  });

  it("groups reviews by UTC calendar day", () => {
    const result = aggregateFlashcardStatistics(flashcards, records, asOf);

    expect(result.dailyActivity).toEqual([
      {
        date: "2026-11-27",
        reviewCount: 1,
        ratings: {
          again: 1,
          hard: 0,
          good: 0,
          easy: 0,
        },
      },
      {
        date: "2026-11-28",
        reviewCount: 3,
        ratings: {
          again: 0,
          hard: 1,
          good: 1,
          easy: 1,
        },
      },
    ]);
  });

  it("returns empty statistics when there are no cards or records", () => {
    const result = aggregateFlashcardStatistics([], [], asOf);

    expect(result.totalCardCount).toBe(0);
    expect(result.reviewedCardCount).toBe(0);
    expect(result.newCardCount).toBe(0);
    expect(result.dueCardCount).toBe(0);
    expect(result.review.totalReviews).toBe(0);
    expect(result.review.averageResponseTimeMs).toBeNull();
    expect(result.difficultCards).toHaveLength(0);
    expect(result.wellKnownCards).toHaveLength(0);
    expect(result.dailyActivity).toHaveLength(0);
  });

  it("ignores non-flashcard records", () => {
    const result = aggregateFlashcardStatistics(
      [],
      records.filter(
        (record) =>
          record.recordType !== "attempt" || record.activity !== "flashcard",
      ),
      asOf,
    );

    expect(result.review.totalReviews).toBe(0);
    expect(result.dailyActivity).toHaveLength(0);
  });

  it("ignores legacy flashcard records without a direction", () => {
    const legacyRecord: LearningRecord = {
      id: "legacy-review",
      recordType: "attempt",
      activity: "flashcard",
      item: { kind: "vocabulary", id: "hello" },
      occurredAt: "2026-11-28T15:00:00.000Z",
      details: {
        rating: "good",
        responseTimeMs: 1500,
      },
    };

    const result = aggregateFlashcardStatistics(
      flashcards,
      [legacyRecord],
      asOf,
    );

    expect(result.review.totalReviews).toBe(0);
    expect(result.review.ratings.good).toBe(0);
    expect(result.dailyActivity).toHaveLength(0);
  });
});
