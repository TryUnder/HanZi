import type { FlashcardRating } from "../types/flashcardReview";
import type {
  FlashcardScheduleResult,
} from "../types/flashcardReview";
import type { FlashcardSchedulerState } from "../types/flashcard";

export interface FlashcardScheduler {
  createCard(now: Date): FlashcardSchedulerState;

  review(input: {
    readonly card: FlashcardSchedulerState;
    readonly rating: FlashcardRating;
    readonly now: Date;
  }): FlashcardScheduleResult;
}