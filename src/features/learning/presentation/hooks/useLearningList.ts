import { useCallback, useEffect, useState } from "react";

import { learningRecordService } from "../../../../app/services/learningRecordService";
import { getLatestLearningStatuses } from "../../domain/rules/getLatestLearningStatuses";
import type {
  LearningItemReference,
  LearningStatus,
  LearningStatusChanged,
} from "../../domain/types";

function getItemKey(reference: LearningItemReference): string {
  return `${reference.kind}:${reference.id}`;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to update your learning list.";
}

export interface UseLearningListResult {
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly getStatus: (
    reference: LearningItemReference,
  ) => LearningStatus | undefined;
  readonly isInLearningList: (reference: LearningItemReference) => boolean;
  readonly isUpdating: (reference: LearningItemReference) => boolean;
  readonly toggleLearningItem: (
    reference: LearningItemReference,
  ) => Promise<void>;
  readonly refreshStatuses: () => Promise<void>;
}

export function useLearningList(): UseLearningListResult {
  const [latestStatuses, setLatestStatuses] = useState<
    ReadonlyMap<string, LearningStatusChanged>
  >(() => new Map());

  const [updatingKeys, setUpdatingKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    learningRecordService
      .getAllRecords()
      .then((records) => {
        if (isActive) {
          setLatestStatuses(getLatestLearningStatuses(records));
        }
      })
      .catch((loadError: unknown) => {
        if (isActive) {
          setError(getErrorMessage(loadError));
        }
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

  const refreshStatuses = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const records = await learningRecordService.getAllRecords();
      setLatestStatuses(getLatestLearningStatuses(records));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getStatus = useCallback(
    (reference: LearningItemReference) =>
      latestStatuses.get(getItemKey(reference))?.status,
    [latestStatuses],
  );

  const isInLearningList = useCallback(
    (reference: LearningItemReference) => {
      const status = getStatus(reference);
      return status === "learning" || status === "needs-practice";
    },
    [getStatus],
  );

  const isUpdating = useCallback(
    (reference: LearningItemReference) =>
      updatingKeys.has(getItemKey(reference)),
    [updatingKeys],
  );

  const toggleLearningItem = useCallback(
    async (reference: LearningItemReference) => {
      const key = getItemKey(reference);

      if (updatingKeys.has(key)) {
        return;
      }

      const currentStatus = latestStatuses.get(key)?.status;
      const isActive =
        currentStatus === "learning" || currentStatus === "needs-practice";

      const nextStatus: LearningStatus = isActive ? "not-learning" : "learning";

      setUpdatingKeys((current) => new Set(current).add(key));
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
      } catch (updateError) {
        setError(getErrorMessage(updateError));
      } finally {
        setUpdatingKeys((current) => {
          const next = new Set(current);
          next.delete(key);
          return next;
        });
      }
    },
    [latestStatuses, updatingKeys],
  );

  return {
    isLoading,
    error,
    getStatus,
    isInLearningList,
    isUpdating,
    toggleLearningItem,
    refreshStatuses,
  };
}
