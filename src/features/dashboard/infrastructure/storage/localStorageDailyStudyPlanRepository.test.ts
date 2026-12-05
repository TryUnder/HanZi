import { describe, expect, it } from "vitest";

import { DAILY_STUDY_PLAN_STORAGE_KEY } from "../../domain/rules/dailyStudyPlanValidation";
import type { DailyStudyPlanSnapshot } from "../../domain/types/dailyStudyPlan";
import {
  LocalStorageDailyStudyPlanRepository,
  type StorageAdapter,
} from "./localStorageDailyStudyPlanRepository";

function createMemoryStorage(initial?: Record<string, string>): StorageAdapter {
  const store = new Map<string, string>(
    initial ? Object.entries(initial) : [],
  );

  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe("LocalStorageDailyStudyPlanRepository", () => {
  it("loads and persists valid snapshots", () => {
    const storage = createMemoryStorage();
    const repository = new LocalStorageDailyStudyPlanRepository(storage);

    const snapshot: DailyStudyPlanSnapshot = {
      version: 1,
      dateKey: "2026-12-05",
      generatedAt: "2026-12-05T09:00:00.000Z",
      tasks: [
        {
          id: "due-flashcards",
          priority: 1,
          kind: "due-flashcards",
          title: "Review 1 due flashcard",
          description: "Due now",
          estimatedMinutes: 2,
          route: "/flashcards",
          flashcardIds: ["card-1"],
          items: [{ kind: "vocabulary", id: "vocab-1" }],
        },
      ],
    };

    repository.save(snapshot);

    expect(repository.load()).toEqual(snapshot);
  });

  it("safely rejects malformed JSON and clears corrupted data", () => {
    const storage = createMemoryStorage({
      [DAILY_STUDY_PLAN_STORAGE_KEY]: "{not-valid-json",
    });
    const repository = new LocalStorageDailyStudyPlanRepository(storage);

    expect(repository.load()).toBeNull();
    expect(storage.getItem(DAILY_STUDY_PLAN_STORAGE_KEY)).toBeNull();
  });

  it("safely rejects outdated versions and invalid task payloads", () => {
    const outdatedStorage = createMemoryStorage({
      [DAILY_STUDY_PLAN_STORAGE_KEY]: JSON.stringify({
        version: 99,
        dateKey: "2026-12-05",
        generatedAt: "2026-12-05T09:00:00.000Z",
        tasks: [],
      }),
    });

    const outdatedRepo = new LocalStorageDailyStudyPlanRepository(
      outdatedStorage,
    );
    expect(outdatedRepo.load()).toBeNull();

    const invalidTaskStorage = createMemoryStorage({
      [DAILY_STUDY_PLAN_STORAGE_KEY]: JSON.stringify({
        version: 1,
        dateKey: "2026-12-05",
        generatedAt: "2026-12-05T09:00:00.000Z",
        tasks: [
          {
            id: "bad-task",
            priority: 1,
            kind: "due-flashcards",
            title: "Bad",
            description: "Missing flashcardIds",
            estimatedMinutes: -5,
            route: "flashcards",
            flashcardIds: [],
            items: [],
          },
        ],
      }),
    });

    const invalidRepo = new LocalStorageDailyStudyPlanRepository(
      invalidTaskStorage,
    );
    expect(invalidRepo.load()).toBeNull();
  });
});
