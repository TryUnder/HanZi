
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { FlashcardDirection } from "../../domain/types/flashcardDirection";

import { resolveLearningItemDisplay } from "../../../library/application/resolvers/resolveLearningItemDisplay";

const MEANING_PREVIEW_MAX_LENGTH = 120;
const MEANING_PREVIEW_MAX_ENTRIES = 3;

export interface FlashcardFaceDetail {
  readonly label: string;
  readonly value: string;
}

export interface FlashcardFace {
  readonly primary: string;
  readonly preview: string | null;
  readonly secondary: string | null;
  readonly details: readonly FlashcardFaceDetail[];
}

export interface FlashcardPresentation {
  readonly direction: FlashcardDirection;
  readonly front: FlashcardFace;
  readonly back: FlashcardFace;
}

function createMeaningPreview(meanings: readonly string[]): string | null {
  const fullText = meanings.join("; ");

  if (fullText.length <= MEANING_PREVIEW_MAX_LENGTH) {
    return null;
  }

  const previewEntries = meanings.slice(0, MEANING_PREVIEW_MAX_ENTRIES);
  const previewText = previewEntries.join("; ");

  const hasMoreEntries = meanings.length > MEANING_PREVIEW_MAX_ENTRIES;

  if (previewText.length <= MEANING_PREVIEW_MAX_LENGTH - 1) {
    return `${previewText}${hasMoreEntries || previewText.length < fullText.length ? "…" : ""}`;
  }

  const truncatedText = previewText.slice(
    0,
    MEANING_PREVIEW_MAX_LENGTH - 1,
  );

  const lastWordBoundary = truncatedText.lastIndexOf(" ");
  const safeText =
    lastWordBoundary > MEANING_PREVIEW_MAX_LENGTH * 0.6
      ? truncatedText.slice(0, lastWordBoundary)
      : truncatedText;

  return `${safeText.trimEnd()}…`;
}

function createChineseFace(
  simplified: string,
  traditional: readonly string[],
  details: readonly FlashcardFaceDetail[],
): FlashcardFace {
  return {
    primary: simplified,
    preview: null,
    secondary: traditional.length > 0 ? traditional.join(" / ") : null,
    details,
  };
}

function createMeaningFace(
  meanings: readonly string[],
  details: readonly FlashcardFaceDetail[] = [],
): FlashcardFace {
  const primary = meanings.join("; ");

  return {
    primary,
    preview: createMeaningPreview(meanings),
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
