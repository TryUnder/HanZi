import { useCallback, useEffect, useMemo, useState } from "react";

import { learningRecordService } from "../../../app/services/learningRecordService";
import { getLatestLearningStatuses } from "../../learning/domain/rules/getLatestLearningStatuses";
import type {
  LearningItemReference,
  LearningStatus,
  LearningStatusChanged,
} from "../../learning/domain/types";
import type { HskLevelFilter } from "../../../shared/domain/types/hsk";

import { characters } from "../data/characters";
import type { ChineseCharacter } from "../types/character";

import {
  getAllVocabulary,
  getVocabularyLearningData,
} from "../data/vocabularyLearningRepository";
import { createVocabularyDisplay } from "../domain/vocabulary/vocabularyDisplay";
import { matchesVocabularySearch } from "../domain/vocabulary/vocabularySearch";
import type { VocabularyDisplay } from "../domain/vocabulary/vocabularyDisplay";

type ActiveLearningStatus = "learning" | "needs-practice";

export type LearningLibraryItem =
  | {
      readonly kind: "character";
      readonly reference: Extract<LearningItemReference, { kind: "character" }>;
      readonly data: ChineseCharacter;
      readonly status: ActiveLearningStatus;
    }
  | {
      readonly kind: "vocabulary";
      readonly reference: Extract<
        LearningItemReference,
        { kind: "vocabulary" }
      >;
      readonly data: VocabularyDisplay;
      readonly status: ActiveLearningStatus;
    };

function getItemKey(reference: LearningItemReference): string {
  return `${reference.kind}:${reference.id}`;
}

function isActiveLearningStatus(
  status: LearningStatus | undefined,
): status is ActiveLearningStatus {
  return status === "learning" || status === "needs-practice";
}

function matchesCharacterSearch(
  character: ChineseCharacter,
  search: string,
): boolean {
  const query = search.trim().toLocaleLowerCase();

  if (!query) {
    return true;
  }

  return (
    character.simplified.includes(query) ||
    character.traditional?.includes(query) === true ||
    character.pinyin.toLocaleLowerCase().includes(query) ||
    character.meaning.toLocaleLowerCase().includes(query)
  );
}

export function useLibrary(defaultLevel: HskLevelFilter = "all") {
  const [search, setSearch] = useState("");
  const [selectedLevel, setSelectedLevel] =
    useState<HskLevelFilter>(defaultLevel);

  const [latestStatuses, setLatestStatuses] = useState<
    ReadonlyMap<string, LearningStatusChanged>
  >(() => new Map());

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshStatuses = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const records = await learningRecordService.getAllRecords();
      setLatestStatuses(getLatestLearningStatuses(records));
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not load learning statuses.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    learningRecordService
      .getAllRecords()
      .then((records) => {
        if (!isActive) return;

        setLatestStatuses(getLatestLearningStatuses(records));
        setError(null);
      })
      .catch((caughtError: unknown) => {
        if (!isActive) return;

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Could not load learning statuses.",
        );
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const learningItems = useMemo<LearningLibraryItem[]>(() => {
    const items: LearningLibraryItem[] = [];

    for (const character of characters) {
      const reference = {
        kind: "character" as const,
        id: character.id,
      };

      const status = latestStatuses.get(getItemKey(reference))?.status;

      if (isActiveLearningStatus(status)) {
        items.push({
          kind: "character",
          reference,
          data: character,
          status,
        });
      }
    }

    for (const entry of getAllVocabulary()) {
      const reference = {
        kind: "vocabulary" as const,
        id: entry.id,
      };

      const status = latestStatuses.get(getItemKey(reference))?.status;

      if (!isActiveLearningStatus(status)) {
        continue;
      }

      items.push({
        kind: "vocabulary",
        reference,
        data: createVocabularyDisplay(
          entry,
          getVocabularyLearningData(entry.id),
        ),
        status,
      });
    }

    return items;
  }, [latestStatuses]);

  const filteredItems = useMemo(() => {
    return learningItems.filter((item) => {
      const matchesSearch =
        item.kind === "character"
          ? matchesCharacterSearch(item.data, search)
          : matchesVocabularySearch(item.data, search);

      const matchesLevel =
        selectedLevel === "all" ||
        (item.kind === "character"
          ? item.data.hskLevel === selectedLevel
          : item.data.hskLevels.includes(selectedLevel));

      return matchesSearch && matchesLevel;
    });
  }, [learningItems, search, selectedLevel]);

  const toggleLearningItem = useCallback(
    async (reference: LearningItemReference) => {
      const key = getItemKey(reference);
      const currentStatus = latestStatuses.get(key)?.status;

      const nextStatus: LearningStatus = isActiveLearningStatus(currentStatus)
        ? "not-learning"
        : "learning";

      setError(null);

      try {
        const record = await learningRecordService.changeStatus(
          reference,
          nextStatus,
        );

        setLatestStatuses((current) => {
          const next = new Map(current);
          next.set(key, record);
          return next;
        });
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Could not update the learning status.",
        );
      }
    },
    [latestStatuses],
  );

  return {
    search,
    setSearch,
    selectedLevel,
    setSelectedLevel,
    learningItems: filteredItems,
    learningItemCount: learningItems.length,
    toggleLearningItem,
    isLoading,
    error,
    refreshStatuses,
  };
}
