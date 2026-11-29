import type { LearningRecord } from "../../../learning/domain/types/learningRecord";
import type { Flashcard } from "../../../flashcards/domain/types/flashcard";
import type { FlashcardDirection } from "../../../flashcards/domain/types/flashcardDirection";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type {
  FlashcardActivityStatistics,
  FlashcardCardStatistics,
  FlashcardDirectionStatistics,
  FlashcardKindStatistics,
  FlashcardLearningStatistics,
  FlashcardRatingStatistics,
} from "../types/flashcardStatistics";

const DIRECTIONS: readonly FlashcardDirection[] = [
  "chinese-to-meaning",
  "meaning-to-chinese",
];

const ITEM_KINDS: readonly LearningItemReference["kind"][] = [
  "character",
  "vocabulary",
];

type MutableRatings = {
  -readonly [Rating in keyof FlashcardRatingStatistics]: number;
};

interface MutableDailyActivity {
  readonly date: string;
  reviewCount: number;
  ratings: MutableRatings;
}

function createEmptyRatings(): MutableRatings {
  return {
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  };
}

function isFlashcardAttempt(
  record: LearningRecord,
): record is Extract<LearningRecord, { activity: "flashcard" }> {
  return record.recordType === "attempt" && record.activity === "flashcard";
}

function getCardKey(
  item: LearningItemReference,
  direction: FlashcardDirection,
): string {
  return `${item.kind}:${item.id}:${direction}`;
}

function toReadonlyRatings(ratings: MutableRatings): FlashcardRatingStatistics {
  return {
    again: ratings.again,
    hard: ratings.hard,
    good: ratings.good,
    easy: ratings.easy,
  };
}

function createCardStatistics(
  flashcard: Flashcard,
  ratings: MutableRatings,
): FlashcardCardStatistics {
  return {
    item: flashcard.item,
    direction: flashcard.direction,
    difficulty: flashcard.scheduler.difficulty,
    stability: flashcard.scheduler.stability,
    lapses: flashcard.scheduler.lapses,
    reps: flashcard.scheduler.reps,
    dueAt: flashcard.scheduler.dueAt,
    lastReviewAt: flashcard.scheduler.lastReviewAt,
    createdAt: flashcard.createdAt,
    ratings: toReadonlyRatings(ratings),
  };
}

export function aggregateFlashcardStatistics(
  flashcards: readonly Flashcard[],
  records: readonly LearningRecord[],
  asOf: Date,
): FlashcardLearningStatistics {
  const asOfTimestamp = asOf.getTime();

  const ratingsByCard = new Map<string, MutableRatings>();
  const dailyActivity = new Map<string, MutableDailyActivity>();

  const ratings = createEmptyRatings();

  let totalResponseTime = 0;
  let responseTimeCount = 0;
  let reviewCount = 0;

  for (const record of records) {
    if (!isFlashcardAttempt(record)) {
      continue;
    }

    const { item, details, occurredAt } = record;
    const direction = details.direction;

    if (!direction) {
      continue;
    }

    reviewCount += 1;
    ratings[details.rating] += 1;

    const cardKey = getCardKey(item, direction);
    const cardRatings = ratingsByCard.get(cardKey) ?? createEmptyRatings();

    cardRatings[details.rating] += 1;
    ratingsByCard.set(cardKey, cardRatings);

    if (details.responseTimeMs !== undefined) {
      totalResponseTime += details.responseTimeMs;
      responseTimeCount += 1;
    }

    const date = occurredAt.slice(0, 10);
    const daily = dailyActivity.get(date) ?? {
      date,
      reviewCount: 0,
      ratings: createEmptyRatings(),
    };

    daily.ratings[details.rating] += 1;
    daily.reviewCount += 1;

    dailyActivity.set(date, daily);
  }

  const cardStatistics = flashcards.map((flashcard) => {
    const key = getCardKey(flashcard.item, flashcard.direction);

    return createCardStatistics(
      flashcard,
      ratingsByCard.get(key) ?? createEmptyRatings(),
    );
  });

  const reviewedCards = cardStatistics.filter((card) => card.reps > 0);

  const dueCards = reviewedCards.filter(
    (card) => Date.parse(card.dueAt) <= asOfTimestamp,
  );

  const directionStatistics: FlashcardDirectionStatistics[] = DIRECTIONS.map(
    (direction) => {
      const directionCards = cardStatistics.filter(
        (card) => card.direction === direction,
      );

      return {
        direction,
        cardCount: directionCards.length,
        reviewedCardCount: directionCards.filter((card) => card.reps > 0)
          .length,
        dueCardCount: directionCards.filter(
          (card) => card.reps > 0 && Date.parse(card.dueAt) <= asOfTimestamp,
        ).length,
      };
    },
  );

  const kindStatistics: FlashcardKindStatistics[] = ITEM_KINDS.map((kind) => {
    const kindCards = cardStatistics.filter((card) => card.item.kind === kind);

    return {
      kind,
      cardCount: kindCards.length,
      reviewedCardCount: kindCards.filter((card) => card.reps > 0).length,
    };
  });

  const difficultCards = [...reviewedCards].sort(
    (first, second) =>
      second.difficulty - first.difficulty || second.lapses - first.lapses,
  );

  const wellKnownCards = [...reviewedCards].sort(
    (first, second) =>
      second.stability - first.stability || second.reps - first.reps,
  );

  const sortedDailyActivity: FlashcardActivityStatistics[] = [
    ...dailyActivity.values(),
  ]
    .sort((first, second) => first.date.localeCompare(second.date))
    .map((daily) => ({
      date: daily.date,
      reviewCount: daily.reviewCount,
      ratings: toReadonlyRatings(daily.ratings),
    }));

  return {
    totalCardCount: cardStatistics.length,
    reviewedCardCount: reviewedCards.length,
    newCardCount: cardStatistics.length - reviewedCards.length,
    dueCardCount: dueCards.length,
    review: {
      totalReviews: reviewCount,
      ratings: toReadonlyRatings(ratings),
      averageResponseTimeMs:
        responseTimeCount > 0 ? totalResponseTime / responseTimeCount : null,
    },
    directions: directionStatistics,
    kinds: kindStatistics,
    difficultCards: difficultCards.slice(0, 8),
    wellKnownCards: wellKnownCards.slice(0, 8),
    dailyActivity: sortedDailyActivity,
  };
}
