import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { LearningRecord } from "../../../learning/domain/types/learningRecord";
import type { LearningSession } from "../../../learning/domain/types/learningSession";
import type {
  CourseExerciseStudyPlanTask,
  DailyStudyPlan,
  DailyStudyPlanSnapshot,
  DailyStudyPlanTaskView,
  DifficultyPracticeStudyPlanTask,
  DueFlashcardsStudyPlanTask,
  NeedsPracticeStudyPlanTask,
  StudyPlanTask,
} from "../types/dailyStudyPlan";
import { isTimestampOnLocalDate } from "./dailyStudyPlanDate";

export interface EvaluateDailyStudyPlanInput {
  readonly sessions: readonly LearningSession[];
  readonly records?: readonly LearningRecord[];
}

interface FlashcardQueueEntryView {
  readonly flashcardId: string;
  readonly item: LearningItemReference;
  readonly status: "pending" | "completed";
}

function getItemKey(item: LearningItemReference): string {
  return `${item.kind}:${item.id}`;
}

function extractFlashcardQueueEntries(
  session: LearningSession,
): readonly FlashcardQueueEntryView[] {
  if (session.exerciseType !== "flashcards" || session.status === "abandoned") {
    return [];
  }

  const flashcards = session.exerciseData?.flashcards;

  if (
    typeof flashcards !== "object" ||
    flashcards === null ||
    Array.isArray(flashcards)
  ) {
    return [];
  }

  const data = flashcards as Record<string, unknown>;

  if (data.mode !== "my-learning" || !Array.isArray(data.cards)) {
    return [];
  }

  const entries: FlashcardQueueEntryView[] = [];

  for (const rawEntry of data.cards) {
    if (
      typeof rawEntry !== "object" ||
      rawEntry === null ||
      Array.isArray(rawEntry)
    ) {
      continue;
    }

    const entry = rawEntry as Record<string, unknown>;
    const item = entry.item as Record<string, unknown> | undefined;

    if (
      typeof entry.flashcardId === "string" &&
      entry.flashcardId.trim().length > 0 &&
      (entry.status === "pending" || entry.status === "completed") &&
      typeof item === "object" &&
      item !== null &&
      (item.kind === "character" || item.kind === "vocabulary") &&
      typeof item.id === "string" &&
      item.id.trim().length > 0
    ) {
      entries.push({
        flashcardId: entry.flashcardId,
        item: {
          kind: item.kind,
          id: item.id,
        },
        status: entry.status,
      });
    }
  }

  return entries;
}

function isFlashcardSessionRelevantForDate(
  session: LearningSession,
  dateKey: string,
  records: readonly LearningRecord[],
): boolean {
  if (session.exerciseType !== "flashcards" || session.status === "abandoned") {
    return false;
  }

  if (session.status === "completed") {
    return isTimestampOnLocalDate(session.completedAt, dateKey);
  }

  if (isTimestampOnLocalDate(session.startedAt, dateKey)) {
    return true;
  }

  return records.some(
    (record) =>
      record.recordType === "attempt" &&
      record.activity === "flashcard" &&
      record.details.sessionId === session.id &&
      isTimestampOnLocalDate(record.occurredAt, dateKey),
  );
}

function evaluateDueFlashcardsCompletion(
  task: DueFlashcardsStudyPlanTask,
  dateKey: string,
  sessions: readonly LearningSession[],
  records: readonly LearningRecord[],
): { readonly isCompleted: boolean; readonly completionSessionId: string | null } {
  const completedCardToSession = new Map<string, string>();

  for (const session of sessions) {
    if (!isFlashcardSessionRelevantForDate(session, dateKey, records)) {
      continue;
    }

    const entries = extractFlashcardQueueEntries(session);

    for (const entry of entries) {
      if (entry.status === "completed") {
        completedCardToSession.set(entry.flashcardId, session.id);
      }
    }
  }

  const allDueCardsCompleted =
    task.flashcardIds.length > 0 &&
    task.flashcardIds.every((cardId) => completedCardToSession.has(cardId));

  if (!allDueCardsCompleted) {
    return { isCompleted: false, completionSessionId: null };
  }

  const firstCardId = task.flashcardIds[0];

  return {
    isCompleted: true,
    completionSessionId:
      (firstCardId ? completedCardToSession.get(firstCardId) : null) ?? null,
  };
}

function evaluateNeedsPracticeCompletion(
  task: NeedsPracticeStudyPlanTask,
  dateKey: string,
  sessions: readonly LearningSession[],
  records: readonly LearningRecord[],
): { readonly isCompleted: boolean; readonly completionSessionId: string | null } {
  const targetItemKey = getItemKey(task.item);

  for (const session of sessions) {
    if (!isFlashcardSessionRelevantForDate(session, dateKey, records)) {
      continue;
    }

    const entries = extractFlashcardQueueEntries(session);
    const matched = entries.some(
      (entry) =>
        entry.status === "completed" &&
        getItemKey(entry.item) === targetItemKey,
    );

    if (matched) {
      return { isCompleted: true, completionSessionId: session.id };
    }
  }

  const completedSessionIdsToday = new Set(
    sessions
      .filter(
        (session) =>
          session.status === "completed" &&
          isTimestampOnLocalDate(session.completedAt, dateKey),
      )
      .map((session) => session.id),
  );

  for (const record of records) {
    if (
      record.recordType === "attempt" &&
      getItemKey(record.item) === targetItemKey &&
      record.context?.sessionId &&
      completedSessionIdsToday.has(record.context.sessionId)
    ) {
      return {
        isCompleted: true,
        completionSessionId: record.context.sessionId,
      };
    }
  }

  return { isCompleted: false, completionSessionId: null };
}

function evaluateCourseExerciseCompletion(
  task: CourseExerciseStudyPlanTask,
  dateKey: string,
  sessions: readonly LearningSession[],
): { readonly isCompleted: boolean; readonly completionSessionId: string | null } {
  const matchingCompletedSession = sessions.find(
    (session) =>
      session.status === "completed" &&
      session.exerciseType === task.exerciseType &&
      session.context?.courseId === task.courseId &&
      session.context.lessonId === task.lessonId &&
      session.context.activityId === task.activityId &&
      isTimestampOnLocalDate(session.completedAt, dateKey),
  );

  if (!matchingCompletedSession) {
    return { isCompleted: false, completionSessionId: null };
  }

  return {
    isCompleted: true,
    completionSessionId: matchingCompletedSession.id,
  };
}

function evaluateDifficultyPracticeCompletion(
  task: DifficultyPracticeStudyPlanTask,
  dateKey: string,
  sessions: readonly LearningSession[],
  records: readonly LearningRecord[],
): { readonly isCompleted: boolean; readonly completionSessionId: string | null } {
  const completedRecognitionSessionsById = new Map<string, LearningSession>();

  for (const session of sessions) {
    if (
      session.status === "completed" &&
      session.exerciseType === "vocabulary-recognition" &&
      isTimestampOnLocalDate(session.completedAt, dateKey)
    ) {
      completedRecognitionSessionsById.set(session.id, session);
    }
  }

  if (completedRecognitionSessionsById.size === 0) {
    return { isCompleted: false, completionSessionId: null };
  }

  const targetItemKey = getItemKey(task.item);

  for (const record of records) {
    if (
      record.recordType !== "attempt" ||
      record.activity !== "recognition" ||
      getItemKey(record.item) !== targetItemKey ||
      !record.context?.sessionId
    ) {
      continue;
    }

    const session = completedRecognitionSessionsById.get(
      record.context.sessionId,
    );

    if (!session) {
      continue;
    }

    if (task.courseContext) {
      const { courseId, lessonId, activityId } = task.courseContext;

      if (
        record.context.courseId !== courseId ||
        record.context.lessonId !== lessonId ||
        record.context.activityId !== activityId
      ) {
        continue;
      }

      if (
        session.context &&
        (session.context.courseId !== courseId ||
          session.context.lessonId !== lessonId ||
          session.context.activityId !== activityId)
      ) {
        continue;
      }
    }

    return {
      isCompleted: true,
      completionSessionId: session.id,
    };
  }

  return { isCompleted: false, completionSessionId: null };
}

function evaluateTaskCompletion(
  task: StudyPlanTask,
  dateKey: string,
  sessions: readonly LearningSession[],
  records: readonly LearningRecord[],
): DailyStudyPlanTaskView {
  let result: {
    readonly isCompleted: boolean;
    readonly completionSessionId: string | null;
  };

  switch (task.kind) {
    case "due-flashcards":
      result = evaluateDueFlashcardsCompletion(task, dateKey, sessions, records);
      break;
    case "needs-practice-item":
      result = evaluateNeedsPracticeCompletion(task, dateKey, sessions, records);
      break;
    case "course-exercise":
      result = evaluateCourseExerciseCompletion(task, dateKey, sessions);
      break;
    case "difficulty-practice":
      result = evaluateDifficultyPracticeCompletion(
        task,
        dateKey,
        sessions,
        records,
      );
      break;
  }

  return {
    ...task,
    isCompleted: result.isCompleted,
    completionSessionId: result.completionSessionId,
  };
}

export function evaluateDailyStudyPlan(
  snapshot: DailyStudyPlanSnapshot,
  input: EvaluateDailyStudyPlanInput,
): DailyStudyPlan {
  const records = input.records ?? [];

  const tasks = snapshot.tasks.map((task) =>
    evaluateTaskCompletion(task, snapshot.dateKey, input.sessions, records),
  );

  const totalEstimatedMinutes = tasks.reduce(
    (sum, task) => sum + task.estimatedMinutes,
    0,
  );

  const remainingEstimatedMinutes = tasks.reduce(
    (sum, task) => (task.isCompleted ? sum : sum + task.estimatedMinutes),
    0,
  );

  const completedCount = tasks.filter((task) => task.isCompleted).length;

  return {
    dateKey: snapshot.dateKey,
    generatedAt: snapshot.generatedAt,
    tasks,
    totalEstimatedMinutes,
    remainingEstimatedMinutes,
    completedCount,
    totalCount: tasks.length,
  };
}
