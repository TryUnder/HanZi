import { describe, expect, it } from "vitest";

import type { Course } from "../../../course/domain/types/course";
import type { Lesson } from "../../../course/domain/types/lesson";
import type { Flashcard } from "../../../flashcards/domain/types/flashcard";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { LearningRecord } from "../../../learning/domain/types/learningRecord";
import type { LearningSession } from "../../../learning/domain/types/learningSession";
import type { ItemStatistics } from "../../../statistics/domain/types/statistics";
import type { StudyPlanItemDisplay } from "../types/dailyStudyPlan";
import { generateDailyStudyPlanSnapshot } from "./generateDailyStudyPlan";

const NOW = new Date("2026-12-05T10:00:00.000Z");

function resolveTestDisplay(
  item: LearningItemReference,
): StudyPlanItemDisplay {
  return {
    simplified: item.id,
    pinyin: "pinyin",
    meaning: `meaning for ${item.id}`,
  };
}

function createFlashcard(
  cardId: string,
  item: LearningItemReference,
  dueAt: string,
  reps = 2,
): Flashcard {
  return {
    item,
    direction: "chinese-to-meaning",
    createdAt: "2026-11-01T08:00:00.000Z",
    updatedAt: "2026-12-01T08:00:00.000Z",
    scheduler: {
      cardId,
      stability: 5,
      stabilityFast: 4,
      difficulty: 5,
      state: reps > 0 ? 2 : 0,
      scheduleStatus: reps > 0 ? "review" : "new",
      dueAt,
      lastReviewAt: reps > 0 ? "2026-12-01T08:00:00.000Z" : null,
      reps,
      lapses: 0,
      scheduledDays: 4,
      learningStep: 0,
    },
  };
}

const SAMPLE_COURSES: readonly Course[] = [
  {
    id: "hsk-1",
    level: 1,
    title: "HSK 1",
    description: "Beginner",
    lessonIds: ["hsk-1-lesson-01", "hsk-1-lesson-02"],
  },
];

const SAMPLE_LESSONS: readonly Lesson[] = [
  {
    id: "hsk-1-lesson-01",
    courseId: "hsk-1",
    order: 1,
    title: "Lesson 1",
    description: "Greetings",
    items: [
      { kind: "vocabulary", id: "vocab-1" },
      { kind: "vocabulary", id: "vocab-2" },
    ],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Vocabulary",
        description: "Recognise words",
      },
      {
        id: "learn-grammar",
        type: "grammar",
        title: "Grammar",
        description: "Grammar rules",
      },
      {
        id: "practice-writing",
        type: "writing",
        title: "Writing",
        description: "Write words",
      },
      {
        id: "practice-writing-memory",
        type: "writing-memory",
        title: "Memory writing",
        description: "Write from memory",
      },
    ],
  },
  {
    id: "hsk-1-lesson-02",
    courseId: "hsk-1",
    order: 2,
    title: "Lesson 2",
    description: "Thanks",
    items: [{ kind: "vocabulary", id: "vocab-3" }],
    activities: [
      {
        id: "learn-vocabulary",
        type: "vocabulary",
        title: "Vocabulary",
        description: "Recognise words",
      },
    ],
  },
];

function getSampleLessons(courseId: string): readonly Lesson[] {
  return SAMPLE_LESSONS.filter((lesson) => lesson.courseId === courseId);
}

describe("generateDailyStudyPlanSnapshot", () => {
  it("handles empty inputs cleanly", () => {
    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records: [],
      sessions: [],
      statistics: { items: [] },
      courses: [],
      getLessonsByCourseId: () => [],
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    expect(snapshot.version).toBe(1);
    expect(snapshot.tasks).toEqual([]);
  });

  it("selects due and overdue flashcards and excludes future flashcards", () => {
    const records: LearningRecord[] = [
      {
        id: "s-1",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-due-past" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "learning",
      },
      {
        id: "s-2",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-due-now" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "needs-practice",
      },
      {
        id: "s-3",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-future" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "learning",
      },
      {
        id: "s-4",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-new" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "learning",
      },
    ];

    const flashcards: Flashcard[] = [
      createFlashcard(
        "card-past",
        { kind: "vocabulary", id: "vocab-due-past" },
        "2026-12-04T10:00:00.000Z",
      ),
      createFlashcard(
        "card-now",
        { kind: "vocabulary", id: "vocab-due-now" },
        "2026-12-05T10:00:00.000Z",
      ),
      createFlashcard(
        "card-future",
        { kind: "vocabulary", id: "vocab-future" },
        "2026-12-06T10:00:00.000Z",
      ),
      createFlashcard(
        "card-new",
        { kind: "vocabulary", id: "vocab-new" },
        "2026-12-01T10:00:00.000Z",
        0,
      ),
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards,
      records,
      sessions: [],
      statistics: { items: [] },
      courses: [],
      getLessonsByCourseId: () => [],
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    const priority1 = snapshot.tasks.find(
      (task) => task.kind === "due-flashcards",
    );

    expect(priority1).toBeDefined();
    expect(priority1?.flashcardIds).toEqual(["card-past", "card-now"]);
    expect(priority1?.route).toBe("/flashcards");
  });

  it("filters only items whose latest status is needs-practice and sorts oldest attempt first", () => {
    const records: LearningRecord[] = [
      // Item A: latest status is needs-practice, latest attempt Dec 3
      {
        id: "st-a",
        recordType: "status-changed",
        item: { kind: "character", id: "char-a" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "needs-practice",
      },
      {
        id: "att-a-1",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "character", id: "char-a" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        details: { correctStrokes: 3, totalStrokes: 4, mistakes: 1 },
      },
      {
        id: "att-a-2",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "character", id: "char-a" },
        occurredAt: "2026-12-03T08:00:00.000Z",
        details: { correctStrokes: 3, totalStrokes: 4, mistakes: 1 },
      },
      // Item B: latest status is needs-practice, latest attempt Dec 2 (older!)
      {
        id: "st-b",
        recordType: "status-changed",
        item: { kind: "character", id: "char-b" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "needs-practice",
      },
      {
        id: "att-b-1",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "character", id: "char-b" },
        occurredAt: "2026-12-02T08:00:00.000Z",
        details: { correctStrokes: 2, totalStrokes: 4, mistakes: 2 },
      },
      // Item C: was needs-practice, later marked known -> must be excluded
      {
        id: "st-c-1",
        recordType: "status-changed",
        item: { kind: "character", id: "char-c" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "needs-practice",
      },
      {
        id: "st-c-2",
        recordType: "status-changed",
        item: { kind: "character", id: "char-c" },
        occurredAt: "2026-12-04T08:00:00.000Z",
        status: "known",
      },
      // Item D: needs-practice with invalid attempt timestamp -> handled safely after valid ones
      {
        id: "st-d",
        recordType: "status-changed",
        item: { kind: "character", id: "char-d" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "needs-practice",
      },
      {
        id: "att-d-invalid",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "character", id: "char-d" },
        occurredAt: "not-a-timestamp",
        details: { correctStrokes: 1, totalStrokes: 4, mistakes: 3 },
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records,
      sessions: [],
      statistics: { items: [] },
      courses: [],
      getLessonsByCourseId: () => [],
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    const p2Tasks = snapshot.tasks.filter(
      (task) => task.kind === "needs-practice-item",
    );

    expect(p2Tasks.map((task) => task.item.id)).toEqual([
      "char-b",
      "char-a",
      "char-d",
    ]);
  });

  it("includes only genuinely active/unfinished course exercises and accounts for writing-memory", () => {
    const sessions: LearningSession[] = [
      {
        id: "sess-vocab-1",
        exerciseType: "vocabulary-recognition",
        status: "completed",
        startedAt: "2026-12-04T09:00:00.000Z",
        completedAt: "2026-12-04T09:05:00.000Z",
        totalItems: 2,
        completedItems: 2,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
        },
      },
      {
        id: "sess-writing-1",
        exerciseType: "writing-practice",
        status: "in-progress",
        startedAt: "2026-12-05T08:00:00.000Z",
        completedAt: null,
        totalItems: 2,
        completedItems: 1,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "practice-writing",
        },
      },
    ];

    const records: LearningRecord[] = [
      {
        id: "mem-1",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "vocabulary", id: "vocab-1" },
        occurredAt: "2026-12-04T10:00:00.000Z",
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "practice-writing-memory",
          sessionId: "mem-sess-1",
        },
        details: {
          kind: "memory",
          correctStrokes: 4,
          totalStrokes: 5,
          mistakes: 1,
          characters: [],
        },
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records,
      sessions,
      statistics: { items: [] },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    const p3Tasks = snapshot.tasks.filter(
      (task) => task.kind === "course-exercise",
    );

    // Lesson 1 vocabulary is completed -> excluded.
    // Lesson 1 grammar has no persisted progress support -> excluded.
    // Lesson 2 has no activity at all -> excluded.
    // Lesson 1 writing (in-progress) and writing-memory (partial attempts) -> included!
    expect(p3Tasks.map((task) => task.activityId)).toEqual([
      "practice-writing",
      "practice-writing-memory",
    ]);
    expect(p3Tasks[1]?.exerciseType).toBe("memory-writing");
    expect(p3Tasks[0]?.route).toBe("/courses/hsk-1/lessons/hsk-1-lesson-01");
  });

  it("orders priority 4 by difficultyRate descending and excludes non-recognition and zero-difficulty entries", () => {
    const statsItems: ItemStatistics[] = [
      {
        item: { kind: "vocabulary", id: "vocab-writing-only" },
        attemptCount: 4,
        lastAttemptAt: "2026-12-04T10:00:00.000Z",
        latestStatus: null,
        activities: [{ activity: "writing", attemptCount: 4 }],
        exerciseStatistics: [
          {
            exerciseType: "writing-practice",
            attemptCount: 4,
            perfectAttemptCount: 0,
            imperfectAttemptCount: 4,
            perfectAttemptRate: 0,
            correctStrokes: 2,
            totalStrokes: 10,
            strokeAccuracyRate: 0.2,
            difficultyRate: 0.8,
            lastAttemptAt: "2026-12-04T10:00:00.000Z",
          },
        ],
      },
      {
        item: { kind: "vocabulary", id: "vocab-memory-only" },
        attemptCount: 3,
        lastAttemptAt: "2026-12-04T10:00:00.000Z",
        latestStatus: null,
        activities: [{ activity: "writing", attemptCount: 3 }],
        exerciseStatistics: [
          {
            exerciseType: "memory-writing",
            attemptCount: 3,
            perfectAttemptCount: 0,
            imperfectAttemptCount: 3,
            perfectAttemptRate: 0,
            correctStrokes: 1,
            totalStrokes: 10,
            strokeAccuracyRate: 0.1,
            difficultyRate: 0.9,
            lastAttemptAt: "2026-12-04T10:00:00.000Z",
          },
        ],
      },
      {
        item: { kind: "vocabulary", id: "vocab-zero-diff" },
        attemptCount: 5,
        lastAttemptAt: "2026-12-04T10:00:00.000Z",
        latestStatus: null,
        activities: [{ activity: "recognition", attemptCount: 5 }],
        exerciseStatistics: [
          {
            exerciseType: "vocabulary-recognition",
            attemptCount: 5,
            correctCount: 5,
            incorrectCount: 0,
            accuracyRate: 1,
            difficultyRate: 0,
            averageResponseTimeMs: 900,
            lastAttemptAt: "2026-12-04T10:00:00.000Z",
          },
        ],
      },
      {
        item: { kind: "vocabulary", id: "vocab-med-diff" },
        attemptCount: 4,
        lastAttemptAt: "2026-12-04T10:00:00.000Z",
        latestStatus: null,
        activities: [{ activity: "recognition", attemptCount: 4 }],
        exerciseStatistics: [
          {
            exerciseType: "vocabulary-recognition",
            attemptCount: 4,
            correctCount: 3,
            incorrectCount: 1,
            accuracyRate: 0.75,
            difficultyRate: 0.25,
            averageResponseTimeMs: 1200,
            lastAttemptAt: "2026-12-04T10:00:00.000Z",
          },
        ],
      },
      {
        item: { kind: "vocabulary", id: "vocab-high-diff" },
        attemptCount: 4,
        lastAttemptAt: "2026-12-04T10:00:00.000Z",
        latestStatus: null,
        activities: [{ activity: "recognition", attemptCount: 4 }],
        exerciseStatistics: [
          {
            exerciseType: "vocabulary-recognition",
            attemptCount: 4,
            correctCount: 1,
            incorrectCount: 3,
            accuracyRate: 0.25,
            difficultyRate: 0.75,
            averageResponseTimeMs: 1800,
            lastAttemptAt: "2026-12-04T10:00:00.000Z",
          },
        ],
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records: [],
      sessions: [],
      statistics: { items: statsItems },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    const p4Tasks = snapshot.tasks.filter(
      (task) => task.kind === "difficulty-practice",
    );

    expect(p4Tasks.map((task) => task.item.id)).toEqual([
      "vocab-high-diff",
      "vocab-med-diff",
    ]);
  });

  it("orders tasks across all 4 priorities and avoids duplicating priority 1/2 items in priority 4", () => {
    const records: LearningRecord[] = [
      {
        id: "st-p1",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-due" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "learning",
      },
      {
        id: "st-p2",
        recordType: "status-changed",
        item: { kind: "vocabulary", id: "vocab-np" },
        occurredAt: "2026-12-01T08:00:00.000Z",
        status: "needs-practice",
      },
    ];

    const flashcards: Flashcard[] = [
      createFlashcard(
        "card-due",
        { kind: "vocabulary", id: "vocab-due" },
        "2026-12-04T10:00:00.000Z",
      ),
    ];

    const sessions: LearningSession[] = [
      {
        id: "sess-course",
        exerciseType: "vocabulary-recognition",
        status: "in-progress",
        startedAt: "2026-12-05T08:00:00.000Z",
        completedAt: null,
        totalItems: 2,
        completedItems: 1,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
        },
      },
    ];

    const statsItems: ItemStatistics[] = [
      {
        item: { kind: "vocabulary", id: "vocab-np" },
        attemptCount: 2,
        lastAttemptAt: "2026-12-03T10:00:00.000Z",
        latestStatus: "needs-practice",
        activities: [{ activity: "recognition", attemptCount: 2 }],
        exerciseStatistics: [
          {
            exerciseType: "vocabulary-recognition",
            attemptCount: 2,
            correctCount: 0,
            incorrectCount: 2,
            accuracyRate: 0,
            difficultyRate: 1,
            averageResponseTimeMs: 1500,
            lastAttemptAt: "2026-12-03T10:00:00.000Z",
          },
        ],
      },
      {
        item: { kind: "vocabulary", id: "vocab-other" },
        attemptCount: 2,
        lastAttemptAt: "2026-12-03T10:00:00.000Z",
        latestStatus: null,
        activities: [{ activity: "recognition", attemptCount: 2 }],
        exerciseStatistics: [
          {
            exerciseType: "vocabulary-recognition",
            attemptCount: 2,
            correctCount: 1,
            incorrectCount: 1,
            accuracyRate: 0.5,
            difficultyRate: 0.5,
            averageResponseTimeMs: 1500,
            lastAttemptAt: "2026-12-03T10:00:00.000Z",
          },
        ],
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards,
      records,
      sessions,
      statistics: { items: statsItems },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    expect(snapshot.tasks.map((task) => task.priority)).toEqual([
      1, 2, 3, 4,
    ]);

    const p4Ids = snapshot.tasks
      .filter((task) => task.kind === "difficulty-practice")
      .map((task) => task.item.id);
    expect(p4Ids).toEqual(["vocab-other"]);
  });

  it("does not create a writing task solely from a vocabulary attempt in the same lesson", () => {
    const records: LearningRecord[] = [
      {
        id: "rec-vocab-only",
        recordType: "attempt",
        activity: "recognition",
        item: { kind: "vocabulary", id: "vocab-1" },
        occurredAt: "2026-12-05T08:00:00.000Z",
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
          sessionId: "sess-vocab-1",
        },
        details: {
          isCorrect: true,
          responseTimeMs: 1100,
        },
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records,
      sessions: [],
      statistics: { items: [] },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    const p3Tasks = snapshot.tasks.filter(
      (task) => task.kind === "course-exercise",
    );

    expect(p3Tasks.map((task) => task.activityId)).toEqual([
      "learn-vocabulary",
    ]);
  });

  it("creates a writing task when a writing session is in progress and prioritizes it over attempt-only tasks", () => {
    const sessions: LearningSession[] = [
      {
        id: "sess-writing-active",
        exerciseType: "writing-practice",
        status: "in-progress",
        startedAt: "2026-12-05T09:00:00.000Z",
        completedAt: null,
        totalItems: 2,
        completedItems: 1,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "practice-writing",
        },
      },
    ];

    const records: LearningRecord[] = [
      {
        id: "mem-partial",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "vocabulary", id: "vocab-1" },
        occurredAt: "2026-12-05T08:30:00.000Z",
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "practice-writing-memory",
          sessionId: "mem-sess",
        },
        details: {
          kind: "memory",
          correctStrokes: 4,
          totalStrokes: 5,
          mistakes: 1,
          characters: [],
        },
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records,
      sessions,
      statistics: { items: [] },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    const p3Tasks = snapshot.tasks.filter(
      (task) => task.kind === "course-exercise",
    );

    expect(p3Tasks.map((task) => task.activityId)).toEqual([
      "practice-writing",
      "practice-writing-memory",
    ]);
    expect(p3Tasks[0]?.exerciseType).toBe("writing-practice");
  });

  it("does not re-add a completed exercise when there is no later attempt", () => {
    const sessions: LearningSession[] = [
      {
        id: "sess-vocab-done",
        exerciseType: "vocabulary-recognition",
        status: "completed",
        startedAt: "2026-12-05T08:00:00.000Z",
        completedAt: "2026-12-05T08:10:00.000Z",
        totalItems: 2,
        completedItems: 2,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
        },
      },
    ];

    const records: LearningRecord[] = [
      {
        id: "rec-before-complete",
        recordType: "attempt",
        activity: "recognition",
        item: { kind: "vocabulary", id: "vocab-1" },
        occurredAt: "2026-12-05T08:05:00.000Z",
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
          sessionId: "sess-vocab-done",
        },
        details: {
          isCorrect: true,
          responseTimeMs: 900,
        },
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records,
      sessions,
      statistics: { items: [] },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    expect(
      snapshot.tasks.filter((task) => task.kind === "course-exercise"),
    ).toEqual([]);
  });

  it("does not treat an abandoned session as an active session to resume", () => {
    const sessions: LearningSession[] = [
      {
        id: "sess-writing-abandoned",
        exerciseType: "writing-practice",
        status: "abandoned",
        startedAt: "2026-12-05T08:00:00.000Z",
        completedAt: null,
        totalItems: 2,
        completedItems: 1,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "practice-writing",
        },
      },
    ];

    const records: LearningRecord[] = [
      {
        id: "att-inside-abandoned",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "vocabulary", id: "vocab-1" },
        occurredAt: "2026-12-05T08:02:00.000Z",
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "practice-writing",
          sessionId: "sess-writing-abandoned",
        },
        details: {
          kind: "vocabulary",
          correctStrokes: 4,
          totalStrokes: 5,
          mistakes: 1,
          characters: [],
        },
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records,
      sessions,
      statistics: { items: [] },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    expect(
      snapshot.tasks.filter((task) => task.kind === "course-exercise"),
    ).toEqual([]);
  });

  it("re-qualifies a previously completed exercise when an actual attempt occurs after completion", () => {
    const sessions: LearningSession[] = [
      {
        id: "sess-vocab-done",
        exerciseType: "vocabulary-recognition",
        status: "completed",
        startedAt: "2026-12-04T08:00:00.000Z",
        completedAt: "2026-12-04T08:10:00.000Z",
        totalItems: 2,
        completedItems: 2,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
        },
      },
    ];

    const records: LearningRecord[] = [
      {
        id: "rec-after-complete",
        recordType: "attempt",
        activity: "recognition",
        item: { kind: "vocabulary", id: "vocab-1" },
        occurredAt: "2026-12-05T08:00:00.000Z",
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
          sessionId: "sess-vocab-repractice",
        },
        details: {
          isCorrect: false,
          responseTimeMs: 1400,
        },
      },
    ];

    const snapshot = generateDailyStudyPlanSnapshot({
      flashcards: [],
      records,
      sessions,
      statistics: { items: [] },
      courses: SAMPLE_COURSES,
      getLessonsByCourseId: getSampleLessons,
      resolveItemDisplay: resolveTestDisplay,
      now: NOW,
    });

    const p3Tasks = snapshot.tasks.filter(
      (task) => task.kind === "course-exercise",
    );

    expect(p3Tasks.map((task) => task.activityId)).toEqual([
      "learn-vocabulary",
    ]);
  });
});
