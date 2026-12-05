import { useCallback, useEffect, useRef, useState } from "react";

import { dailyStudyPlanService } from "../../../app/services/dailyStudyPlanService";
import type { DailyStudyPlan } from "../domain/types/dailyStudyPlan";

export interface UseDailyStudyPlanResult {
  readonly plan: DailyStudyPlan | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refreshPlan: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to load today's study plan.";
}

export function useDailyStudyPlan(): UseDailyStudyPlanResult {
  const [plan, setPlan] = useState<DailyStudyPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const operationIdRef = useRef(0);

  useEffect(() => {
    const operationId = ++operationIdRef.current;

    dailyStudyPlanService
      .getTodayStudyPlan()
      .then((result) => {
        if (operationIdRef.current !== operationId) {
          return;
        }

        setPlan(result);
        setError(null);
      })
      .catch((caughtError: unknown) => {
        if (operationIdRef.current !== operationId) {
          return;
        }

        setError(getErrorMessage(caughtError));
      })
      .finally(() => {
        if (operationIdRef.current === operationId) {
          setIsLoading(false);
        }
      });

    return () => {
      operationIdRef.current += 1;
    };
  }, []);

  const refreshPlan = useCallback(async (): Promise<void> => {
    const operationId = ++operationIdRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const result = await dailyStudyPlanService.getTodayStudyPlan();

      if (operationIdRef.current !== operationId) {
        return;
      }

      setPlan(result);
    } catch (caughtError: unknown) {
      if (operationIdRef.current !== operationId) {
        return;
      }

      setError(getErrorMessage(caughtError));
    } finally {
      if (operationIdRef.current === operationId) {
        setIsLoading(false);
      }
    }
  }, []);

  return { plan, isLoading, error, refreshPlan };
}
