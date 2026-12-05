import { describe, expect, it, vi } from "vitest";

import type { Flashcard } from "../../../flashcards/domain/types/flashcard";
import type { LearningRecord } from "../../../learning/domain/types/learningRecord";
import type { LearningSession } from "../../../learning/domain/types/learningSession";
import type { StatisticsDashboardData } from "../../../statistics/application/types/statisticsDashboardData";
import { LocalStorageDailyStudyPlanRepository } from "../../infrastructure/storage/localStorageDailyStudyPlanRepository";
import { DailyStudyPlanService } from "./DailyStudyPlanService";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

function createEmptyStatistics(): StatisticsDashboardData {
  return {
    overview: {
      recordCount: 0,
      attemptCount: 0,
      statusChangeCount: 0,
      distinctItemCount: 0,
      trackedSessionCount: 0,
      firstActivityAt: null,
      lastActivityAt: null,
    },
    activities: [],
    items: [],
    dailyActivity: [],
    flashcards: {
      totalCardCount: 0,
      reviewedCardCount: 0,
      newCardCount: 0,
      dueCardCount: 0,
      review: {
        totalReviews: 0,
        ratings: { again: 0, hard: 0, good: 0, easy: 0 },
        averageResponseTimeMs: null,
      },
      directions: [],
      kinds: [],
      difficultCards: [],
      wellKnownCards: [],
      dailyActivity: [],
    },
  };
}

describe("DailyStudyPlanService", () => {
  it("preserves the daily snapshot during the same local day and keeps genuine completion on refresh", async () => {
    let currentDate = new Date(2026, 11, 5, 9, 0, 0);
    let flashcards: Flashcard[] = [
      {
        item: { kind: "vocabulary", id: "vocab-4f60" },
        direction: "chinese-to-meaning",
        createdAt: "2026-12-01T08:00:00.000Z",
        updatedAt: "2026-12-01T08:00:00.000Z",
        scheduler: {
          cardId: "card-1",
          stability: 5,
          stabilityFast: 4,
          difficulty: 5,
          state: 2,
          scheduleStatus: "review",
          dueAt: "2026-12-05T08:00:00.000Z",
          lastReviewAt: "2026-12-01T08:00:00.000Z",
          reps: 2,
          lapses: 0,
          scheduledDays: 4,
          learningStep: 0,
        },
      },
    ];

    const records: LearningRecord[] = [
      {
        id: "status-1",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-4f60" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "learning",
      },
    ];

    let sessions: LearningSession[] = [];

    const service = new DailyStudyPlanService(
      { getAll: vi.fn(async () => flashcards) },
      { getAllRecords: vi.fn(async () => records) },
      { getAllSessions: vi.fn(async () => sessions) },
      { getStatistics: vi.fn(async () => createEmptyStatistics()) },
      { getAllCourses: () => [], getLessonsByCourseId: () => [] },
      new LocalStorageDailyStudyPlanRepository(createMemoryStorage()),
      { getCurrentDate: () => currentDate },
    );

    const morningPlan = await service.getTodayStudyPlan();

    expect(morningPlan.dateKey).toBe("2026-12-05");
    expect(morningPlan.tasks).toHaveLength(1);
    expect(morningPlan.completedCount).toBe(0);

    // Later the same day: flashcard is reviewed and its session completes,
    // so card dueAt moves to a future date. Refreshing must preserve the task and show completion!
    currentDate = new Date(2026, 11, 5, 14, 0, 0);
    flashcards = [
      {
        ...flashcards[0]!,
        scheduler: {
          ...flashcards[0]!.scheduler,
          dueAt: "2026-12-10T14:00:00.000Z",
        },
      },
    ];
    sessions = [
      {
        id: "fc-session-today",
        exerciseType: "flashcards",
        status: "completed",
        startedAt: new Date(2026, 11, 5, 13, 50, 0).toISOString(),
        completedAt: new Date(2026, 11, 5, 13, 55, 0).toISOString(),
        totalItems: 1,
        completedItems: 1,
        exerciseData: {
          flashcards: {
            mode: "my-learning",
            cards: [
              {
                flashcardId: "card-1",
                item: { kind: "vocabulary", id: "vocab-4f60" },
                direction: "chinese-to-meaning",
                status: "completed",
              },
            ],
          },
        },
      },
    ];

    const refreshedPlan = await service.getTodayStudyPlan();

    expect(refreshedPlan.generatedAt).toBe(morningPlan.generatedAt);
    expect(refreshedPlan.tasks).toHaveLength(1);
    expect(refreshedPlan.completedCount).toBe(1);
    expect(refreshedPlan.tasks[0]?.isCompleted).toBe(true);
  });

  it("regenerates the plan when the local date changes", async () => {
    let currentDate = new Date(2026, 11, 5, 9, 0, 0);

    const records: LearningRecord[] = [
      {
        id: "status-1",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-4f60" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "needs-practice",
      },
    ];

    const service = new DailyStudyPlanService(
      { getAll: vi.fn(async () => []) },
      { getAllRecords: vi.fn(async () => records) },
      { getAllSessions: vi.fn(async () => []) },
      { getStatistics: vi.fn(async () => createEmptyStatistics()) },
      { getAllCourses: () => [], getLessonsByCourseId: () => [] },
      new LocalStorageDailyStudyPlanRepository(createMemoryStorage()),
      { getCurrentDate: () => currentDate },
    );

    const day1Plan = await service.getTodayStudyPlan();
    expect(day1Plan.dateKey).toBe("2026-12-05");

    currentDate = new Date(2026, 11, 6, 9, 0, 0);
    const day2Plan = await service.getTodayStudyPlan();

    expect(day2Plan.dateKey).toBe("2026-12-06");
    expect(day2Plan.generatedAt).not.toBe(day1Plan.generatedAt);
  });
});
