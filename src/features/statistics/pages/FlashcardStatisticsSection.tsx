import type {
  FlashcardCardStatistics,
  FlashcardLearningStatistics,
} from "../domain/types/flashcardStatistics";

import { resolveStatisticsItemDisplay } from "../application/resolvers/resolveStatisticsItemDisplay";

import styles from "./FlashcardStatisticsSection.module.css";

interface FlashcardStatisticsSectionProps {
  readonly statistics: FlashcardLearningStatistics;
}

const ratingDefinitions = [
  { rating: "again", label: "Again" },
  { rating: "hard", label: "Hard" },
  { rating: "good", label: "Good" },
  { rating: "easy", label: "Easy" },
] as const;

const directionDefinitions = [
  {
    direction: "chinese-to-meaning",
    label: "Chinese → Meaning",
  },
  {
    direction: "meaning-to-chinese",
    label: "Meaning → Chinese",
  },
] as const;

function formatNumber(value: number): string {
  return value.toLocaleString();
}

function formatDuration(value: number | null): string {
  if (value === null) return "—";

  if (value < 1000) {
    return `${Math.round(value)} ms`;
  }

  return `${(value / 1000).toFixed(1)} s`;
}

function formatDate(value: string | null): string {
  if (!value) return "Never reviewed";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatStability(value: number): string {
  if (value < 1) {
    return `${Math.round(value * 24)} h`;
  }

  return `${value.toFixed(1)} days`;
}

function getRatingTotal(
  ratings: FlashcardLearningStatistics["review"]["ratings"],
): number {
  return ratings.again + ratings.hard + ratings.good + ratings.easy;
}

function getRatingCount(
  ratings: FlashcardLearningStatistics["review"]["ratings"],
  rating: keyof FlashcardLearningStatistics["review"]["ratings"],
): number {
  return ratings[rating];
}

function getActivityDays(
  dailyActivity: FlashcardLearningStatistics["dailyActivity"],
) {
  const activityByDate = new Map(
    dailyActivity.map((day) => [day.date, day.reviewCount]),
  );

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const days = [];

  for (let offset = 83; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - offset);

    const dateKey = date.toISOString().slice(0, 10);

    days.push({
      date: dateKey,
      reviewCount: activityByDate.get(dateKey) ?? 0,
    });
  }

  return days;
}

function getActivityLevel(reviewCount: number, maximum: number): number {
  if (reviewCount === 0) return 0;

  const ratio = reviewCount / maximum;

  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;

  return 4;
}

function FlashcardCardRow({
  card,
  rank,
}: {
  readonly card: FlashcardCardStatistics;
  readonly rank: number;
}) {
  const display = resolveStatisticsItemDisplay(card.item);

  return (
    <li className={styles.cardRow}>
      <span className={styles.cardRank}>{String(rank).padStart(2, "0")}</span>

      <div className={styles.characterTile}>
        <strong lang="zh">{display.simplified}</strong>
        {display.traditional && display.traditional !== display.simplified && (
          <span>{display.traditional}</span>
        )}
      </div>

      <div className={styles.cardDetails}>
        <strong className={styles.cardPinyin}>{display.pinyin || "—"}</strong>
        <span className={styles.cardMeaning}>
          {display.meaning || "Meaning unavailable"}
        </span>
        <span className={styles.cardMetadata}>
          {card.direction === "chinese-to-meaning"
            ? "Chinese → Meaning"
            : "Meaning → Chinese"}
          {" · "}
          {card.item.kind === "character" ? "Character" : "Vocabulary"}
        </span>
      </div>

      <div className={styles.cardMetrics}>
        <span>
          <strong>{card.lapses}</strong>
          <small>Lapses</small>
        </span>
        <span>
          <strong>{formatStability(card.stability)}</strong>
          <small>Stability</small>
        </span>
        <span>
          <strong>{card.reps}</strong>
          <small>Reviews</small>
        </span>
      </div>
    </li>
  );
}

export function FlashcardStatisticsSection({
  statistics,
}: FlashcardStatisticsSectionProps) {
  const { review } = statistics;
  const ratingTotal = getRatingTotal(review.ratings);

  const activityDays = getActivityDays(statistics.dailyActivity);
  const maximumDailyReviews = Math.max(
    1,
    ...activityDays.map((day) => day.reviewCount),
  );

  const totalActivityReviews = statistics.dailyActivity.reduce(
    (total, day) => total + day.reviewCount,
    0,
  );

  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>
        <div>
          <span className={styles.eyebrow}>SPACED REPETITION</span>
          <h2>Flashcard statistics</h2>
          <p>
            Track your memory performance, review habits and progress across
            both learning directions.
          </p>
        </div>
      </header>

      <div className={styles.overviewGrid}>
        <article className={styles.metricCard}>
          <span>Total cards</span>
          <strong>{formatNumber(statistics.totalCardCount)}</strong>
          <small>Created flashcards</small>
        </article>

        <article className={styles.metricCard}>
          <span>Reviewed cards</span>
          <strong>{formatNumber(statistics.reviewedCardCount)}</strong>
          <small>Cards with at least one review</small>
        </article>

        <article className={styles.metricCard}>
          <span>New cards</span>
          <strong>{formatNumber(statistics.newCardCount)}</strong>
          <small>Not reviewed yet</small>
        </article>

        <article className={styles.metricCard}>
          <span>Due cards</span>
          <strong>{formatNumber(statistics.dueCardCount)}</strong>
          <small>Ready for review</small>
        </article>
      </div>

      <div className={styles.contentGrid}>
        <article className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.panelEyebrow}>REVIEW PERFORMANCE</span>
              <h3>Review ratings</h3>
              <p>Your self-assessment after each flashcard review.</p>
            </div>
            <strong className={styles.totalReviews}>
              {formatNumber(review.totalReviews)}
              <small>reviews</small>
            </strong>
          </div>

          {ratingTotal === 0 ? (
            <div className={styles.emptyState}>
              No flashcard reviews recorded yet.
            </div>
          ) : (
            <>
              <div
                className={styles.ratingBar}
                role="img"
                aria-label={ratingDefinitions
                  .map(
                    ({ rating, label }) =>
                      `${label}: ${getRatingCount(review.ratings, rating)}`,
                  )
                  .join(", ")}
              >
                {ratingDefinitions.map(({ rating }) => {
                  const count = getRatingCount(review.ratings, rating);

                  return (
                    <span
                      key={rating}
                      className={styles[rating]}
                      style={{
                        width: `${(count / ratingTotal) * 100}%`,
                      }}
                    />
                  );
                })}
              </div>

              <div className={styles.ratingLegend}>
                {ratingDefinitions.map(({ rating, label }) => (
                  <div className={styles.ratingItem} key={rating}>
                    <span
                      className={`${styles.ratingDot} ${styles[`${rating}Dot`]}`}
                    />
                    <span>{label}</span>
                    <strong>{formatNumber(review.ratings[rating])}</strong>
                    <small>
                      {Math.round((review.ratings[rating] / ratingTotal) * 100)}
                      %
                    </small>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className={styles.responseTime}>
            <span>Average response time</span>
            <strong>{formatDuration(review.averageResponseTimeMs)}</strong>
          </div>
        </article>

        <article className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.panelEyebrow}>LEARNING DIRECTIONS</span>
              <h3>Study breakdown</h3>
              <p>Compare cards and review progress by direction.</p>
            </div>
          </div>

          <div className={styles.directionList}>
            {directionDefinitions.map(({ direction, label }) => {
              const data = statistics.directions.find(
                (entry) => entry.direction === direction,
              );

              const cardCount = data?.cardCount ?? 0;
              const reviewedCount = data?.reviewedCardCount ?? 0;
              const progress =
                cardCount > 0 ? (reviewedCount / cardCount) * 100 : 0;

              return (
                <div className={styles.directionItem} key={direction}>
                  <div className={styles.directionHeading}>
                    <strong>{label}</strong>
                    <span>
                      {reviewedCount}/{cardCount} reviewed
                    </span>
                  </div>

                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <small>{data?.dueCardCount ?? 0} due for review</small>
                </div>
              );
            })}
          </div>

          <div className={styles.kindBreakdown}>
            {statistics.kinds.map((kind) => (
              <div className={styles.kindItem} key={kind.kind}>
                <span>
                  {kind.kind === "character" ? "Characters" : "Vocabulary"}
                </span>
                <strong>{formatNumber(kind.cardCount)}</strong>
                <small>{formatNumber(kind.reviewedCardCount)} reviewed</small>
              </div>
            ))}
          </div>
        </article>
      </div>

      <article className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <span className={styles.panelEyebrow}>CONSISTENCY</span>
            <h3>Review activity</h3>
            <p>Your flashcard reviews over the last 12 weeks.</p>
          </div>
          <strong className={styles.totalReviews}>
            {formatNumber(totalActivityReviews)}
            <small>reviews</small>
          </strong>
        </div>

        <div className={styles.activityGrid}>
          {activityDays.map((day) => (
            <span
              key={day.date}
              className={styles.activityDay}
              data-level={getActivityLevel(
                day.reviewCount,
                maximumDailyReviews,
              )}
              data-tooltip={`${formatDate(day.date)} · ${day.reviewCount} ${day.reviewCount === 1 ? "review" : "reviews"}`}
              tabIndex={0}
              aria-label={`${formatDate(day.date)}: ${day.reviewCount} reviews`}
            />
          ))}
        </div>

        <div className={styles.activityLegend}>
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className={styles.legendSquare}
              data-level={level}
            />
          ))}
          <span>More</span>
        </div>
      </article>

      <div className={styles.contentGrid}>
        <article className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.panelEyebrow}>NEEDS ATTENTION</span>
              <h3>Difficult cards</h3>
              <p>Cards with the highest FSRS difficulty and most lapses.</p>
            </div>
          </div>

          {statistics.difficultCards.length === 0 ? (
            <div className={styles.emptyState}>
              No difficult cards to show yet.
            </div>
          ) : (
            <ol className={styles.cardList}>
              {statistics.difficultCards.slice(0, 5).map((card, index) => (
                <FlashcardCardRow
                  key={`${card.item.kind}:${card.item.id}:${card.direction}`}
                  card={card}
                  rank={index + 1}
                />
              ))}
            </ol>
          )}
        </article>

        <article className={styles.panel}>
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.panelEyebrow}>WELL ESTABLISHED</span>
              <h3>Well-known cards</h3>
              <p>Cards with the highest memory stability.</p>
            </div>
          </div>

          {statistics.wellKnownCards.length === 0 ? (
            <div className={styles.emptyState}>
              Keep reviewing to build your collection of well-known cards.
            </div>
          ) : (
            <ol className={styles.cardList}>
              {statistics.wellKnownCards.slice(0, 5).map((card, index) => (
                <FlashcardCardRow
                  key={`${card.item.kind}:${card.item.id}:${card.direction}`}
                  card={card}
                  rank={index + 1}
                />
              ))}
            </ol>
          )}
        </article>
      </div>
    </section>
  );
}
