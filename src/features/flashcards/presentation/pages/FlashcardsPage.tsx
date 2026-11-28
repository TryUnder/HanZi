
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import { flashcardService } from "../../../../app/services/flashcardService";
import { flashcardSessionService } from "../../../../app/services/flashcardSessionService";

import type { Flashcard } from "../../domain/types/flashcard";
import type { FlashcardRating } from "../../domain/types/flashcardReview";
import type { FlashcardStudySession } from "../../application/services/FlashcardSessionService";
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

function getDirectionLabel(card: Flashcard): string {
  return card.direction === "chinese-to-meaning"
    ? "Chinese → Meaning"
    : "Meaning → Chinese";
}

function getItemLabel(card: Flashcard): string {
  return card.item.kind === "character" ? "Character" : "Vocabulary";
}

export function FlashcardsPage() {
  const [study, setStudy] = useState<FlashcardStudySession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingReview, setPendingReview] =
    useState<PreparedFlashcardReview | null>(null);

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

  async function handleStartSession() {
    setIsLoading(true);
    setError(null);

    try {
      const sessionService = await flashcardSessionService;
      const result = await sessionService.startMyLearningSession();

      if (!result) {
        setStudy(null);
        setError(
          "There are no eligible flashcards yet. Add items to your Learning List and try again.",
        );
        return;
      }

      setStudy(result);
      setCurrentIndex(0);
      setIsRevealed(false);
      setPendingReview(null);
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
      });

      setPendingReview(null);
      setIsRevealed(false);
      setCurrentIndex((index) => index + 1);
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
    setPendingReview(null);
    setError(null);
  }

  function renderFace(face: NonNullable<typeof presentation>["front"]) {
    return (
      <>
        <div className={styles.cardPrimary}>{face.primary}</div>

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
              onClick={() => setIsRevealed(true)}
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
