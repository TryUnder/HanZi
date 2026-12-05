import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type {
  CourseExerciseStudyPlanTask,
  DailyStudyPlanSnapshot,
  DifficultyPracticeCourseContext,
  DifficultyPracticeStudyPlanTask,
  DueFlashcardsStudyPlanTask,
  NeedsPracticeStudyPlanTask,
  StudyPlanTask,
  SupportedCourseActivityType,
  SupportedCourseExerciseType,
} from "../types/dailyStudyPlan";
import { isValidDateKey, parseValidTimestamp } from "./dailyStudyPlanDate";

export const DAILY_STUDY_PLAN_STORAGE_KEY = "hanzi:daily-study-plan";
export const DAILY_STUDY_PLAN_VERSION = 1;

const COURSE_ACTIVITY_TO_EXERCISE: Record<
  SupportedCourseActivityType,
  SupportedCourseExerciseType
> = {
  vocabulary: "vocabulary-recognition",
  writing: "writing-practice",
  "writing-memory": "memory-writing",
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidItemReference(value: unknown): value is LearningItemReference {
  if (!isPlainObject(value)) {
    return false;
  }

  return (
    (value.kind === "character" || value.kind === "vocabulary") &&
    isNonEmptyString(value.id)
  );
}

function isValidTaskBase(task: Record<string, unknown>): boolean {
  return (
    isNonEmptyString(task.id) &&
    isNonEmptyString(task.title) &&
    isNonEmptyString(task.description) &&
    typeof task.estimatedMinutes === "number" &&
    Number.isInteger(task.estimatedMinutes) &&
    task.estimatedMinutes > 0 &&
    isNonEmptyString(task.route) &&
    task.route.startsWith("/")
  );
}

function isValidDueFlashcardsTask(
  task: Record<string, unknown>,
): task is Record<string, unknown> & DueFlashcardsStudyPlanTask {
  return (
    task.kind === "due-flashcards" &&
    task.priority === 1 &&
    Array.isArray(task.flashcardIds) &&
    task.flashcardIds.length > 0 &&
    task.flashcardIds.every(isNonEmptyString) &&
    Array.isArray(task.items) &&
    task.items.every(isValidItemReference)
  );
}

function isValidNeedsPracticeTask(
  task: Record<string, unknown>,
): task is Record<string, unknown> & NeedsPracticeStudyPlanTask {
  return (
    task.kind === "needs-practice-item" &&
    task.priority === 2 &&
    isValidItemReference(task.item) &&
    (task.lastAttemptAt === null || parseValidTimestamp(task.lastAttemptAt) !== null)
  );
}

function isSupportedCourseActivityType(
  value: unknown,
): value is SupportedCourseActivityType {
  return (
    value === "vocabulary" ||
    value === "writing" ||
    value === "writing-memory"
  );
}

function isValidCourseExerciseTask(
  task: Record<string, unknown>,
): task is Record<string, unknown> & CourseExerciseStudyPlanTask {
  if (
    task.kind !== "course-exercise" ||
    task.priority !== 3 ||
    !isNonEmptyString(task.courseId) ||
    !isNonEmptyString(task.lessonId) ||
    !isNonEmptyString(task.activityId) ||
    !isSupportedCourseActivityType(task.activityType)
  ) {
    return false;
  }

  return task.exerciseType === COURSE_ACTIVITY_TO_EXERCISE[task.activityType];
}

function isValidCourseContext(
  value: unknown,
): value is DifficultyPracticeCourseContext {
  if (!isPlainObject(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.courseId) &&
    isNonEmptyString(value.lessonId) &&
    isNonEmptyString(value.activityId)
  );
}

function isValidDifficultyPracticeTask(
  task: Record<string, unknown>,
): task is Record<string, unknown> & DifficultyPracticeStudyPlanTask {
  if (
    task.kind !== "difficulty-practice" ||
    task.priority !== 4 ||
    !isValidItemReference(task.item) ||
    typeof task.difficultyRate !== "number" ||
    !Number.isFinite(task.difficultyRate) ||
    task.difficultyRate <= 0 ||
    task.difficultyRate > 1 ||
    typeof task.attemptCount !== "number" ||
    !Number.isInteger(task.attemptCount) ||
    task.attemptCount <= 0
  ) {
    return false;
  }

  if (
    task.courseContext !== undefined &&
    !isValidCourseContext(task.courseContext)
  ) {
    return false;
  }

  return true;
}

export function isValidStudyPlanTask(value: unknown): value is StudyPlanTask {
  if (!isPlainObject(value) || !isValidTaskBase(value)) {
    return false;
  }

  switch (value.kind) {
    case "due-flashcards":
      return isValidDueFlashcardsTask(value);
    case "needs-practice-item":
      return isValidNeedsPracticeTask(value);
    case "course-exercise":
      return isValidCourseExerciseTask(value);
    case "difficulty-practice":
      return isValidDifficultyPracticeTask(value);
    default:
      return false;
  }
}

export function isValidStudyPlanSnapshot(
  value: unknown,
): value is DailyStudyPlanSnapshot {
  if (!isPlainObject(value)) {
    return false;
  }

  if (
    value.version !== DAILY_STUDY_PLAN_VERSION ||
    !isValidDateKey(value.dateKey) ||
    parseValidTimestamp(value.generatedAt) === null ||
    !Array.isArray(value.tasks)
  ) {
    return false;
  }

  const seenIds = new Set<string>();

  for (const task of value.tasks) {
    if (!isValidStudyPlanTask(task) || seenIds.has(task.id)) {
      return false;
    }

    seenIds.add(task.id);
  }

  return true;
}
