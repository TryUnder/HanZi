
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { Flashcard } from "../../domain/types/flashcard";

export interface FlashcardRepository {
  getAll(): Promise<readonly Flashcard[]>;

  getByItem(
    item: LearningItemReference,
  ): Promise<readonly Flashcard[]>;

  /**
   * Inserts a flashcard or updates its existing scheduling state.
   * The item and direction uniquely identify a user's flashcard.
   */
  save(flashcard: Flashcard): Promise<void>;
}
