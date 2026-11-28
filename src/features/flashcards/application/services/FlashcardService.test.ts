import { describe, expect, it, vi } from "vitest";

import type { LearningAttempt } from "../../../learning/domain/types";
import type {
  LearningRecordService,
  NewLearningAttempt,
} from "../../../learning/application/services/LearningRecordService";
import type { FlashcardRepository } from "../ports/flashcardRepository";
import type { FlashcardScheduler } from "../../domain/ports/flashcardScheduler";
import type { Flashcard } from "../../domain/types/flashcard";
import type { FlashcardSchedulerState } from "../../domain/types/flashcard";
import type { FlashcardScheduleResult } from "../../domain/types/flashcardReview";
import { FlashcardService } from "./FlashcardService";

const now = new Date("2026-11-28T15:00:00.000Z");
const sessionId = "session-001";

const initialSchedulerState: FlashcardSchedulerState = {
  cardId: "card-001",
  stability: 0,
  stabilityFast: 0,
  difficulty: 0,
  state: 0,
  scheduleStatus: "new",
  dueAt: now.toISOString(),
  lastReviewAt: null,
  reps: 0,
  lapses: 0,
  scheduledDays: 0,
  learningStep: 0,
};

const reviewedSchedulerState: FlashcardSchedulerState = {
  ...initialSchedulerState,
  stability: 3.9,
  stabilityFast: 3.1,
  difficulty: 3.5,
  state: 1,
  scheduleStatus: "learning",
  dueAt: "2026-11-28T15:10:00.000Z",
  lastReviewAt: now.toISOString(),
  reps: 1,
  scheduledDays: 0.0069,
  learningStep: 1,
};

const validFlashcard: Flashcard = {
  item: {
    kind: "character",
    id: "ni",
  },
  direction: "chinese-to-meaning",
  scheduler: initialSchedulerState,
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
};

function createRepository(): FlashcardRepository & {
  readonly createIfAbsent: ReturnType<typeof vi.fn>;
  readonly saveReview: ReturnType<typeof vi.fn>;
} {
  return {
    getAll: vi.fn().mockResolvedValue([]),
    getByItem: vi.fn().mockResolvedValue([]),
    createIfAbsent: vi
      .fn()
      .mockImplementation(async (flashcard: Flashcard) => flashcard),
    saveReview: vi.fn().mockResolvedValue(undefined),
  };
}

function createScheduler(): FlashcardScheduler & {
  readonly createCard: ReturnType<typeof vi.fn>;
  readonly review: ReturnType<typeof vi.fn>;
} {
  const reviewResult: FlashcardScheduleResult = {
    card: reviewedSchedulerState,
    reviewLog: {
      rating: "good",
      reviewedAt: now.toISOString(),
      previousDueAt: initialSchedulerState.dueAt,
      previousState: initialSchedulerState.state,
    },
  };

  return {
    createCard: vi.fn().mockReturnValue(initialSchedulerState),
    review: vi.fn().mockReturnValue(reviewResult),
  };
}

function createLearningRecordService(): Pick<
  LearningRecordService,
  "createAttempt"
> & {
  readonly createAttempt: ReturnType<typeof vi.fn>;
} {
  return {
    createAttempt: vi.fn(
      (attempt: NewLearningAttempt) =>
        ({
          ...attempt,
          id: "record-001",
          occurredAt: now.toISOString(),
        }) as LearningAttempt,
    ),
  };
}

function createService() {
  const repository = createRepository();
  const scheduler = createScheduler();
  const learningRecordService = createLearningRecordService();

  const service = new FlashcardService(
    repository,
    scheduler,
    learningRecordService,
    { getCurrentDate: () => new Date(now) },
  );

  return {
    service,
    repository,
    scheduler,
    learningRecordService,
  };
}

describe("FlashcardService", () => {
  it("creates a new flashcard", async () => {
    const { service, repository, scheduler } = createService();

    const result = await service.createCard(
      { kind: "character", id: "ni" },
      "chinese-to-meaning",
    );

    expect(scheduler.createCard).toHaveBeenCalledWith(now);
    expect(repository.createIfAbsent).toHaveBeenCalledOnce();
    expect(result).toEqual(validFlashcard);
  });

  it("creates independent cards for both directions", async () => {
    const { service, repository } = createService();

    await service.createCard(
      { kind: "character", id: "ni" },
      "chinese-to-meaning",
    );

    await service.createCard(
      { kind: "character", id: "ni" },
      "meaning-to-chinese",
    );

    expect(repository.createIfAbsent).toHaveBeenCalledTimes(2);

    expect(repository.createIfAbsent).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        direction: "chinese-to-meaning",
      }),
    );

    expect(repository.createIfAbsent).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        direction: "meaning-to-chinese",
      }),
    );
  });

  it("rejects an invalid learning item", async () => {
    const { service, repository } = createService();

    await expect(
      service.createCard({ kind: "character", id: "" }, "chinese-to-meaning"),
    ).rejects.toThrow("invalid learning item");

    expect(repository.createIfAbsent).not.toHaveBeenCalled();
  });

  it("prepares a review without persisting it", () => {
    const { service, repository, scheduler, learningRecordService } =
      createService();

    const prepared = service.prepareReview({
      flashcard: validFlashcard,
      rating: "good",
      sessionId,
      responseTimeMs: 2400,
    });

    expect(scheduler.review).toHaveBeenCalledWith({
      card: initialSchedulerState,
      rating: "good",
      now,
    });

    expect(repository.saveReview).not.toHaveBeenCalled();

    expect(learningRecordService.createAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        activity: "flashcard",
        recordType: "attempt",
        item: validFlashcard.item,
        details: {
          rating: "good",
          direction: "chinese-to-meaning",
          mode: "my-learning",
          sessionId,
          responseTimeMs: 2400,
        },
      }),
    );

    expect(prepared.flashcard.scheduler).toEqual(reviewedSchedulerState);
    expect(prepared.flashcard.updatedAt).toBe(now.toISOString());
    expect(prepared.record.id).toBe("record-001");
    expect(prepared.sessionId).toBe(sessionId);
    expect(prepared.expectedUpdatedAt).toBe(validFlashcard.updatedAt);
  });

  it("does not mutate the original flashcard", () => {
    const { service } = createService();

    const original = structuredClone(validFlashcard);

    service.prepareReview({
      flashcard: validFlashcard,
      rating: "good",
      sessionId,
    });

    expect(validFlashcard).toEqual(original);
  });

  it("supports reviews without response time", () => {
    const { service } = createService();

    const prepared = service.prepareReview({
      flashcard: validFlashcard,
      rating: "easy",
      sessionId,
    });

    expect(prepared.record.details).toEqual({
      rating: "easy",
      direction: "chinese-to-meaning",
      mode: "my-learning",
      sessionId,
    });
  });

  it("rejects a missing session ID", () => {
    const { service, scheduler } = createService();

    expect(() =>
      service.prepareReview({
        flashcard: validFlashcard,
        rating: "good",
        sessionId: " ",
      }),
    ).toThrow("session ID is required");

    expect(scheduler.review).not.toHaveBeenCalled();
  });

  it("rejects an invalid response time", () => {
    const { service, scheduler } = createService();

    expect(() =>
      service.prepareReview({
        flashcard: validFlashcard,
        rating: "good",
        sessionId,
        responseTimeMs: -1,
      }),
    ).toThrow("non-negative integer");

    expect(scheduler.review).not.toHaveBeenCalled();
  });

  it("saves the prepared review through the repository", async () => {
    const { service, repository } = createService();

    const prepared = service.prepareReview({
      flashcard: validFlashcard,
      rating: "good",
      sessionId,
    });

    await service.saveReview(prepared);

    expect(repository.saveReview).toHaveBeenCalledOnce();
    expect(repository.saveReview).toHaveBeenCalledWith(
      prepared.flashcard,
      prepared.record,
      sessionId,
      validFlashcard.updatedAt,
    );
  });

  it("can retry saving the same prepared review", async () => {
    const { service, repository, scheduler, learningRecordService } =
      createService();

    const prepared = service.prepareReview({
      flashcard: validFlashcard,
      rating: "good",
      sessionId,
    });

    await service.saveReview(prepared);
    await service.saveReview(prepared);

    expect(repository.saveReview).toHaveBeenCalledTimes(2);
    expect(scheduler.review).toHaveBeenCalledOnce();
    expect(learningRecordService.createAttempt).toHaveBeenCalledOnce();

    const firstCall = repository.saveReview.mock.calls[0];
    const secondCall = repository.saveReview.mock.calls[1];

    expect(secondCall).toEqual(firstCall);
  });

  it("rejects a prepared review with a mismatched direction", async () => {
    const { service, repository } = createService();

    const prepared = service.prepareReview({
      flashcard: validFlashcard,
      rating: "good",
      sessionId,
    });

    const invalidPrepared = {
      ...prepared,
      record: {
        ...prepared.record,
        details: {
          ...prepared.record.details,
          direction: "meaning-to-chinese" as const,
        },
      },
    };

    await expect(service.saveReview(invalidPrepared)).rejects.toThrow(
      "prepared flashcard review is invalid",
    );

    expect(repository.saveReview).not.toHaveBeenCalled();
  });

  it("rejects a prepared review with a mismatched session ID", async () => {
    const { service, repository } = createService();

    const prepared = service.prepareReview({
      flashcard: validFlashcard,
      rating: "good",
      sessionId,
    });

    const invalidPrepared = {
      ...prepared,
      sessionId: "another-session",
    };

    await expect(service.saveReview(invalidPrepared)).rejects.toThrow(
      "prepared flashcard review is invalid",
    );

    expect(repository.saveReview).not.toHaveBeenCalled();
  });
});
