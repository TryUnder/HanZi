import type { LearningRecordContext } from "../../../learning/domain/types";
import type { FlashcardLearningAttempt } from "../../../learning/domain/types";
import type { LearningRecordService } from "../../../learning/application/services/LearningRecordService";
import type { NewLearningAttempt } from "../../../learning/application/services/LearningRecordService";
import type { FlashcardRepository } from "../ports/flashcardRepository";
import type { FlashcardScheduler } from "../../domain/ports/flashcardScheduler";
import { isFlashcard } from "../../domain/rules/flashcardValidation";
import type { Flashcard } from "../../domain/types/flashcard";
import type { FlashcardRating } from "../../domain/types/flashcardReview";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";

export interface PrepareFlashcardReviewInput {
  readonly flashcard: Flashcard;
  readonly rating: FlashcardRating;
  readonly sessionId: string;
  readonly responseTimeMs?: number;
  readonly context?: LearningRecordContext;
}

export interface PreparedFlashcardReview {
  readonly flashcard: Flashcard;
  readonly record: FlashcardLearningAttempt;
  readonly sessionId: string;
  readonly expectedUpdatedAt: string;
}

interface FlashcardServiceDependencies {
  readonly getCurrentDate?: () => Date;
}

type FlashcardAttemptFactory = Pick<LearningRecordService, "createAttempt">;

function isValidTimestamp(value: string): boolean {
  return value.trim().length > 0 && Number.isFinite(Date.parse(value));
}

export class FlashcardService {
  private readonly repository: FlashcardRepository;
  private readonly scheduler: FlashcardScheduler;
  private readonly learningRecordService: FlashcardAttemptFactory;
  private readonly getCurrentDate: () => Date;

  constructor(
    repository: FlashcardRepository,
    scheduler: FlashcardScheduler,
    learningRecordService: FlashcardAttemptFactory,
    dependencies: FlashcardServiceDependencies = {},
  ) {
    this.repository = repository;
    this.scheduler = scheduler;
    this.learningRecordService = learningRecordService;
    this.getCurrentDate = dependencies.getCurrentDate ?? (() => new Date());
  }

  getAll(): Promise<readonly Flashcard[]> {
    return this.repository.getAll();
  }

  getByItem(item: LearningItemReference): Promise<readonly Flashcard[]> {
    return this.repository.getByItem(item);
  }

  /**
   * Creates an independent FSRS card for the given item and direction.
   * The repository returns the canonical card if it already exists.
   */
  async createCard(
    item: LearningItemReference,
    direction: Flashcard["direction"],
  ): Promise<Flashcard> {
    if (
      (item.kind !== "character" && item.kind !== "vocabulary") ||
      typeof item.id !== "string" ||
      item.id.trim().length === 0
    ) {
      throw new Error(
        "Cannot create a flashcard for an invalid learning item.",
      );
    }

    const now = this.getCurrentDate();
    const timestamp = now.toISOString();

    const flashcard: Flashcard = {
      item,
      direction,
      scheduler: this.scheduler.createCard(now),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    if (!isFlashcard(flashcard)) {
      throw new Error("The scheduler created an invalid flashcard.");
    }

    return this.repository.createIfAbsent(flashcard);
  }

  /**
   * Calculates a review without persisting it.
   *
   * Keep the returned object intact when retrying a save after
   * an uncertain network result. Do not prepare the same review again.
   */
  prepareReview(input: PrepareFlashcardReviewInput): PreparedFlashcardReview {
    if (!isFlashcard(input.flashcard)) {
      throw new Error("Cannot review an invalid flashcard.");
    }

    if (
      typeof input.sessionId !== "string" ||
      input.sessionId.trim().length === 0
    ) {
      throw new Error("A valid flashcard session ID is required.");
    }

    if (!isValidTimestamp(input.flashcard.updatedAt)) {
      throw new Error("The flashcard update timestamp is invalid.");
    }

    if (
      input.responseTimeMs !== undefined &&
      (!Number.isInteger(input.responseTimeMs) || input.responseTimeMs < 0)
    ) {
      throw new Error(
        "Flashcard response time must be a non-negative integer.",
      );
    }

    const expectedUpdatedAt = input.flashcard.updatedAt;
    const now = this.getCurrentDate();
    const result = this.scheduler.review({
      card: input.flashcard.scheduler,
      rating: input.rating,
      now,
    });

    const updatedFlashcard: Flashcard = {
      ...input.flashcard,
      scheduler: result.card,
      updatedAt: now.toISOString(),
    };

    if (
      !isFlashcard(updatedFlashcard) ||
      updatedFlashcard.scheduler.cardId !== input.flashcard.scheduler.cardId
    ) {
      throw new Error("The scheduler returned an invalid flashcard state.");
    }

    const details: FlashcardLearningAttempt["details"] = {
      rating: input.rating,
      direction: input.flashcard.direction,
      mode: "my-learning",
      sessionId: input.sessionId,
      ...(input.responseTimeMs !== undefined
        ? { responseTimeMs: input.responseTimeMs }
        : {}),
    };

    const attempt: NewLearningAttempt = {
      recordType: "attempt",
      activity: "flashcard",
      item: input.flashcard.item,
      details,
      ...(input.context ? { context: input.context } : {}),
    };

    const record = this.learningRecordService.createAttempt(attempt);

    if (record.activity !== "flashcard") {
      throw new Error("The learning record service created an invalid record.");
    }

    if (
      record.item.kind !== input.flashcard.item.kind ||
      record.item.id !== input.flashcard.item.id ||
      record.details.sessionId !== input.sessionId
    ) {
      throw new Error(
        "The learning record does not match the reviewed flashcard session.",
      );
    }

    return {
      flashcard: updatedFlashcard,
      record,
      sessionId: input.sessionId,
      expectedUpdatedAt,
    };
  }

  /**
   * Atomically saves the updated scheduler state and its history record.
   *
   * Retrying this method with the same prepared review preserves
   * the original record ID, session ID and calculated FSRS state.
   */
  async saveReview(prepared: PreparedFlashcardReview): Promise<void> {
    if (
      !isFlashcard(prepared.flashcard) ||
      typeof prepared.sessionId !== "string" ||
      prepared.sessionId.trim().length === 0 ||
      !isValidTimestamp(prepared.expectedUpdatedAt) ||
      prepared.record.activity !== "flashcard" ||
      prepared.record.recordType !== "attempt" ||
      prepared.record.item.kind !== prepared.flashcard.item.kind ||
      prepared.record.item.id !== prepared.flashcard.item.id ||
      prepared.record.details.direction !== prepared.flashcard.direction ||
      prepared.record.details.mode !== "my-learning" ||
      prepared.record.details.sessionId !== prepared.sessionId
    ) {
      throw new Error("The prepared flashcard review is invalid.");
    }

    await this.repository.saveReview(
      prepared.flashcard,
      prepared.record,
      prepared.sessionId,
      prepared.expectedUpdatedAt,
    );
  }
}
