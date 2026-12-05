import type { DailyStudyPlanRepository } from "../../application/ports/dailyStudyPlanRepository";
import {
  DAILY_STUDY_PLAN_STORAGE_KEY,
  isValidStudyPlanSnapshot,
} from "../../domain/rules/dailyStudyPlanValidation";
import type { DailyStudyPlanSnapshot } from "../../domain/types/dailyStudyPlan";

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export class LocalStorageDailyStudyPlanRepository
  implements DailyStudyPlanRepository
{
  private readonly storage: StorageAdapter | null;
  private readonly storageKey: string;

  constructor(
    storage: StorageAdapter | null = getDefaultStorage(),
    storageKey: string = DAILY_STUDY_PLAN_STORAGE_KEY,
  ) {
    this.storage = storage;
    this.storageKey = storageKey;
  }

  load(): DailyStudyPlanSnapshot | null {
    if (!this.storage) {
      return null;
    }

    try {
      const rawValue = this.storage.getItem(this.storageKey);

      if (!rawValue) {
        return null;
      }

      const parsed: unknown = JSON.parse(rawValue);

      if (!isValidStudyPlanSnapshot(parsed)) {
        this.clear();
        return null;
      }

      return parsed;
    } catch {
      this.clear();
      return null;
    }
  }

  save(snapshot: DailyStudyPlanSnapshot): void {
    if (!this.storage || !isValidStudyPlanSnapshot(snapshot)) {
      return;
    }

    try {
      this.storage.setItem(this.storageKey, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota or privacy-mode errors; the plan remains usable in memory.
    }
  }

  clear(): void {
    if (!this.storage) {
      return;
    }

    try {
      this.storage.removeItem(this.storageKey);
    } catch {
      // Ignore storage removal errors.
    }
  }
}
