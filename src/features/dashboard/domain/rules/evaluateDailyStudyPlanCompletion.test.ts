import { describe, expect, it } from "vitest";

import type { LearningRecord } from "../../../learning/domain/types/learningRecord";
import type { LearningSession } from "../../../learning/domain/types/learningSession";
import { getLocalDateKey } from "./dailyStudyPlanDate";
import { evaluateDailyStudyPlan } from "./evaluateDailyStudyPlanCompletion";
import type { DailyStudyPlanSnapshot } from "../types/dailyStudyPlan";

const TODAY = new Date("2026-12-05T10:00:00.000Z");
const TODAY_KEY = getLocalDateKey(TODAY);
const TODAY_ISO = new Date(
  TODAY.getFullYear(),
  TODAY.getMonth(),
  TODAY.getDate(),
  12,
  0,
  0,
).toISOString();

const SNAPSHOT: DailyStudyPlanSnapshot = {
  version: 1,
  dateKey: TODAY_KEY,
  generatedAt: TODAY.toISOString(),
  tasks: [
    {
      id: "due-flashcards",
      priority: 1,
      kind: "due-flashcards",
      title: "Review 2 due flashcards",
      description: "Due now",
      estimatedMinutes: 2,
      route: "/flashcards",
      flashcardIds: ["card-1", "card-2"],
      items: [
        { kind: "vocabulary", id: "vocab-1" },
        { kind: "vocabulary", id: "vocab-2" },
      ],
    },
    {
      id: "needs-practice:vocabulary:vocab-3",
      priority: 2,
      kind: "needs-practice-item",
      title: "Practice vocab-3",
      description: "Needs practice",
      estimatedMinutes: 3,
      route: "/library/learning",
      item: { kind: "vocabulary", id: "vocab-3" },
      lastAttemptAt: "2026-12-01T08:00:00.000Z",
    },
    {
      id: "course-exercise:hsk-1:hsk-1-lesson-01:learn-vocabulary",
      priority: 3,
      kind: "course-exercise",
      title: "HSK 1 · Lesson 1: Vocabulary",
      description: "Recognise words",
      estimatedMinutes: 5,
      route: "/courses/hsk-1/lessons/hsk-1-lesson-01",
      courseId: "hsk-1",
      lessonId: "hsk-1-lesson-01",
      activityId: "learn-vocabulary",
      activityType: "vocabulary",
      exerciseType: "vocabulary-recognition",
    },
    {
      id: "course-exercise:hsk-1:hsk-1-lesson-01:practice-writing-memory",
      priority: 3,
      kind: "course-exercise",
      title: "HSK 1 · Lesson 1: Memory writing",
      description: "Write from memory",
      estimatedMinutes: 7,
      route: "/courses/hsk-1/lessons/hsk-1-lesson-01",
      courseId: "hsk-1",
      lessonId: "hsk-1-lesson-01",
      activityId: "practice-writing-memory",
      activityType: "writing-memory",
      exerciseType: "memory-writing",
    },
  ],
};

describe("evaluateDailyStudyPlan", () => {
  it("never marks tasks completed when persisted session evidence is missing", () => {
    // Even if standalone records exist (like MemoryWritingExercise records without a LearningSession),
    // tasks must not be falsely marked completed.
    const records: LearningRecord[] = [
      {
        id: "mem-1",
        recordType: "attempt",
        activity: "writing",
        item: { kind: "vocabulary", id: "vocab-1" },
        occurredAt: TODAY_ISO,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "practice-writing-memory",
          sessionId: "orphan-random-id",
        },
        details: {
          kind: "memory",
          correctStrokes: 5,
          totalStrokes: 5,
          mistakes: 0,
          characters: [],
        },
      },
    ];

    // Also ensure a non-flashcard session whose id matches a flashcardId is never confused.
    const sessions: LearningSession[] = [
      {
        id: "card-1",
        exerciseType: "writing-practice",
        status: "completed",
        startedAt: TODAY_ISO,
        completedAt: TODAY_ISO,
        totalItems: 1,
        completedItems: 1,
      },
    ];

    const plan = evaluateDailyStudyPlan(SNAPSHOT, { sessions, records });

    expect(plan.completedCount).toBe(0);
    expect(plan.tasks.every((task) => !task.isCompleted)).toBe(true);
    expect(plan.remainingEstimatedMinutes).toBe(plan.totalEstimatedMinutes);
  });

  it("marks tasks completed only when matching persisted sessions and flashcard progress exist", () => {
    const sessions: LearningSession[] = [
      {
        id: "fc-sess-1",
        exerciseType: "flashcards",
        status: "completed",
        startedAt: TODAY_ISO,
        completedAt: TODAY_ISO,
        totalItems: 3,
        completedItems: 3,
        exerciseData: {
          flashcards: {
            mode: "my-learning",
            cards: [
              {
                flashcardId: "card-1",
                item: { kind: "vocabulary", id: "vocab-1" },
                direction: "chinese-to-meaning",
                status: "completed",
              },
              {
                flashcardId: "card-2",
                item: { kind: "vocabulary", id: "vocab-2" },
                direction: "chinese-to-meaning",
                status: "completed",
              },
              {
                flashcardId: "card-3",
                item: { kind: "vocabulary", id: "vocab-3" },
                direction: "chinese-to-meaning",
                status: "completed",
              },
            ],
          },
        },
      },
      {
        id: "course-sess-1",
        exerciseType: "vocabulary-recognition",
        status: "completed",
        startedAt: TODAY_ISO,
        completedAt: TODAY_ISO,
        totalItems: 2,
        completedItems: 2,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
        },
      },
    ];

    const plan = evaluateDailyStudyPlan(SNAPSHOT, { sessions, records: [] });

    expect(plan.completedCount).toBe(3);
    expect(plan.totalCount).toBe(4);
    expect(plan.tasks[0]?.isCompleted).toBe(true);
    expect(plan.tasks[0]?.completionSessionId).toBe("fc-sess-1");
    expect(plan.tasks[1]?.isCompleted).toBe(true);
    expect(plan.tasks[2]?.isCompleted).toBe(true);
    expect(plan.tasks[2]?.completionSessionId).toBe("course-sess-1");
    expect(plan.tasks[3]?.isCompleted).toBe(false);
    expect(plan.remainingEstimatedMinutes).toBe(7);
  });

  it("does not mark due-flashcards completed when only part of the queue is completed", () => {
    const sessions: LearningSession[] = [
      {
        id: "fc-sess-partial",
        exerciseType: "flashcards",
        status: "in-progress",
        startedAt: TODAY_ISO,
        completedAt: null,
        totalItems: 2,
        completedItems: 1,
        exerciseData: {
          flashcards: {
            mode: "my-learning",
            cards: [
              {
                flashcardId: "card-1",
                item: { kind: "vocabulary", id: "vocab-1" },
                direction: "chinese-to-meaning",
                status: "completed",
              },
              {
                flashcardId: "card-2",
                item: { kind: "vocabulary", id: "vocab-2" },
                direction: "chinese-to-meaning",
                status: "pending",
              },
            ],
          },
        },
      },
    ];

    const plan = evaluateDailyStudyPlan(SNAPSHOT, { sessions, records: [] });

    expect(plan.tasks[0]?.isCompleted).toBe(false);
  });

  it("does not complete a difficulty-practice task when another vocabulary item in the same lesson completes recognition", () => {
    const difficultySnapshot: DailyStudyPlanSnapshot = {
      version: 1,
      dateKey: TODAY_KEY,
      generatedAt: TODAY.toISOString(),
      tasks: [
        {
          id: "difficulty-practice:vocabulary:vocab-target",
          priority: 4,
          kind: "difficulty-practice",
          title: "Reinforce vocab-target",
          description: "50% recognition difficulty",
          estimatedMinutes: 4,
          route: "/courses/hsk-1/lessons/hsk-1-lesson-01",
          item: { kind: "vocabulary", id: "vocab-target" },
          difficultyRate: 0.5,
          attemptCount: 4,
          courseContext: {
            courseId: "hsk-1",
            lessonId: "hsk-1-lesson-01",
            activityId: "learn-vocabulary",
          },
        },
      ],
    };

    const sessions: LearningSession[] = [
      {
        id: "rec-sess-other-word",
        exerciseType: "vocabulary-recognition",
        status: "completed",
        startedAt: TODAY_ISO,
        completedAt: TODAY_ISO,
        totalItems: 1,
        completedItems: 1,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
        },
      },
    ];

    const recordsForOtherWord: LearningRecord[] = [
      {
        id: "att-other-word",
        recordType: "attempt",
        activity: "recognition",
        item: { kind: "vocabulary", id: "vocab-different" },
        occurredAt: TODAY_ISO,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
          sessionId: "rec-sess-other-word",
        },
        details: {
          isCorrect: true,
          responseTimeMs: 900,
        },
      },
    ];

    const planWithoutTargetAttempt = evaluateDailyStudyPlan(
      difficultySnapshot,
      {
        sessions,
        records: recordsForOtherWord,
      },
    );

    expect(planWithoutTargetAttempt.tasks[0]?.isCompleted).toBe(false);

    const recordsWithTargetAttempt: LearningRecord[] = [
      ...recordsForOtherWord,
      {
        id: "att-target-word",
        recordType: "attempt",
        activity: "recognition",
        item: { kind: "vocabulary", id: "vocab-target" },
        occurredAt: TODAY_ISO,
        context: {
          courseId: "hsk-1",
          lessonId: "hsk-1-lesson-01",
          activityId: "learn-vocabulary",
          sessionId: "rec-sess-other-word",
        },
        details: {
          isCorrect: true,
          responseTimeMs: 950,
        },
      },
    ];

    const planWithTargetAttempt = evaluateDailyStudyPlan(difficultySnapshot, {
      sessions,
      records: recordsWithTargetAttempt,
    });

    expect(planWithTargetAttempt.tasks[0]?.isCompleted).toBe(true);
    expect(planWithTargetAttempt.tasks[0]?.completionSessionId).toBe(
      "rec-sess-other-word",
    );
  });
});
