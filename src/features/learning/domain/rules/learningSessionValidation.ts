import type {
  LearningExerciseType,
  LearningSession,
  LearningSessionStatus,
} from "../types/learningSession";

const EXERCISE_TYPES: readonly LearningExerciseType[] = [
  "vocabulary-recognition",
  "writing-practice",
  "memory-writing",
  "flashcards",
];

const SESSION_STATUSES: readonly LearningSessionStatus[] = [
  "in-progress",
  "completed",
  "abandoned",
];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isJsonValue(value: unknown): boolean {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return true;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }

  if (typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  if (prototype !== Object.prototype && prototype !== null) {
    return false;
  }

  return Object.values(value).every(isJsonValue);
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    isJsonValue(value)
  );
}

function isValidContext(value: unknown): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const context = value as Record<string, unknown>;

  return (
    isNonEmptyString(context.courseId) &&
    isNonEmptyString(context.lessonId) &&
    isNonEmptyString(context.activityId)
  );
}

export function isLearningSession(value: unknown): value is LearningSession {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const session = value as Record<string, unknown>;

  if (
    !isNonEmptyString(session.id) ||
    !EXERCISE_TYPES.includes(session.exerciseType as LearningExerciseType) ||
    !SESSION_STATUSES.includes(session.status as LearningSessionStatus) ||
    typeof session.startedAt !== "string" ||
    !Number.isFinite(Date.parse(session.startedAt)) ||
    !Number.isInteger(session.totalItems) ||
    !Number.isInteger(session.completedItems) ||
    (session.totalItems as number) <= 0 ||
    (session.completedItems as number) < 0 ||
    (session.completedItems as number) > (session.totalItems as number)
  ) {
    return false;
  }

  if (
    session.completedAt !== null &&
    (typeof session.completedAt !== "string" ||
      !Number.isFinite(Date.parse(session.completedAt)))
  ) {
    return false;
  }

  if (session.status === "completed") {
    if (
      session.completedAt === null ||
      session.completedItems !== session.totalItems
    ) {
      return false;
    }
  } else if (session.completedAt !== null) {
    return false;
  }

  if (session.context !== undefined && !isValidContext(session.context)) {
    return false;
  }

  if (
    session.exerciseData !== undefined &&
    !isJsonObject(session.exerciseData)
  ) {
    return false;
  }

  return true;
}
