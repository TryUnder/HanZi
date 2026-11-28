
import {
  DefaultScheduler,
  Rating,
  type DefaultSchedulerCard,
} from "ts-fsrs";

import type { FlashcardScheduler } from "../../domain/ports/flashcardScheduler";
import type {
  FlashcardRating,
  FlashcardScheduleResult,
} from "../../domain/types/flashcardReview";
import type { FlashcardSchedulerState } from "../../domain/types/flashcard";

type FsrsScheduler = Awaited<ReturnType<typeof DefaultScheduler>>;
type FsrsCard = DefaultSchedulerCard<"FSRS-7">;

// Typy wynikowe newCard() i review() w ts-fsrs nie deklarują
// stabilityFast, chociaż pole występuje w obiektach zwracanych
// przez bibliotekę w runtime.
type FsrsCardResult = Omit<FsrsCard, "stabilityFast"> & {
  readonly stabilityFast?: number;
};

type FsrsGrade = 1 | 2 | 3 | 4;

const ratingMap: Record<FlashcardRating, FsrsGrade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

function toDomainCard(card: FsrsCardResult): FlashcardSchedulerState {
  return {
    cardId: String(card.cardId),

    stability: card.stability,
    stabilityFast: card.stabilityFast ?? 0,
    difficulty: card.difficulty,

    state: card.state,
    scheduleStatus: card.scheduleStatus,

    dueAt: card.dueAt.toISOString(),
    lastReviewAt: card.lastReviewAt?.toISOString() ?? null,

    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduledDays,
    learningStep: card.learningStep,
  };
}

function toFsrsCard(card: FlashcardSchedulerState): FsrsCard {
  return {
    cardId: card.cardId,

    stability: card.stability,
    stabilityFast: card.stabilityFast,
    difficulty: card.difficulty,

    state: card.state as FsrsCard["state"],
    scheduleStatus: card.scheduleStatus as FsrsCard["scheduleStatus"],

    dueAt: new Date(card.dueAt),
    lastReviewAt: card.lastReviewAt
      ? new Date(card.lastReviewAt)
      : null,

    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduledDays,
    learningStep: card.learningStep,
  };
}

export class FsrsFlashcardScheduler implements FlashcardScheduler {
  private readonly scheduler: FsrsScheduler;

  private constructor(scheduler: FsrsScheduler) {
    this.scheduler = scheduler;
  }

  static async create(): Promise<FsrsFlashcardScheduler> {
    const scheduler = await DefaultScheduler({
      version: "FSRS-7",
      allowModelOverride: false,
    });

    return new FsrsFlashcardScheduler(scheduler);
  }

  createCard(now: Date): FlashcardSchedulerState {
    const card = this.scheduler.newCard({ now });

    return toDomainCard(card);
  }

  review(input: {
    readonly card: FlashcardSchedulerState;
    readonly rating: FlashcardRating;
    readonly now: Date;
  }): FlashcardScheduleResult {
    const previousCard = input.card;

    const result = this.scheduler.review({
      card: toFsrsCard(previousCard),
      grade: ratingMap[input.rating],
      now: input.now,
    });

    return {
      card: toDomainCard(result.card),
      reviewLog: {
        rating: input.rating,
        reviewedAt: input.now.toISOString(),
        previousDueAt: previousCard.dueAt,
        previousState: previousCard.state,
      },
    };
  }
}
