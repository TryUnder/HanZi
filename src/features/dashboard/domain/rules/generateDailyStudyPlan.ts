import type { Course } from "../../../course/domain/types/course";
import type { Lesson } from "../../../course/domain/types/lesson";
import type { Flashcard } from "../../../flashcards/domain/types/flashcard";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type {
  LearningAttempt,
  LearningRecord,
  LearningStatusChanged,
} from "../../../learning/domain/types/learningRecord";
import type { LearningSession } from "../../../learning/domain/types/learningSession";
import type {
  ItemStatistics,
  LearningStatistics,
  VocabularyRecognitionStatistics,
} from "../../../statistics/domain/types/statistics";
import type {
  CourseExerciseStudyPlanTask,
  DailyStudyPlanSnapshot,
  DifficultyPracticeCourseContext,
  DifficultyPracticeStudyPlanTask,
  DueFlashcardsStudyPlanTask,
  NeedsPracticeStudyPlanTask,
  StudyPlanItemDisplay,
  StudyPlanTask,
  SupportedCourseActivityType,
  SupportedCourseExerciseType,
} from "../types/dailyStudyPlan";
import { getLocalDateKey, parseValidTimestamp } from "./dailyStudyPlanDate";
import { DAILY_STUDY_PLAN_VERSION } from "./dailyStudyPlanValidation";

const MAX_NEEDS_PRACTICE_TASKS = 5;
const MAX_COURSE_EXERCISE_TASKS = 5;
const MAX_DIFFICULTY_PRACTICE_TASKS = 5;

const COURSE_ACTIVITY_META: Record<
  SupportedCourseActivityType,
  {
    readonly exerciseType: SupportedCourseExerciseType;
    readonly estimatedMinutes: number;
    readonly label: string;
  }
> = {
  vocabulary: {
    exerciseType: "vocabulary-recognition",
    estimatedMinutes: 5,
    label: "Vocabulary recognition",
  },
  writing: {
    exerciseType: "writing-practice",
    estimatedMinutes: 6,
    label: "Guided writing",
  },
  "writing-memory": {
    exerciseType: "memory-writing",
    estimatedMinutes: 7,
    label: "Writing from memory",
  },
};

export interface GenerateDailyStudyPlanInput {
  readonly flashcards: readonly Flashcard[];
  readonly records: readonly LearningRecord[];
  readonly sessions: readonly LearningSession[];
  readonly statistics: Pick<LearningStatistics, "items">;
  readonly courses: readonly Course[];
  readonly getLessonsByCourseId: (courseId: string) => readonly Lesson[];
  readonly resolveItemDisplay: (
    item: LearningItemReference,
  ) => StudyPlanItemDisplay;
  readonly now: Date;
}

function getItemKey(item: LearningItemReference): string {
  return `${item.kind}:${item.id}`;
}

function resolveLatestStatusesSafe(
  records: readonly LearningRecord[],
): ReadonlyMap<string, LearningStatusChanged> {
  const latest = new Map<
    string,
    { readonly record: LearningStatusChanged; readonly timestamp: number }
  >();

  for (const record of records) {
    if (record.recordType !== "status-changed") {
      continue;
    }

    const timestamp = parseValidTimestamp(record.occurredAt);
    const comparableTime = timestamp ?? Number.NEGATIVE_INFINITY;
    const key = getItemKey(record.item);
    const current = latest.get(key);

    if (!current || comparableTime >= current.timestamp) {
      latest.set(key, { record, timestamp: comparableTime });
    }
  }

  return new Map(
    Array.from(latest.entries(), ([key, value]) => [key, value.record]),
  );
}

function isDueForReviewSafe(card: Flashcard, nowMs: number): boolean {
  if (card.scheduler.reps <= 0) {
    return false;
  }

  const dueAtMs = parseValidTimestamp(card.scheduler.dueAt);

  return dueAtMs !== null && dueAtMs <= nowMs;
}

function extractPendingFlashcardIdsFromActiveSession(
  sessions: readonly LearningSession[],
): readonly string[] | null {
  const activeSessions = sessions
    .filter((session) => {
      if (
        session.exerciseType !== "flashcards" ||
        session.status !== "in-progress"
      ) {
        return false;
      }

      const flashcards = session.exerciseData?.flashcards;

      return (
        typeof flashcards === "object" &&
        flashcards !== null &&
        !Array.isArray(flashcards) &&
        (flashcards as Record<string, unknown>).mode === "my-learning" &&
        Array.isArray((flashcards as Record<string, unknown>).cards)
      );
    })
    .sort((first, second) => {
      const firstMs = parseValidTimestamp(first.startedAt) ?? 0;
      const secondMs = parseValidTimestamp(second.startedAt) ?? 0;
      return secondMs - firstMs;
    });

  const latestActive = activeSessions[0];

  if (!latestActive) {
    return null;
  }

  const cards = (
    latestActive.exerciseData?.flashcards as Record<string, unknown>
  ).cards as unknown[];

  const pendingIds: string[] = [];

  for (const entry of cards) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      continue;
    }

    const candidate = entry as Record<string, unknown>;

    if (
      candidate.status === "pending" &&
      typeof candidate.flashcardId === "string" &&
      candidate.flashcardId.trim().length > 0
    ) {
      pendingIds.push(candidate.flashcardId);
    }
  }

  return pendingIds;
}

function buildDueFlashcardsTask(
  flashcards: readonly Flashcard[],
  sessions: readonly LearningSession[],
  latestStatuses: ReadonlyMap<string, LearningStatusChanged>,
  resolveDisplay: (item: LearningItemReference) => StudyPlanItemDisplay,
  nowMs: number,
): DueFlashcardsStudyPlanTask | null {
  const activeItemKeys = new Set(
    Array.from(latestStatuses.entries())
      .filter(
        ([, record]) =>
          record.status === "learning" || record.status === "needs-practice",
      )
      .map(([key]) => key),
  );

  const pendingSessionCardIds =
    extractPendingFlashcardIdsFromActiveSession(sessions);

  let candidateCards: readonly Flashcard[];

  if (pendingSessionCardIds !== null) {
    const cardsById = new Map(
      flashcards.map((card) => [card.scheduler.cardId, card]),
    );
    candidateCards = pendingSessionCardIds.flatMap((cardId) => {
      const card = cardsById.get(cardId);
      return card ? [card] : [];
    });
  } else {
    candidateCards = flashcards.filter((card) =>
      activeItemKeys.has(getItemKey(card.item)),
    );
  }

  const dueCards = Array.from(
    new Map(
      candidateCards
        .filter((card) => isDueForReviewSafe(card, nowMs))
        .map((card) => [card.scheduler.cardId, card]),
    ).values(),
  ).sort((first, second) => {
    const firstDue = parseValidTimestamp(first.scheduler.dueAt) ?? 0;
    const secondDue = parseValidTimestamp(second.scheduler.dueAt) ?? 0;
    return firstDue - secondDue;
  });

  if (dueCards.length === 0) {
    return null;
  }

  const uniqueItems = Array.from(
    new Map(
      dueCards.map((card) => [getItemKey(card.item), card.item]),
    ).values(),
  );

  const previewLabels = uniqueItems
    .slice(0, 3)
    .map((item) => resolveDisplay(item).simplified)
    .join(", ");

  const count = dueCards.length;
  const suffix = uniqueItems.length > 3 ? ", ..." : "";

  return {
    id: "due-flashcards",
    priority: 1,
    kind: "due-flashcards",
    title: `Review ${count} due ${count === 1 ? "flashcard" : "flashcards"}`,
    description: previewLabels
      ? `Spaced repetition due now (${previewLabels}${suffix}).`
      : "Spaced repetition flashcards due for review now.",
    estimatedMinutes: Math.max(2, Math.min(20, Math.ceil(count * 0.5))),
    route: "/flashcards",
    flashcardIds: dueCards.map((card) => card.scheduler.cardId),
    items: uniqueItems,
  };
}

function isVocabularyCharacterAttempt(record: LearningAttempt): boolean {
  return (
    record.activity === "writing" &&
    "kind" in record.details &&
    record.details.kind === "vocabulary-character"
  );
}

function buildNeedsPracticeTasks(
  records: readonly LearningRecord[],
  latestStatuses: ReadonlyMap<string, LearningStatusChanged>,
  resolveDisplay: (item: LearningItemReference) => StudyPlanItemDisplay,
): readonly NeedsPracticeStudyPlanTask[] {
  const needsPracticeEntries = Array.from(latestStatuses.values()).filter(
    (record) => record.status === "needs-practice",
  );

  if (needsPracticeEntries.length === 0) {
    return [];
  }

  const latestAttemptByItemKey = new Map<
    string,
    { readonly timestampMs: number; readonly occurredAt: string }
  >();

  for (const record of records) {
    if (record.recordType !== "attempt" || isVocabularyCharacterAttempt(record)) {
      continue;
    }

    const key = getItemKey(record.item);
    const timestampMs = parseValidTimestamp(record.occurredAt);

    if (timestampMs === null) {
      continue;
    }

    const existing = latestAttemptByItemKey.get(key);

    if (!existing || timestampMs > existing.timestampMs) {
      latestAttemptByItemKey.set(key, {
        timestampMs,
        occurredAt: record.occurredAt,
      });
    }
  }

  const sorted = needsPracticeEntries
    .map((statusRecord) => {
      const key = getItemKey(statusRecord.item);
      const latestAttempt = latestAttemptByItemKey.get(key) ?? null;

      return {
        item: statusRecord.item,
        key,
        lastAttemptMs: latestAttempt?.timestampMs ?? null,
        lastAttemptAt: latestAttempt?.occurredAt ?? null,
      };
    })
    .sort((first, second) => {
      if (first.lastAttemptMs !== null && second.lastAttemptMs !== null) {
        if (first.lastAttemptMs !== second.lastAttemptMs) {
          return first.lastAttemptMs - second.lastAttemptMs;
        }
      } else if (first.lastAttemptMs !== null) {
        return -1;
      } else if (second.lastAttemptMs !== null) {
        return 1;
      }

      return first.key.localeCompare(second.key);
    })
    .slice(0, MAX_NEEDS_PRACTICE_TASKS);

  return sorted.map(({ item, lastAttemptAt }) => {
    const display = resolveDisplay(item);
    const headingLabel = display.pinyin
      ? `${display.simplified} (${display.pinyin})`
      : display.simplified;

    return {
      id: `needs-practice:${item.kind}:${item.id}`,
      priority: 2,
      kind: "needs-practice-item",
      title: `Practice ${headingLabel}`,
      description: `${display.meaning || "Marked for extra practice"}${lastAttemptAt === null ? " · No recent recorded attempt" : ""}`,
      estimatedMinutes: 3,
      route: "/library/learning",
      item,
      lastAttemptAt,
    };
  });
}

function isSupportedCourseActivityType(
  type: Lesson["activities"][number]["type"],
): type is SupportedCourseActivityType {
  return (
    type === "vocabulary" || type === "writing" || type === "writing-memory"
  );
}

function doesRecordMatchCourseActivity(
  record: LearningAttempt,
  courseId: string,
  lessonId: string,
  activityId: string,
  activityType: SupportedCourseActivityType,
): boolean {
  if (
    record.context?.courseId !== courseId ||
    record.context.lessonId !== lessonId ||
    record.context.activityId !== activityId
  ) {
    return false;
  }

  switch (activityType) {
    case "vocabulary":
      return record.activity === "recognition";
    case "writing":
      return (
        record.activity === "writing" &&
        "kind" in record.details &&
        record.details.kind === "vocabulary"
      );
    case "writing-memory":
      return (
        record.activity === "writing" &&
        "kind" in record.details &&
        record.details.kind === "memory"
      );
  }
}

function buildCourseExerciseTasks(
  courses: readonly Course[],
  getLessonsByCourseId: (courseId: string) => readonly Lesson[],
  sessions: readonly LearningSession[],
  records: readonly LearningRecord[],
): readonly CourseExerciseStudyPlanTask[] {
  const attempts = records.filter(
    (record): record is LearningAttempt => record.recordType === "attempt",
  );

  const candidates: Array<{
    readonly task: CourseExerciseStudyPlanTask;
    readonly rank: number;
  }> = [];

  for (const course of courses) {
    const lessons = [...getLessonsByCourseId(course.id)].sort(
      (first, second) => first.order - second.order,
    );

    for (const lesson of lessons) {
      const lessonVocabIds = new Set(
        lesson.items
          .filter((item) => item.kind === "vocabulary")
          .map((item) => item.id),
      );

      for (const activity of lesson.activities) {
        if (!isSupportedCourseActivityType(activity.type)) {
          continue;
        }

        const meta = COURSE_ACTIVITY_META[activity.type];
        const matchingSessions = sessions.filter(
          (session) =>
            session.exerciseType === meta.exerciseType &&
            session.context?.courseId === course.id &&
            session.context.lessonId === lesson.id &&
            session.context.activityId === activity.id,
        );

        const hasInProgressSession = matchingSessions.some(
          (session) => session.status === "in-progress",
        );

        const abandonedSessionIds = new Set(
          matchingSessions
            .filter((session) => session.status === "abandoned")
            .map((session) => session.id),
        );

        const latestCompletedSessionMs = matchingSessions
          .filter((session) => session.status === "completed")
          .reduce<number | null>((latestMs, session) => {
            const ms = parseValidTimestamp(session.completedAt);
            if (ms === null) {
              return latestMs;
            }
            return latestMs === null || ms > latestMs ? ms : latestMs;
          }, null);

        const matchingAttempts = attempts.filter((record) =>
          doesRecordMatchCourseActivity(
            record,
            course.id,
            lesson.id,
            activity.id,
            activity.type as SupportedCourseActivityType,
          ),
        );

        const activeEvidenceAttempts = matchingAttempts.filter(
          (attempt) =>
            !attempt.context?.sessionId ||
            !abandonedSessionIds.has(attempt.context.sessionId),
        );

        const latestActiveAttemptMs = activeEvidenceAttempts.reduce<number | null>(
          (latestMs, attempt) => {
            const ms = parseValidTimestamp(attempt.occurredAt);
            if (ms === null) {
              return latestMs;
            }
            return latestMs === null || ms > latestMs ? ms : latestMs;
          },
          null,
        );

        const hasAttemptsAfterCompletion =
          latestCompletedSessionMs !== null &&
          latestActiveAttemptMs !== null &&
          latestActiveAttemptMs > latestCompletedSessionMs;

        if (!hasInProgressSession) {
          if (latestCompletedSessionMs !== null) {
            if (!hasAttemptsAfterCompletion) {
              continue;
            }
          } else if (activeEvidenceAttempts.length === 0) {
            continue;
          }
        }

        if (activity.type === "writing-memory" && !hasInProgressSession) {
          const relevantMemoryAttempts =
            latestCompletedSessionMs !== null
              ? activeEvidenceAttempts.filter((attempt) => {
                  const ms = parseValidTimestamp(attempt.occurredAt);
                  return ms !== null && ms > latestCompletedSessionMs;
                })
              : activeEvidenceAttempts;

          const practicedVocabIds = new Set(
            relevantMemoryAttempts
              .filter((attempt) => attempt.item.kind === "vocabulary")
              .map((attempt) => attempt.item.id),
          );

          const hasPracticedAllWords =
            lessonVocabIds.size > 0 &&
            Array.from(lessonVocabIds).every((id) => practicedVocabIds.has(id));

          if (hasPracticedAllWords) {
            continue;
          }
        }

        const rank = hasInProgressSession ? 0 : 1;

        candidates.push({
          rank,
          task: {
            id: `course-exercise:${course.id}:${lesson.id}:${activity.id}`,
            priority: 3,
            kind: "course-exercise",
            title: `${course.title} · Lesson ${lesson.order}: ${activity.title}`,
            description: hasInProgressSession
              ? `Resume in-progress ${meta.label.toLowerCase()} in ${lesson.title}.`
              : `${activity.description}`,
            estimatedMinutes: meta.estimatedMinutes,
            route: `/courses/${course.id}/lessons/${lesson.id}`,
            courseId: course.id,
            lessonId: lesson.id,
            activityId: activity.id,
            activityType: activity.type,
            exerciseType: meta.exerciseType,
          },
        });
      }
    }
  }

  return candidates
    .sort((first, second) => first.rank - second.rank)
    .slice(0, MAX_COURSE_EXERCISE_TASKS)
    .map((entry) => entry.task);
}

function findItemCourseContextMap(
  courses: readonly Course[],
  getLessonsByCourseId: (courseId: string) => readonly Lesson[],
): ReadonlyMap<string, DifficultyPracticeCourseContext> {
  const contextByItemKey = new Map<string, DifficultyPracticeCourseContext>();

  for (const course of courses) {
    const lessons = [...getLessonsByCourseId(course.id)].sort(
      (first, second) => first.order - second.order,
    );

    for (const lesson of lessons) {
      const vocabularyActivity = lesson.activities.find(
        (activity) => activity.type === "vocabulary",
      );

      if (!vocabularyActivity) {
        continue;
      }

      for (const item of lesson.items) {
        const key = getItemKey(item);

        if (!contextByItemKey.has(key)) {
          contextByItemKey.set(key, {
            courseId: course.id,
            lessonId: lesson.id,
            activityId: vocabularyActivity.id,
          });
        }
      }
    }
  }

  return contextByItemKey;
}

function getRecognitionStatistics(
  itemStat: ItemStatistics,
): VocabularyRecognitionStatistics | null {
  for (const exercise of itemStat.exerciseStatistics) {
    if (exercise.exerciseType === "vocabulary-recognition") {
      return exercise;
    }
  }

  return null;
}

function buildDifficultyPracticeTasks(
  statisticsItems: readonly ItemStatistics[],
  excludedItemKeys: ReadonlySet<string>,
  courseContextByItemKey: ReadonlyMap<string, DifficultyPracticeCourseContext>,
  resolveDisplay: (item: LearningItemReference) => StudyPlanItemDisplay,
): readonly DifficultyPracticeStudyPlanTask[] {
  const candidates: Array<{
    readonly itemStat: ItemStatistics;
    readonly recognition: VocabularyRecognitionStatistics;
    readonly key: string;
  }> = [];

  for (const itemStat of statisticsItems) {
    const key = getItemKey(itemStat.item);

    if (excludedItemKeys.has(key)) {
      continue;
    }

    const recognition = getRecognitionStatistics(itemStat);

    if (!recognition) {
      continue;
    }

    if (
      recognition.attemptCount <= 0 ||
      !Number.isFinite(recognition.difficultyRate) ||
      recognition.difficultyRate <= 0
    ) {
      continue;
    }

    candidates.push({ itemStat, recognition, key });
  }

  return candidates
    .sort((first, second) => {
      if (second.recognition.difficultyRate !== first.recognition.difficultyRate) {
        return second.recognition.difficultyRate - first.recognition.difficultyRate;
      }

      if (second.recognition.incorrectCount !== first.recognition.incorrectCount) {
        return second.recognition.incorrectCount - first.recognition.incorrectCount;
      }

      if (second.recognition.attemptCount !== first.recognition.attemptCount) {
        return second.recognition.attemptCount - first.recognition.attemptCount;
      }

      return first.key.localeCompare(second.key);
    })
    .slice(0, MAX_DIFFICULTY_PRACTICE_TASKS)
    .map(({ itemStat, recognition, key }) => {
      const display = resolveDisplay(itemStat.item);
      const difficultyPercent = Math.round(recognition.difficultyRate * 100);
      const courseContext = courseContextByItemKey.get(key);
      const route = courseContext
        ? `/courses/${courseContext.courseId}/lessons/${courseContext.lessonId}`
        : "/library/vocabulary";

      const label = display.pinyin
        ? `${display.simplified} (${display.pinyin})`
        : display.simplified;

      return {
        id: `difficulty-practice:${itemStat.item.kind}:${itemStat.item.id}`,
        priority: 4,
        kind: "difficulty-practice",
        title: `Reinforce ${label}`,
        description: `${difficultyPercent}% recognition difficulty (${recognition.incorrectCount}/${recognition.attemptCount} missed).`,
        estimatedMinutes: 4,
        route,
        item: itemStat.item,
        difficultyRate: recognition.difficultyRate,
        attemptCount: recognition.attemptCount,
        ...(courseContext ? { courseContext } : {}),
      };
    });
}

export function generateDailyStudyPlanSnapshot(
  input: GenerateDailyStudyPlanInput,
): DailyStudyPlanSnapshot {
  const resolveDisplay = input.resolveItemDisplay;
  const nowMs = input.now.getTime();
  const dateKey = getLocalDateKey(input.now);
  const latestStatuses = resolveLatestStatusesSafe(input.records);

  const priority1Task = buildDueFlashcardsTask(
    input.flashcards,
    input.sessions,
    latestStatuses,
    resolveDisplay,
    nowMs,
  );

  const priority2Tasks = buildNeedsPracticeTasks(
    input.records,
    latestStatuses,
    resolveDisplay,
  );

  const priority3Tasks = buildCourseExerciseTasks(
    input.courses,
    input.getLessonsByCourseId,
    input.sessions,
    input.records,
  );

  const coveredItemKeys = new Set<string>();

  if (priority1Task) {
    for (const item of priority1Task.items) {
      coveredItemKeys.add(getItemKey(item));
    }
  }

  for (const task of priority2Tasks) {
    coveredItemKeys.add(getItemKey(task.item));
  }

  const courseContextByItemKey = findItemCourseContextMap(
    input.courses,
    input.getLessonsByCourseId,
  );

  const priority4Tasks = buildDifficultyPracticeTasks(
    input.statistics.items,
    coveredItemKeys,
    courseContextByItemKey,
    resolveDisplay,
  );

  const tasks: StudyPlanTask[] = [
    ...(priority1Task ? [priority1Task] : []),
    ...priority2Tasks,
    ...priority3Tasks,
    ...priority4Tasks,
  ];

  return {
    version: DAILY_STUDY_PLAN_VERSION,
    dateKey,
    generatedAt: input.now.toISOString(),
    tasks,
  };
}
