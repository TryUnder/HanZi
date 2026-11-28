import { characters } from "../../data/characters";
import {
  getVocabularyById,
  getVocabularyLearningData,
} from "../../data/vocabularyLearningRepository";
import { createVocabularyDisplay } from "../../domain/vocabulary/vocabularyDisplay";

import type { ChineseCharacter } from "../../types/character";
import type { VocabularyDisplay } from "../../domain/vocabulary/vocabularyDisplay";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";

export type LearningItemDisplay =
  | {
      readonly kind: "character";
      readonly data: ChineseCharacter;
    }
  | {
      readonly kind: "vocabulary";
      readonly data: VocabularyDisplay;
    };

const charactersById = new Map(
  characters.map((character) => [character.id, character]),
);

/**
 * Resolves a learning item reference into its complete library data.
 *
 * Returns null when the referenced item does not exist.
 * Source data remains unchanged and vocabulary readings are preserved.
 */
export function resolveLearningItemDisplay(
  item: LearningItemReference,
): LearningItemDisplay | null {
  if (item.kind === "character") {
    const character = charactersById.get(item.id);

    return character
      ? {
          kind: "character",
          data: character,
        }
      : null;
  }

  const entry = getVocabularyById(item.id);

  if (!entry) {
    return null;
  }

  return {
    kind: "vocabulary",
    data: createVocabularyDisplay(entry, getVocabularyLearningData(item.id)),
  };
}
