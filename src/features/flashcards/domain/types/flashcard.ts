import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { FlashcardDirection } from "./flashcardDirection";

export interface FlashcardSchedulerState {
  readonly cardId: string;

  readonly stability: number;
  readonly stabilityFast: number;
  readonly difficulty: number;

  readonly state: number;
  readonly scheduleStatus: string;

  readonly dueAt: string;
  readonly lastReviewAt: string | null;

  readonly reps: number;
  readonly lapses: number;
  readonly scheduledDays: number;
  readonly learningStep: number;
}

export interface Flashcard {
  readonly item: LearningItemReference;
  readonly direction: FlashcardDirection;

  readonly scheduler: FlashcardSchedulerState;

  readonly createdAt: string;
  readonly updatedAt: string;
}
