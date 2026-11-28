export type FlashcardRating = "again" | "hard" | "good" | "easy";

export interface FlashcardSchedulerReviewLog {
  readonly rating: FlashcardRating;
  readonly reviewedAt: string;
  readonly previousDueAt: string;
  readonly previousState: number;
}

export interface FlashcardScheduleResult {
  readonly card: FlashcardSchedulerState;
  readonly reviewLog: FlashcardSchedulerReviewLog;
}

import type { FlashcardSchedulerState } from "./flashcard";
