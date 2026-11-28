
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { Flashcard } from "../types/flashcard";
import type { FlashcardDirection } from "../types/flashcardDirection";
import type { FlashcardSchedulerState } from "../types/flashcard";

const FLASHCARD_DIRECTIONS: readonly FlashcardDirection[] = [
  "chinese-to-meaning",
  "meaning-to-chinese",
];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value))
  );
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && isNonNegativeNumber(value);
}

function isLearningItemReference(
  value: unknown,
): value is LearningItemReference {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    (item.kind === "character" || item.kind === "vocabulary") &&
    isNonEmptyString(item.id)
  );
}

function isFlashcardSchedulerState(
  value: unknown,
): value is FlashcardSchedulerState {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const scheduler = value as Record<string, unknown>;

  return (
    isNonEmptyString(scheduler.cardId) &&
    isNonNegativeNumber(scheduler.stability) &&
    isNonNegativeNumber(scheduler.stabilityFast) &&
    isNonNegativeNumber(scheduler.difficulty) &&
    typeof scheduler.state === "number" &&
    Number.isInteger(scheduler.state) &&
    isNonEmptyString(scheduler.scheduleStatus) &&
    isValidDate(scheduler.dueAt) &&
    (
      scheduler.lastReviewAt === null ||
      isValidDate(scheduler.lastReviewAt)
    ) &&
    isNonNegativeInteger(scheduler.reps) &&
    isNonNegativeInteger(scheduler.lapses) &&
    isNonNegativeNumber(scheduler.scheduledDays) &&
    isNonNegativeInteger(scheduler.learningStep)
  );
}

export function isFlashcard(value: unknown): value is Flashcard {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const flashcard = value as Record<string, unknown>;

  return (
    isLearningItemReference(flashcard.item) &&
    typeof flashcard.direction === "string" &&
    FLASHCARD_DIRECTIONS.includes(
      flashcard.direction as FlashcardDirection,
    ) &&
    isFlashcardSchedulerState(flashcard.scheduler) &&
    isValidDate(flashcard.createdAt) &&
    isValidDate(flashcard.updatedAt)
  );
}
