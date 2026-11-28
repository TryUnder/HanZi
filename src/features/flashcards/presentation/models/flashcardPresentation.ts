import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { FlashcardDirection } from "../../domain/types/flashcardDirection";

import { resolveLearningItemDisplay } from "../../../library/application/resolvers/resolveLearningItemDisplay";

export interface FlashcardFaceDetail {
  readonly label: string;
  readonly value: string;
}

export interface FlashcardFace {
  readonly primary: string;
  readonly secondary: string | null;
  readonly details: readonly FlashcardFaceDetail[];
}

export interface FlashcardPresentation {
  readonly direction: FlashcardDirection;
  readonly front: FlashcardFace;
  readonly back: FlashcardFace;
}

function createChineseFace(
  simplified: string,
  traditional: readonly string[],
  details: readonly FlashcardFaceDetail[],
): FlashcardFace {
  return {
    primary: simplified,
    secondary: traditional.length > 0 ? traditional.join(" / ") : null,
    details,
  };
}

function createMeaningFace(
  meanings: readonly string[],
  details: readonly FlashcardFaceDetail[] = [],
): FlashcardFace {
  return {
    primary: meanings.join("; "),
    secondary: null,
    details,
  };
}

function resolveCharacterPresentation(
  data: Extract<
    ReturnType<typeof resolveLearningItemDisplay>,
    { readonly kind: "character" }
  >["data"],
  direction: FlashcardDirection,
): FlashcardPresentation {
  const chinese = createChineseFace(
    data.simplified,
    data.traditional ? [data.traditional] : [],
    [{ label: "Pinyin", value: data.pinyin }],
  );

  const meaning = createMeaningFace([data.meaning]);

  return direction === "chinese-to-meaning"
    ? {
        direction,
        front: createChineseFace(
          data.simplified,
          data.traditional ? [data.traditional] : [],
          [],
        ),
        back: createMeaningFace([data.meaning], chinese.details),
      }
    : {
        direction,
        front: meaning,
        back: chinese,
      };
}

function resolveVocabularyPresentation(
  data: Extract<
    ReturnType<typeof resolveLearningItemDisplay>,
    { readonly kind: "vocabulary" }
  >["data"],
  direction: FlashcardDirection,
): FlashcardPresentation {
  const chinese = createChineseFace(
    data.simplified,
    data.traditionalVariants,
    data.readings.map((reading) => ({
      label: reading.pinyin,
      value: reading.definitions.join("; "),
    })),
  );

  const meaning = createMeaningFace(data.meanings);

  return direction === "chinese-to-meaning"
    ? {
        direction,
        front: createChineseFace(data.simplified, data.traditionalVariants, []),
        back: createMeaningFace(data.meanings, chinese.details),
      }
    : {
        direction,
        front: meaning,
        back: chinese,
      };
}

export function resolveFlashcardPresentation(
  item: LearningItemReference,
  direction: FlashcardDirection,
): FlashcardPresentation | null {
  const resolved = resolveLearningItemDisplay(item);

  if (!resolved) {
    return null;
  }

  return resolved.kind === "character"
    ? resolveCharacterPresentation(resolved.data, direction)
    : resolveVocabularyPresentation(resolved.data, direction);
}
