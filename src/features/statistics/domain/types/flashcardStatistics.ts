import type { FlashcardRating } from "../../../learning/domain/types";
import type { FlashcardDirection } from "../../../flashcards/domain/types/flashcardDirection";
import type { LearningItemReference } from "../../../learning/domain/types";

export interface FlashcardRatingStatistics {
  readonly again: number;
  readonly hard: number;
  readonly good: number;
  readonly easy: number;
}

export interface FlashcardReviewStatistics {
  readonly totalReviews: number;
  readonly ratings: FlashcardRatingStatistics;
  readonly averageResponseTimeMs: number | null;
}

export interface FlashcardDirectionStatistics {
  readonly direction: FlashcardDirection;
  readonly cardCount: number;
  readonly reviewedCardCount: number;
  readonly dueCardCount: number;
}

export interface FlashcardKindStatistics {
  readonly kind: LearningItemReference["kind"];
  readonly cardCount: number;
  readonly reviewedCardCount: number;
}

export interface FlashcardCardStatistics {
  readonly item: LearningItemReference;
  readonly direction: FlashcardDirection;
  readonly difficulty: number;
  readonly stability: number;
  readonly lapses: number;
  readonly reps: number;
  readonly dueAt: string;
  readonly lastReviewAt: string | null;
  readonly createdAt: string;
  readonly ratings: FlashcardRatingStatistics;
}

export interface FlashcardActivityStatistics {
  /** UTC date in YYYY-MM-DD format. */
  readonly date: string;
  readonly reviewCount: number;
  readonly ratings: FlashcardRatingStatistics;
}

export interface FlashcardLearningStatistics {
  readonly totalCardCount: number;
  readonly reviewedCardCount: number;
  readonly newCardCount: number;
  readonly dueCardCount: number;
  readonly review: FlashcardReviewStatistics;
  readonly directions: readonly FlashcardDirectionStatistics[];
  readonly kinds: readonly FlashcardKindStatistics[];
  readonly difficultCards: readonly FlashcardCardStatistics[];
  readonly wellKnownCards: readonly FlashcardCardStatistics[];
  readonly dailyActivity: readonly FlashcardActivityStatistics[];
}

export type { FlashcardRating };
