import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import { flashcardService } from "../../../../app/services/flashcardService";
import { flashcardSessionService } from "../../../../app/services/flashcardSessionService";

import type { Flashcard } from "../../domain/types/flashcard";
import type { FlashcardRating } from "../../domain/types/flashcardReview";
import type {
  FlashcardStudySession,
  MyLearningAvailability,
} from "../../application/services/FlashcardSessionService";
import type { PreparedFlashcardReview } from "../../application/services/FlashcardService";

import { resolveFlashcardPresentation } from "../models/flashcardPresentation";

import styles from "./FlashcardsPage.module.css";

const RATINGS: readonly {
  readonly value: FlashcardRating;
  readonly label: string;
  readonly description: string;
}[] = [
  {
    value: "again",
    label: "Again",
    description: "Didn't remember",
  },
  {
    value: "hard",
    label: "Hard",
    description: "Difficult to recall",
  },
  {
    value: "good",
    label: "Good",
    description: "Remembered correctly",
  },
  {
    value: "easy",
    label: "Easy",
    description: "Remembered instantly",
  },
];

const FLASHCARD_AVAILABILITY_CHANGED_EVENT = "flashcards:availability-changed";

const INITIAL_CURRENT_TIME = Date.now();

function getCurrentTimestamp(): number {
  return Date.now();
}

function getDirectionLabel(card: Flashcard): string {
  return card.direction === "chinese-to-meaning"
    ? "Chinese → Meaning"
    : "Meaning → Chinese";
}

function getItemLabel(card: Flashcard): string {
  return card.item.kind === "character" ? "Character" : "Vocabulary";
}

function getNextReviewTimestamp(cards: readonly Flashcard[]): number | null {
  const timestamps = cards
    .filter((card) => card.scheduler.reps > 0)
    .map((card) => Date.parse(card.scheduler.dueAt))
    .filter(Number.isFinite);

  return timestamps.length > 0 ? Math.min(...timestamps) : null;
}

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));

  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function notifyFlashcardAvailabilityChanged(): void {
  window.dispatchEvent(new CustomEvent(FLASHCARD_AVAILABILITY_CHANGED_EVENT));
}

export function FlashcardsPage() {
  const [study, setStudy] = useState<FlashcardStudySession | null>(null);
  const [availability, setAvailability] =
    useState<MyLearningAvailability | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isMeaningExpanded, setIsMeaningExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingReview, setPendingReview] =
    useState<PreparedFlashcardReview | null>(null);
  const [currentTime, setCurrentTime] = useState(INITIAL_CURRENT_TIME);

  const currentCard = study?.cards[currentIndex] ?? null;

  const presentation = currentCard
    ? resolveFlashcardPresentation(currentCard.item, currentCard.direction)
    : null;

  const isCompleted = study !== null && study.session.status === "completed";

  const completedCount = study
    ? Math.min(study.session.totalItems, study.session.completedItems)
    : 0;

  const progress =
    study && study.session.totalItems > 0
      ? (completedCount / study.session.totalItems) * 100
      : 0;

  const nextReviewTimestamp = availability
    ? availability.nextReviewAt
      ? Date.parse(availability.nextReviewAt)
      : null
    : study
      ? getNextReviewTimestamp(study.cards)
      : null;

  const remainingTime =
    nextReviewTimestamp === null ? null : nextReviewTimestamp - currentTime;

  async function refreshAvailability(): Promise<void> {
    try {
      const service = await flashcardSessionService;
      const result = await service.getMyLearningAvailability();

      setAvailability(result);
      setCurrentTime(getCurrentTimestamp());
    } catch {
      setAvailability(null);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void refreshAvailability();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (nextReviewTimestamp === null) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setCurrentTime(getCurrentTimestamp());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [nextReviewTimestamp]);

  async function handleStartSession() {
    setIsLoading(true);
    setError(null);

    try {
      const sessionService = await flashcardSessionService;
      const result = await sessionService.startMyLearningSession();

      if (!result) {
        setStudy(null);
        await refreshAvailability();
        notifyFlashcardAvailabilityChanged();

        setError(
          "There are no eligible flashcards yet. Add items to your Learning List and try again.",
        );
        return;
      }

      setStudy(result);
      setCurrentIndex(0);
      setIsRevealed(false);
      setIsMeaningExpanded(false);
      setPendingReview(null);

      await refreshAvailability();
      notifyFlashcardAvailabilityChanged();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not start the flashcard session.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function savePreparedReview(preparedReview: PreparedFlashcardReview) {
    if (!study) {
      return;
    }

    setIsSaving(true);
    setError(null);
    setPendingReview(preparedReview);

    try {
      const sessionService = await flashcardSessionService;

      const result = await sessionService.saveSessionReview({
        sessionId: study.session.id,
        preparedReview,
      });

      setStudy({
        ...study,
        session: result.session,
        cards: study.cards.map((card) =>
          card.scheduler.cardId === result.flashcard.scheduler.cardId
            ? result.flashcard
            : card,
        ),
      });

      setPendingReview(null);
      setIsRevealed(false);
      setIsMeaningExpanded(false);
      setCurrentIndex((index) => index + 1);

      await refreshAvailability();
      notifyFlashcardAvailabilityChanged();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save your review. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRating(rating: FlashcardRating) {
    if (!study || !currentCard || isSaving || !isRevealed) {
      return;
    }

    if (pendingReview) {
      await savePreparedReview(pendingReview);
      return;
    }

    try {
      const service = await flashcardService;

      const preparedReview = service.prepareReview({
        flashcard: currentCard,
        rating,
        sessionId: study.session.id,
      });

      await savePreparedReview(preparedReview);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not prepare your review.",
      );
    }
  }

  function handleBackToOverview() {
    setStudy(null);
    setCurrentIndex(0);
    setIsRevealed(false);
    setIsMeaningExpanded(false);
    setPendingReview(null);
    setError(null);

    void refreshAvailability();
  }

  function renderFace(
    face: NonNullable<typeof presentation>["front"],
    showFullMeaning = false,
  ) {
    const displayedPrimary =
      showFullMeaning || !face.preview ? face.primary : face.preview;

    const canExpandMeaning = face.preview !== null;

    return (
      <>
        <div className={styles.cardPrimary}>{displayedPrimary}</div>

        {canExpandMeaning && (
          <button
            type="button"
            className={styles.meaningToggle}
            onClick={() => setIsMeaningExpanded((expanded) => !expanded)}
            aria-expanded={showFullMeaning}
          >
            {showFullMeaning ? "Show less" : "Show full meaning"}
            <ChevronDown
              size={15}
              className={
                showFullMeaning ? styles.meaningToggleExpanded : undefined
              }
            />
          </button>
        )}

        {face.secondary && (
          <div className={styles.cardSecondary}>{face.secondary}</div>
        )}

        {face.details.length > 0 && (
          <div className={styles.cardDetails}>
            {face.details.map((detail) => (
              <div
                className={styles.cardDetail}
                key={`${detail.label}:${detail.value}`}
              >
                <span>{detail.label}</span>
                <strong>{detail.value}</strong>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  function renderNextReviewSchedule() {
    return (
      <div className={styles.completionSchedule}>
        <div className={styles.scheduleHeader}>
          <Clock3 size={19} />
          <strong>Next review</strong>
        </div>

        {remainingTime === null ? (
          <p>
            No scheduled reviews yet. Your next review will appear here after
            you rate a flashcard.
          </p>
        ) : remainingTime <= 0 ? (
          <>
            <strong className={styles.scheduleCountdown}>
              Ready to review now
            </strong>
            <p>Your next scheduled flashcard is ready.</p>
          </>
        ) : (
          <>
            <strong className={styles.scheduleCountdown}>
              {formatCountdown(remainingTime)}
            </strong>
            <p>
              {new Date(nextReviewTimestamp!).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>HANZI LEARNING STUDIO</span>
          <h1>Flashcards</h1>
          <p>Build lasting memory through spaced repetition.</p>
        </div>

        <div className={styles.headerIcon}>
          <Sparkles size={24} />
        </div>
      </header>

      {error && (
        <div className={styles.errorMessage} role="alert">
          <span>{error}</span>

          {pendingReview && (
            <button
              type="button"
              className={styles.retryButton}
              onClick={() => void savePreparedReview(pendingReview)}
              disabled={isSaving}
            >
              <RotateCcw size={15} />
              Retry saving
            </button>
          )}
        </div>
      )}

      {!study && (
        <section className={styles.overview}>
          <div className={styles.overviewIcon}>
            <Sparkles size={28} />
          </div>

          <span className={styles.sectionEyebrow}>MY LEARNING</span>

          <h2>Remember more. Forget less.</h2>

          <p>
            Review characters and vocabulary from your Learning List. Your
            progress is scheduled automatically using spaced repetition.
          </p>

          <div className={styles.overviewFeatures}>
            <div className={styles.overviewFeature}>
              <Check size={17} />
              <span>Due reviews come first</span>
            </div>

            <div className={styles.overviewFeature}>
              <Check size={17} />
              <span>Two independent learning directions</span>
            </div>

            <div className={styles.overviewFeature}>
              <Check size={17} />
              <span>Your session progress is saved</span>
            </div>
          </div>

          {renderNextReviewSchedule()}

          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => void handleStartSession()}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className={styles.spinner} />
                Loading session...
              </>
            ) : (
              <>
                Start or resume learning
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </section>
      )}

      {study && currentCard && !isCompleted && (
        <section className={styles.study}>
          <div className={styles.studyHeader}>
            <button
              type="button"
              className={styles.backButton}
              onClick={handleBackToOverview}
              disabled={isSaving}
            >
              <ArrowLeft size={17} />
              Overview
            </button>

            <span className={styles.sessionLabel}>MY LEARNING</span>
          </div>

          <div className={styles.progressSection}>
            <div className={styles.progressInfo}>
              <span>Session progress</span>
              <strong>
                {completedCount} / {study.session.totalItems}
              </strong>
            </div>

            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={study.session.totalItems}
              aria-label="Flashcard session progress"
            >
              <div
                className={styles.progressValue}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className={styles.cardMeta}>
            <span>{getItemLabel(currentCard)}</span>
            <span>{getDirectionLabel(currentCard)}</span>
          </div>

          {presentation ? (
            <article
              className={styles.flashcard}
              aria-label={
                isRevealed ? "Flashcard answer" : "Flashcard question"
              }
            >
              <div className={styles.cardFace}>
                <span className={styles.cardFaceLabel}>
                  {isRevealed ? "ANSWER" : "QUESTION"}
                </span>

                {renderFace(
                  isRevealed ? presentation.back : presentation.front,
                  isMeaningExpanded,
                )}
              </div>
            </article>
          ) : (
            <div className={styles.errorMessage} role="alert">
              Could not resolve the content of this flashcard.
            </div>
          )}

          {!isRevealed && presentation && (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => {
                setIsMeaningExpanded(false);
                setIsRevealed(true);
              }}
              disabled={isSaving}
            >
              Reveal answer
              <ArrowRight size={17} />
            </button>
          )}

          {isRevealed && presentation && (
            <div className={styles.ratingSection}>
              <h3>How well did you remember?</h3>

              <div className={styles.ratingGrid}>
                {RATINGS.map((rating) => (
                  <button
                    type="button"
                    className={styles.ratingButton}
                    key={rating.value}
                    onClick={() => void handleRating(rating.value)}
                    disabled={isSaving}
                  >
                    <strong>{rating.label}</strong>
                    <span>{rating.description}</span>
                  </button>
                ))}
              </div>

              {isSaving && (
                <div className={styles.savingStatus} aria-live="polite">
                  <span className={styles.spinner} />
                  Saving your review...
                </div>
              )}
            </div>
          )}

          {currentIndex > 0 && (
            <div className={styles.sessionFooter}>
              <span>{study.cards.length - currentIndex} cards remaining</span>
            </div>
          )}
        </section>
      )}

      {study && isCompleted && (
        <section className={styles.completion}>
          <div className={styles.completionIcon}>
            <Check size={30} />
          </div>

          <span className={styles.sectionEyebrow}>SESSION COMPLETED</span>

          <h2>Well done!</h2>

          <p>
            You have reviewed all {study.session.totalItems} flashcards in this
            session.
          </p>

          {renderNextReviewSchedule()}

          <div className={styles.scheduleHint}>
            <Sparkles size={16} />
            <span>
              New cards may become available after your daily limit resets at
              midnight.
            </span>
          </div>

          <button
            type="button"
            className={styles.primaryButton}
            onClick={handleBackToOverview}
          >
            Back to overview
            <ArrowRight size={17} />
          </button>
        </section>
      )}

      {study && !currentCard && !isCompleted && (
        <section className={styles.completion}>
          <h2>No pending cards</h2>
          <p>Your session has no remaining cards to review.</p>

          {renderNextReviewSchedule()}

          <button
            type="button"
            className={styles.primaryButton}
            onClick={handleBackToOverview}
          >
            Back to overview
          </button>
        </section>
      )}
    </main>
  );
}
