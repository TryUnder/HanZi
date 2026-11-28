import { describe, expect, it } from "vitest";

import { FsrsFlashcardScheduler } from "./fsrsFlashcardScheduler";

describe("FsrsFlashcardScheduler", () => {
  async function createScheduler() {
    return FsrsFlashcardScheduler.create();
  }

  const now = new Date("2026-11-28T15:00:00.000Z");

  it("creates a new FSRS-7 card", async () => {
    const scheduler = await createScheduler();

    const card = scheduler.createCard(now);

    expect(card).toMatchObject({
      stability: 0,
      stabilityFast: 0,
      difficulty: 0,
      state: 0,
      scheduleStatus: "new",
      dueAt: now.toISOString(),
      lastReviewAt: null,
      reps: 0,
      lapses: 0,
      scheduledDays: 0,
      learningStep: 0,
    });

    expect(card.cardId).toBeTruthy();
  });

  it("reviews a card and returns its updated scheduler state", async () => {
    const scheduler = await createScheduler();
    const card = scheduler.createCard(now);

    const result = scheduler.review({
      card,
      rating: "good",
      now,
    });

    expect(result.card.cardId).toBe(card.cardId);
    expect(result.card.reps).toBe(1);
    expect(result.card.lastReviewAt).toBe(now.toISOString());
    expect(result.card.dueAt).not.toBe(card.dueAt);

    expect(result.reviewLog).toEqual({
      rating: "good",
      reviewedAt: now.toISOString(),
      previousDueAt: card.dueAt,
      previousState: card.state,
    });
  });

  it("preserves the original card when reviewing it", async () => {
    const scheduler = await createScheduler();
    const card = scheduler.createCard(now);

    const originalCard = structuredClone(card);

    scheduler.review({
      card,
      rating: "good",
      now,
    });

    expect(card).toEqual(originalCard);
  });

  it("supports all four FSRS ratings", async () => {
    const scheduler = await createScheduler();

    const ratings = ["again", "hard", "good", "easy"] as const;

    for (const rating of ratings) {
      const card = scheduler.createCard(now);

      const result = scheduler.review({
        card,
        rating,
        now,
      });

      expect(result.reviewLog.rating).toBe(rating);
      expect(result.card.cardId).toBe(card.cardId);
      expect(result.card.reps).toBe(1);
    }
  });

  it("can review a previously reviewed card", async () => {
    const scheduler = await createScheduler();

    const firstCard = scheduler.createCard(now);

    const firstReview = scheduler.review({
      card: firstCard,
      rating: "good",
      now,
    });

    const secondReviewTime = new Date(
      "2026-11-28T15:10:00.000Z",
    );

    const secondReview = scheduler.review({
      card: firstReview.card,
      rating: "good",
      now: secondReviewTime,
    });

    expect(secondReview.card.cardId).toBe(firstCard.cardId);
    expect(secondReview.card.reps).toBe(2);
    expect(secondReview.card.lastReviewAt).toBe(
      secondReviewTime.toISOString(),
    );
  });
});