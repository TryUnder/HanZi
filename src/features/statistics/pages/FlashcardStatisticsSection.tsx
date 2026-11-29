
import type {
  FlashcardCardStatistics,
  FlashcardLearningStatistics,
} from "../domain/types/flashcardStatistics";

import { resolveStatisticsItemDisplay } from "../application/resolvers/resolveStatisticsItemDisplay";

import styles from "./FlashcardStatisticsSection.module.css";
import heatmapStyles from "./StatisticsPage.module.css";

interface FlashcardStatisticsSectionProps {
  readonly statistics: FlashcardLearningStatistics;
}

interface ActivityDay {
  readonly date: string;
  readonly reviewCount: number;
  readonly level: number;
}

interface ActivityWeek {
  readonly key: string;
  readonly monthLabel: string;
  readonly days: readonly (ActivityDay | null)[];
}

const MAX_ACTIVITY_WEEKS = 52;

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

function formatActivityDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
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

function getUtcDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

function getDateKey(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function getMonday(value: Date): Date {
  const monday = new Date(value);
  const day = monday.getUTCDay();

  monday.setUTCDate(monday.getUTCDate() - (day === 0 ? 6 : day - 1));
  monday.setUTCHours(0, 0, 0, 0);

  return monday;
}

function getActivityLevel(
  reviewCount: number,
  maximum: number,
): number {
  if (reviewCount === 0) return 0;

  const ratio = reviewCount / maximum;

  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;

  return 4;
}

function buildActivityWeeks(
  dailyActivity: FlashcardLearningStatistics["dailyActivity"],
): readonly ActivityWeek[] {
  if (dailyActivity.length === 0) return [];

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const todayKey = getDateKey(today);

  const sortedActivity = [...dailyActivity]
    .filter((day) => day.date <= todayKey)
    .sort((first, second) => first.date.localeCompare(second.date));

  if (sortedActivity.length === 0) return [];

  const firstActivityDate = getUtcDate(sortedActivity[0]!.date);

  const rollingStartDate = new Date(today);
  rollingStartDate.setUTCDate(
    rollingStartDate.getUTCDate() - (MAX_ACTIVITY_WEEKS - 1) * 7,
  );

  const firstActivityWeekStart = getMonday(firstActivityDate);
  const startDate =
    firstActivityWeekStart > rollingStartDate
      ? firstActivityWeekStart
      : rollingStartDate;

  const startWeek = getMonday(startDate);
  const endWeek = getMonday(today);

  const activityByDate = new Map(
    sortedActivity.map((day) => [day.date, day.reviewCount]),
  );

  const maximumDailyReviews = Math.max(
    1,
    ...sortedActivity.map((day) => day.reviewCount),
  );

  const weeks: ActivityWeek[] = [];
  const cursor = new Date(startWeek);
  let previousMonth = -1;

  while (cursor <= endWeek) {
    const weekStart = new Date(cursor);
    const weekKey = getDateKey(weekStart);
    const month = weekStart.getUTCMonth();

    const monthLabel =
      weeks.length === 0 || month !== previousMonth
        ? new Intl.DateTimeFormat("en", {
            month: "short",
            timeZone: "UTC",
          }).format(weekStart)
        : "";

    previousMonth = month;

    const days: (ActivityDay | null)[] = [];

    for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
      const date = new Date(weekStart);
      date.setUTCDate(date.getUTCDate() + dayOffset);

      const dateKey = getDateKey(date);

      if (dateKey < getDateKey(startDate) || dateKey > todayKey) {
        days.push(null);
        continue;
      }

      const reviewCount = activityByDate.get(dateKey) ?? 0;

      days.push({
        date: dateKey,
        reviewCount,
        level: getActivityLevel(reviewCount, maximumDailyReviews),
      });
    }

    weeks.push({
      key: weekKey,
      monthLabel,
      days,
    });

    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }

  return weeks;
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
      <span className={styles.cardRank}>
        {String(rank).padStart(2, "0")}
      </span>

      <div className={styles.characterTile}>
        <strong lang="zh">{display.simplified}</strong>
        {display.traditional &&
          display.traditional !== display.simplified && (
            <span>{display.traditional}</span>
          )}
      </div>

      <div className={styles.cardDetails}>
        <strong className={styles.cardPinyin}>
          {display.pinyin || "—"}
        </strong>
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
  const activityWeeks = buildActivityWeeks(statistics.dailyActivity);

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
            Track your memory performance, review habits and progress
            across both learning directions.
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
                      {Math.round(
                        (review.ratings[rating] / ratingTotal) * 100,
                      )}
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
                <small>
                  {formatNumber(kind.reviewedCardCount)} reviewed
                </small>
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
            <p>Your flashcard reviews over the last 52 weeks.</p>
          </div>
          <strong className={styles.totalReviews}>
            {formatNumber(totalActivityReviews)}
            <small>reviews</small>
          </strong>
        </div>

        {activityWeeks.length === 0 ? (
          <div className={styles.emptyState}>
            No flashcard review activity has been recorded yet.
          </div>
        ) : (
          <div className={heatmapStyles.heatmapContainer}>
            <div className={heatmapStyles.heatmapScroll}>
              <div className={heatmapStyles.heatmap}>
                <div
                  className={heatmapStyles.weekdayLabels}
                  aria-hidden="true"
                >
                  <span>Mon</span>
                  <span />
                  <span>Wed</span>
                  <span />
                  <span>Fri</span>
                  <span />
                  <span>Sun</span>
                </div>

                <div className={heatmapStyles.heatmapContent}>
                  <div
                    className={heatmapStyles.monthLabels}
                    style={{
                      gridTemplateColumns: `repeat(${activityWeeks.length}, var(--heatmap-week-width))`,
                    }}
                    aria-hidden="true"
                  >
                    {activityWeeks.map((week) => (
                      <span key={week.key}>{week.monthLabel}</span>
                    ))}
                  </div>

                  <div
                    className={heatmapStyles.activityWeeks}
                    style={{
                      gridTemplateColumns: `repeat(${activityWeeks.length}, var(--heatmap-week-width))`,
                    }}
                  >
                    {activityWeeks.map((week, weekIndex) => (
                      <div
                        className={heatmapStyles.activityWeek}
                        key={week.key}
                      >
                        {week.days.map((day, dayIndex) =>
                          day ? (
                            <span
                              className={heatmapStyles.activityDay}
                              data-level={day.level}
                              data-tooltip={`${formatActivityDate(day.date)} · ${day.reviewCount} ${day.reviewCount === 1 ? "review" : "reviews"}`}
                              data-tooltip-align={
                                weekIndex < 3
                                  ? "start"
                                  : weekIndex >= activityWeeks.length - 3
                                    ? "end"
                                    : "center"
                              }
                              tabIndex={0}
                              key={day.date}
                              aria-label={`${formatActivityDate(day.date)}: ${day.reviewCount} ${day.reviewCount === 1 ? "review" : "reviews"}`}
                            />
                          ) : (
                            <span
                              className={heatmapStyles.activityDayPlaceholder}
                              key={`empty-${week.key}-${dayIndex}`}
                              aria-hidden="true"
                            />
                          ),
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className={heatmapStyles.heatmapFooter}>
              <span className={heatmapStyles.heatmapSummary}>
                {formatNumber(totalActivityReviews)} reviews recorded
              </span>

              <div className={heatmapStyles.heatmapLegend}>
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((level) => (
                  <span
                    className={heatmapStyles.legendSquare}
                    data-level={level}
                    key={level}
                  />
                ))}
                <span>More</span>
              </div>
            </div>
          </div>
        )}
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
