import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { LearningRecord } from "../../../learning/domain/types/learningRecord";
import type { LearningSession } from "../../../learning/domain/types/learningSession";
import type { UserSettings } from "../../../settings/domain/types/userSettings";

import type { Flashcard } from "../../domain/types/flashcard";
import type { FlashcardDirection } from "../../domain/types/flashcardDirection";
import type { PreparedFlashcardReview } from "./FlashcardService";

import { FlashcardSessionService } from "./FlashcardSessionService";

const NOW = new Date(2026, 10, 28, 12, 0, 0);
const NOW_ISO = NOW.toISOString();

function createItem(
  kind: LearningItemReference["kind"],
  id: string,
): LearningItemReference {
  return { kind, id } as LearningItemReference;
}

function createStatusRecord(
  item: LearningItemReference,
  status: "learning" | "known" | "needs-practice" | "not-learning" = "learning",
  occurredAt = NOW_ISO,
): LearningRecord {
  return {
    id: `status-${item.kind}-${item.id}-${status}`,
    item,
    occurredAt,
    recordType: "status-changed",
    status,
  };
}

function createFlashcard(
  item: LearningItemReference,
  direction: FlashcardDirection,
  options: {
    readonly id: string;
    readonly createdAt?: string;
    readonly dueAt?: string;
    readonly reps?: number;
  },
): Flashcard {
  const reps = options.reps ?? 0;

  return {
    item,
    direction,
    createdAt: options.createdAt ?? NOW_ISO,
    updatedAt: NOW_ISO,
    scheduler: {
      cardId: options.id,
      stability: reps > 0 ? 2 : 0,
      stabilityFast: reps > 0 ? 2 : 0,
      difficulty: 5,
      state: reps > 0 ? 2 : 0,
      scheduleStatus: reps > 0 ? "review" : "new",
      dueAt: options.dueAt ?? NOW_ISO,
      lastReviewAt: reps > 0 ? NOW_ISO : null,
      reps,
      lapses: 0,
      scheduledDays: 0,
      learningStep: 0,
    },
  };
}

function createPreparedReview(
  card: Flashcard,
  sessionId = "session-1",
  recordId = `review-${card.scheduler.cardId}`,
): PreparedFlashcardReview {
  return {
    flashcard: {
      ...card,
      updatedAt: NOW_ISO,
    },
    record: {
      id: recordId,
      item: card.item,
      occurredAt: NOW_ISO,
      recordType: "attempt",
      activity: "flashcard",
      details: {
        rating: "good",
        direction: card.direction,
        mode: "my-learning",
        sessionId,
      },
    },
    sessionId,
    expectedUpdatedAt: card.updatedAt,
  };
}

function createUserSettings(dailyLimit = 2): UserSettings {
  return {
    userId: "user-1",
    settings: {
      flashcardsDailyNewLimit: dailyLimit,
    },
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  };
}

describe("FlashcardSessionService", () => {
  let records: readonly LearningRecord[];
  let cards: Flashcard[];
  let settings: UserSettings;
  let session: LearningSession | null;
  let sessions: LearningSession[];

  let createCard: ReturnType<typeof vi.fn>;
  let saveReview: ReturnType<typeof vi.fn>;
  let abandonSession: ReturnType<typeof vi.fn>;

  let service: FlashcardSessionService;

  function setSession(nextSession: LearningSession): void {
    session = nextSession;

    const existingIndex = sessions.findIndex(
      (entry) => entry.id === nextSession.id,
    );

    if (existingIndex >= 0) {
      sessions.splice(existingIndex, 1, nextSession);
    } else {
      sessions.push(nextSession);
    }
  }

  function createService(): FlashcardSessionService {
    const flashcardOperations = {
      getAll: vi.fn(async () => cards),
      createCard,
      saveReview,
    };

    const learningRecordOperations = {
      getAllRecords: vi.fn(async () => records),
    };

    const learningSessionOperations = {
      getAllSessions: vi.fn(async () => sessions),

      getSession: vi.fn(async (sessionId: string) => {
        return session?.id === sessionId ? session : null;
      }),

      startSession: vi.fn(
        async (input: {
          readonly exerciseType: "flashcards";
          readonly totalItems: number;
          readonly startedAt?: string;
          readonly exerciseData?: Readonly<Record<string, unknown>>;
        }) => {
          const newSession: LearningSession = {
            id: "session-1",
            exerciseType: input.exerciseType,
            status: "in-progress",
            startedAt: input.startedAt ?? NOW_ISO,
            completedAt: null,
            totalItems: input.totalItems,
            completedItems: 0,
            ...(input.exerciseData === undefined
              ? {}
              : { exerciseData: input.exerciseData }),
          };

          setSession(newSession);

          return newSession;
        },
      ),

      abandonSession,
    };

    const userSettingsOperations = {
      getSettings: vi.fn(async () => settings),
    };

    return new FlashcardSessionService(
      flashcardOperations as never,
      learningRecordOperations as never,
      learningSessionOperations as never,
      userSettingsOperations as never,
      {
        getCurrentDate: () => new Date(NOW),
      },
    );
  }

  beforeEach(() => {
    records = [];
    cards = [];
    settings = createUserSettings();
    session = null;
    sessions = [];

    createCard = vi.fn(
      async (item: LearningItemReference, direction: FlashcardDirection) => {
        const card = createFlashcard(item, direction, {
          id: `new-card-${cards.length + 1}`,
        });

        cards.push(card);

        return card;
      },
    );

    saveReview = vi.fn(async (preparedReview: PreparedFlashcardReview) => {
      const existingRecord = savedRecords.get(preparedReview.record.id);

      if (existingRecord) {
        if (
          JSON.stringify(existingRecord) !==
          JSON.stringify(preparedReview.record)
        ) {
          throw new Error("Conflicting review record.");
        }

        // Simulates an idempotent RPC retry.
        return;
      }

      if (!session) {
        throw new Error("Session not found.");
      }

      savedRecords.set(preparedReview.record.id, preparedReview.record);

      const exerciseData = session.exerciseData ?? {};
      const flashcardData = exerciseData.flashcards as {
        readonly mode: string;
        readonly cards: readonly {
          readonly flashcardId: string;
          readonly status: "pending" | "completed";
        }[];
      };

      const updatedQueue = flashcardData.cards.map((entry) =>
        entry.flashcardId === preparedReview.flashcard.scheduler.cardId
          ? { ...entry, status: "completed" as const }
          : entry,
      );

      const completedItems = updatedQueue.filter(
        (entry) => entry.status === "completed",
      ).length;

      const isCompleted = completedItems === session.totalItems;

      const updatedSession: LearningSession = {
        ...session,
        completedItems,
        status: isCompleted ? "completed" : "in-progress",
        completedAt: isCompleted ? NOW_ISO : null,
        exerciseData: {
          ...exerciseData,
          flashcards: {
            ...flashcardData,
            cards: updatedQueue,
          },
        },
      };

      setSession(updatedSession);

      cards = cards.map((card) =>
        card.scheduler.cardId === preparedReview.flashcard.scheduler.cardId
          ? preparedReview.flashcard
          : card,
      );
    });

    abandonSession = vi.fn(async (sessionId: string) => {
      if (!session || session.id !== sessionId) {
        throw new Error("Session not found.");
      }

      const updatedSession: LearningSession = {
        ...session,
        status: "abandoned",
      };

      setSession(updatedSession);

      return updatedSession;
    });

    savedRecords.clear();

    service = createService();
  });

  const savedRecords = new Map<string, LearningRecord>();

  it("returns null when the Learning List is empty", async () => {
    const result = await service.startMyLearningSession();

    expect(result).toBeNull();
    expect(createCard).not.toHaveBeenCalled();
  });

  it("creates cards only for active Learning List items", async () => {
    const activeItem = createItem("character", "ni");
    const knownItem = createItem("character", "hao");

    records = [
      createStatusRecord(activeItem, "learning"),
      createStatusRecord(knownItem, "known"),
    ];

    const result = await service.startMyLearningSession();

    expect(result?.cards).toHaveLength(2);
    expect(createCard).toHaveBeenCalledTimes(2);

    expect(
      result?.cards.every(
        (card) =>
          card.item.kind === activeItem.kind && card.item.id === activeItem.id,
      ),
    ).toBe(true);
  });

  it("creates no more than the configured daily limit", async () => {
    records = [
      createStatusRecord(createItem("character", "ni")),
      createStatusRecord(createItem("character", "hao")),
      createStatusRecord(createItem("vocabulary", "vocab-1")),
    ];

    settings = createUserSettings(2);

    const result = await service.startMyLearningSession();

    expect(createCard).toHaveBeenCalledTimes(2);
    expect(result?.cards).toHaveLength(2);
  });

  it("alternates directions when creating cards for different items", async () => {
    const firstItem = createItem("character", "ni");
    const secondItem = createItem("character", "hao");

    records = [createStatusRecord(firstItem), createStatusRecord(secondItem)];

    settings = createUserSettings(2);

    await service.startMyLearningSession();

    expect(createCard).toHaveBeenNthCalledWith(
      1,
      firstItem,
      "chinese-to-meaning",
    );

    expect(createCard).toHaveBeenNthCalledWith(
      2,
      secondItem,
      "meaning-to-chinese",
    );
  });

  it("does not create new cards when the daily limit is zero", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    settings = createUserSettings(0);

    const result = await service.startMyLearningSession();

    expect(createCard).not.toHaveBeenCalled();
    expect(result).toBeNull();
  });

  it("counts cards created earlier today against the daily limit", async () => {
    const item = createItem("character", "ni");

    records = [createStatusRecord(item)];

    cards = [
      createFlashcard(item, "chinese-to-meaning", {
        id: "today-1",
      }),
      createFlashcard(item, "meaning-to-chinese", {
        id: "today-2",
      }),
    ];

    settings = createUserSettings(2);

    const result = await service.startMyLearningSession();

    expect(createCard).not.toHaveBeenCalled();
    expect(result?.cards).toHaveLength(2);
  });

  it("places due reviews before previously created new cards", async () => {
    const dueItem = createItem("character", "ni");
    const newItem = createItem("character", "hao");

    records = [createStatusRecord(dueItem), createStatusRecord(newItem)];

    cards = [
      createFlashcard(newItem, "chinese-to-meaning", {
        id: "new-card",
        createdAt: new Date(2026, 10, 27, 12).toISOString(),
      }),
      createFlashcard(dueItem, "chinese-to-meaning", {
        id: "due-card",
        reps: 1,
        dueAt: new Date(2026, 10, 27, 12).toISOString(),
      }),
    ];

    settings = createUserSettings(0);

    const result = await service.startMyLearningSession();

    expect(result?.cards.map((card) => card.scheduler.cardId)).toEqual([
      "due-card",
      "new-card",
    ]);
  });

  it("includes previously created new cards without charging today's limit", async () => {
    const item = createItem("character", "ni");

    records = [createStatusRecord(item)];

    cards = [
      createFlashcard(item, "chinese-to-meaning", {
        id: "old-new-card",
        createdAt: new Date(2026, 10, 27, 12).toISOString(),
      }),
    ];

    settings = createUserSettings(1);

    const result = await service.startMyLearningSession();

    expect(result?.cards).toHaveLength(2);
    expect(createCard).toHaveBeenCalledTimes(1);
  });

  it("creates a session with the selected cards and a persisted queue", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const result = await service.startMyLearningSession();

    expect(result?.session.exerciseType).toBe("flashcards");
    expect(result?.session.totalItems).toBe(2);
    expect(result?.session.completedItems).toBe(0);

    const exerciseData = result?.session.exerciseData;
    const flashcardData = exerciseData?.flashcards as {
      readonly mode: string;
      readonly cards: readonly {
        readonly flashcardId: string;
        readonly status: string;
      }[];
    };

    expect(flashcardData.mode).toBe("my-learning");
    expect(flashcardData.cards).toHaveLength(2);
    expect(
      flashcardData.cards.every((entry) => entry.status === "pending"),
    ).toBe(true);
  });

  it("resumes an existing session instead of creating a new one", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const firstSession = await service.startMyLearningSession();

    expect(firstSession?.cards).toHaveLength(2);

    const restartedService = createService();
    const resumedSession = await restartedService.startMyLearningSession();

    expect(resumedSession?.session.id).toBe("session-1");
    expect(resumedSession?.cards.map((card) => card.scheduler.cardId)).toEqual(
      firstSession?.cards.map((card) => card.scheduler.cardId),
    );

    expect(createCard).toHaveBeenCalledTimes(2);
    expect(resumedSession?.session.totalItems).toBe(2);
  });

  it("resumes only pending cards after a review was saved", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const firstSession = await service.startMyLearningSession();
    const firstCard = firstSession?.cards[0];

    expect(firstCard).toBeDefined();

    await service.saveSessionReview({
      sessionId: "session-1",
      preparedReview: createPreparedReview(firstCard!),
    });

    expect(session?.completedItems).toBe(1);

    const restartedService = createService();
    const resumedSession = await restartedService.startMyLearningSession();

    expect(resumedSession?.cards).toHaveLength(1);
    expect(resumedSession?.cards[0]?.scheduler.cardId).toBe(
      firstSession?.cards[1]?.scheduler.cardId,
    );

    expect(resumedSession?.session.completedItems).toBe(1);
    expect(createCard).toHaveBeenCalledTimes(2);
  });

  it("preserves the persisted queue order when resuming", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const firstSession = await service.startMyLearningSession();

    expect(firstSession?.cards).toHaveLength(2);
    expect(session).not.toBeNull();

    const exerciseData = session!.exerciseData ?? {};
    const flashcardData = exerciseData.flashcards as {
      readonly mode: string;
      readonly cards: readonly unknown[];
    };

    setSession({
      ...session!,
      exerciseData: {
        ...exerciseData,
        flashcards: {
          ...flashcardData,
          cards: [...flashcardData.cards].reverse(),
        },
      },
    });

    const restartedService = createService();
    const resumedSession = await restartedService.startMyLearningSession();

    expect(resumedSession?.cards.map((card) => card.scheduler.cardId)).toEqual(
      firstSession?.cards.map((card) => card.scheduler.cardId).reverse(),
    );
  });

  it("rejects a session with an inconsistent persisted queue", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    await service.startMyLearningSession();

    expect(session).not.toBeNull();

    setSession({
      ...session!,
      exerciseData: {
        flashcards: {
          mode: "my-learning",
          cards: [],
        },
      },
    });

    const restartedService = createService();

    await expect(restartedService.startMyLearningSession()).rejects.toThrow(
      "Flashcard session queue is inconsistent",
    );
  });

  it("rejects resuming a session when a queued card is missing", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const studySession = await service.startMyLearningSession();

    expect(studySession?.cards).toHaveLength(2);

    cards = cards.slice(0, 1);

    const restartedService = createService();

    await expect(restartedService.startMyLearningSession()).rejects.toThrow(
      "Flashcard session contains a missing or mismatched card",
    );
  });

  it("saves a review and returns the session updated by the repository", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const studySession = await service.startMyLearningSession();
    const card = studySession?.cards[0];

    expect(card).toBeDefined();

    const result = await service.saveSessionReview({
      sessionId: "session-1",
      preparedReview: createPreparedReview(card!),
    });

    expect(saveReview).toHaveBeenCalledTimes(1);
    expect(result.session.completedItems).toBe(1);
    expect(result.session.status).toBe("in-progress");
  });

  it("allows an identical review retry to reach the idempotent repository operation", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const studySession = await service.startMyLearningSession();
    const card = studySession?.cards[0];

    expect(card).toBeDefined();

    const preparedReview = createPreparedReview(card!);

    await service.saveSessionReview({
      sessionId: "session-1",
      preparedReview,
    });

    await service.saveSessionReview({
      sessionId: "session-1",
      preparedReview,
    });

    expect(saveReview).toHaveBeenCalledTimes(2);
    expect(session?.completedItems).toBe(1);
  });

  it("completes the session after the final card is reviewed", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const studySession = await service.startMyLearningSession();

    expect(studySession?.cards).toHaveLength(2);

    for (const card of studySession?.cards ?? []) {
      await service.saveSessionReview({
        sessionId: "session-1",
        preparedReview: createPreparedReview(card),
      });
    }

    expect(session?.status).toBe("completed");
    expect(session?.completedItems).toBe(2);
    expect(session?.completedAt).toBe(NOW_ISO);
  });

  it("rejects a review prepared for another session", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const studySession = await service.startMyLearningSession();
    const card = studySession?.cards[0];

    expect(card).toBeDefined();

    await expect(
      service.saveSessionReview({
        sessionId: "session-1",
        preparedReview: createPreparedReview(card!, "another-session"),
      }),
    ).rejects.toThrow(
      "The prepared review does not belong to the requested session.",
    );

    expect(saveReview).not.toHaveBeenCalled();
  });

  it("abandons a session through the existing learning session service", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    await service.startMyLearningSession();

    const result = await service.abandonSession("session-1");

    expect(abandonSession).toHaveBeenCalledWith("session-1");
    expect(result.status).toBe("abandoned");
  });

  it("rejects a review for a card outside the active session", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    await service.startMyLearningSession();

    const otherCard = createFlashcard(
      createItem("character", "hao"),
      "chinese-to-meaning",
      { id: "outside-card" },
    );

    await expect(
      service.saveSessionReview({
        sessionId: "session-1",
        preparedReview: createPreparedReview(otherCard),
      }),
    ).rejects.toThrow(
      "The prepared review does not belong to this flashcard session.",
    );

    expect(saveReview).not.toHaveBeenCalled();
  });

  it("allows an identical review retry to be idempotent at the repository layer", async () => {
    records = [createStatusRecord(createItem("character", "ni"))];

    const studySession = await service.startMyLearningSession();
    const card = studySession?.cards[0];

    expect(card).toBeDefined();

    const preparedReview = createPreparedReview(card!);

    // First review - should succeed
    await service.saveSessionReview({
      sessionId: "session-1",
      preparedReview,
    });

    expect(saveReview).toHaveBeenCalledTimes(1);
    expect(session?.completedItems).toBe(1);

    // Simulates a network retry with the identical review payload
    await service.saveSessionReview({
      sessionId: "session-1",
      preparedReview,
    });

    // Repository handles idempotency - second call still succeeds
    expect(saveReview).toHaveBeenCalledTimes(2);
    expect(session?.completedItems).toBe(1); // Not incremented to 2
  });
});
