import { resolveLearningItemDisplay } from "../../../library/application/resolvers/resolveLearningItemDisplay";

import type { LearningItemReference } from "../../../learning/domain/types/learningItem";

export interface StatisticsItemDisplay {
  readonly kind: LearningItemReference["kind"];
  readonly simplified: string;
  readonly traditional: string | null;
  readonly pinyin: string;
  readonly meaning: string;
  readonly hskLevels: readonly number[];
  readonly isResolved: boolean;
}

function createUnknownDisplay(
  item: LearningItemReference,
): StatisticsItemDisplay {
  return {
    kind: item.kind,
    simplified:
      item.kind === "character" ? "Unknown character" : "Unknown vocabulary",
    traditional: null,
    pinyin: "",
    meaning: "No matching entry found in the library.",
    hskLevels: [],
    isResolved: false,
  };
}

export function resolveStatisticsItemDisplay(
  item: LearningItemReference,
): StatisticsItemDisplay {
  const resolved = resolveLearningItemDisplay(item);

  if (!resolved) {
    return createUnknownDisplay(item);
  }

  if (resolved.kind === "character") {
    return {
      kind: "character",
      simplified: resolved.data.simplified,
      traditional: resolved.data.traditional ?? null,
      pinyin: resolved.data.pinyin,
      meaning: resolved.data.meaning,
      hskLevels: [resolved.data.hskLevel],
      isResolved: true,
    };
  }

  return {
    kind: "vocabulary",
    simplified: resolved.data.simplified,
    traditional: resolved.data.traditionalVariants[0] ?? null,
    pinyin: resolved.data.readings.map((reading) => reading.pinyin).join(" / "),
    meaning: resolved.data.meanings.join("; "),
    hskLevels: resolved.data.hskLevels,
    isResolved: true,
  };
}
