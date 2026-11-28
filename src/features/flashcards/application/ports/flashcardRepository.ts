import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { FlashcardLearningAttempt } from "../../../learning/domain/types/learningRecord";
import type { Flashcard } from "../../domain/types/flashcard";

export interface FlashcardRepository {
  getAll(): Promise<readonly Flashcard[]>;

  getByItem(item: LearningItemReference): Promise<readonly Flashcard[]>;

  /**
   * Creates a flashcard if it does not exist yet.
   * Returns the canonical existing card when another request
   * has already created the same item and direction.
   */
  createIfAbsent(flashcard: Flashcard): Promise<Flashcard>;

  /**
   * Atomically updates the FSRS state, appends its learning record
   * and advances the associated learning session.
   *
   * expectedUpdatedAt protects against saving a review calculated
   * from a stale flashcard state.
   */
  saveReview(
    flashcard: Flashcard,
    record: FlashcardLearningAttempt,
    sessionId: string,
    expectedUpdatedAt: string,
  ): Promise<void>;
}
