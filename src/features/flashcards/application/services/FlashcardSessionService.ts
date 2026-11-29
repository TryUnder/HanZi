import { getLatestLearningStatuses } from "../../../learning/domain/rules/getLatestLearningStatuses";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { LearningRecordService } from "../../../learning/application/services/LearningRecordService";
import type { LearningSession } from "../../../learning/domain/types/learningSession";
import type { LearningSessionService } from "../../../learning/application/services/LearningSessionService";
import type { UserSettingsService } from "../../../settings/application/services/UserSettingsService";

import type { Flashcard } from "../../domain/types/flashcard";
import type { FlashcardDirection } from "../../domain/types/flashcardDirection";
import type { FlashcardService } from "./FlashcardService";
import type { PreparedFlashcardReview } from "./FlashcardService";

import { getFlashcardsDailyNewLimit } from "../../domain/rules/flashcardDailyNewLimit";

type FlashcardOperations = Pick<
  FlashcardService,
  "getAll" | "createCard" | "saveReview"
>;

type LearningRecordOperations = Pick<LearningRecordService, "getAllRecords">;

type LearningSessionOperations = Pick<
  LearningSessionService,
  "getAllSessions" | "getSession" | "startSession" | "abandonSession"
>;

type UserSettingsOperations = Pick<UserSettingsService, "getSettings">;

export interface FlashcardStudySession {
  readonly session: LearningSession;
  readonly cards: readonly Flashcard[];
}

export interface MyLearningAvailability {
  readonly dueReviewCount: number;
  readonly newAvailableCount: number;
  readonly totalCount: number;
  readonly nextReviewAt: string | null;
}

export interface SaveFlashcardSessionReviewInput {
  readonly sessionId: string;
  readonly preparedReview: PreparedFlashcardReview;
}

export interface FlashcardSessionReviewResult {
  readonly session: LearningSession;
  readonly flashcard: Flashcard;
}

interface FlashcardSessionServiceDependencies {
  readonly getCurrentDate?: () => Date;
}

type QueueCardStatus = "pending" | "completed";

interface FlashcardQueueEntry {
  readonly flashcardId: string;
  readonly item: LearningItemReference;
  readonly direction: FlashcardDirection;
  readonly status: QueueCardStatus;
}

interface MyLearningQueue {
  readonly cards: readonly FlashcardQueueEntry[];
}

const DIRECTIONS: readonly FlashcardDirection[] = [
  "chinese-to-meaning",
  "meaning-to-chinese",
];

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isActiveLearningStatus(status: string): boolean {
  return status === "learning" || status === "needs-practice";
}

function getItemKey(item: LearningItemReference): string {
  return `${item.kind}:${item.id}`;
}

function isValidItem(value: unknown): value is LearningItemReference {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    (item.kind === "character" || item.kind === "vocabulary") &&
    typeof item.id === "string" &&
    item.id.trim().length > 0
  );
}

function isFlashcardDirection(value: unknown): value is FlashcardDirection {
  return value === "chinese-to-meaning" || value === "meaning-to-chinese";
}

function isQueueEntry(value: unknown): value is FlashcardQueueEntry {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const entry = value as Record<string, unknown>;

  return (
    typeof entry.flashcardId === "string" &&
    entry.flashcardId.trim().length > 0 &&
    isValidItem(entry.item) &&
    isFlashcardDirection(entry.direction) &&
    (entry.status === "pending" || entry.status === "completed")
  );
}

function getMyLearningQueue(session: LearningSession): MyLearningQueue {
  const exerciseData = session.exerciseData;

  if (
    typeof exerciseData !== "object" ||
    exerciseData === null ||
    Array.isArray(exerciseData)
  ) {
    throw new Error(
      `Flashcard session has invalid exercise data: ${session.id}.`,
    );
  }

  const flashcards = exerciseData.flashcards;

  if (
    typeof flashcards !== "object" ||
    flashcards === null ||
    Array.isArray(flashcards)
  ) {
    throw new Error(`Flashcard session queue is missing: ${session.id}.`);
  }

  const data = flashcards as Record<string, unknown>;

  if (data.mode !== "my-learning" || !Array.isArray(data.cards)) {
    throw new Error(
      `Flashcard session does not contain a valid My learning queue: ${session.id}.`,
    );
  }

  if (
    data.cards.length !== session.totalItems ||
    !data.cards.every(isQueueEntry)
  ) {
    throw new Error(`Flashcard session queue is inconsistent: ${session.id}.`);
  }

  const entries = data.cards as FlashcardQueueEntry[];
  const cardIds = new Set(entries.map((entry) => entry.flashcardId));

  if (cardIds.size !== entries.length) {
    throw new Error(
      `Flashcard session queue contains duplicate cards: ${session.id}.`,
    );
  }

  const completedCount = entries.filter(
    (entry) => entry.status === "completed",
  ).length;

  if (completedCount !== session.completedItems) {
    throw new Error(
      `Flashcard session progress does not match its queue: ${session.id}.`,
    );
  }

  return { cards: entries };
}

function isMyLearningSession(session: LearningSession): boolean {
  if (
    session.exerciseType !== "flashcards" ||
    session.status !== "in-progress"
  ) {
    return false;
  }

  const exerciseData = session.exerciseData;

  if (
    typeof exerciseData !== "object" ||
    exerciseData === null ||
    Array.isArray(exerciseData)
  ) {
    return false;
  }

  const flashcards = exerciseData.flashcards;

  return (
    typeof flashcards === "object" &&
    flashcards !== null &&
    !Array.isArray(flashcards) &&
    (flashcards as Record<string, unknown>).mode === "my-learning"
  );
}

function isDueForReview(card: Flashcard, now: Date): boolean {
  return (
    card.scheduler.reps > 0 && Date.parse(card.scheduler.dueAt) <= now.getTime()
  );
}

function isNewCard(card: Flashcard): boolean {
  return card.scheduler.reps === 0;
}

function sortByDueAt(first: Flashcard, second: Flashcard): number {
  return Date.parse(first.scheduler.dueAt) - Date.parse(second.scheduler.dueAt);
}

function sortByCreationDate(first: Flashcard, second: Flashcard): number {
  return Date.parse(first.createdAt) - Date.parse(second.createdAt);
}

function createNewCardCandidates(
  items: readonly LearningItemReference[],
  existingCards: readonly Flashcard[],
): Array<{
  readonly item: LearningItemReference;
  readonly direction: FlashcardDirection;
}> {
  const existingKeys = new Set(
    existingCards.map((card) => `${getItemKey(card.item)}:${card.direction}`),
  );

  const candidates: Array<{
    readonly item: LearningItemReference;
    readonly direction: FlashcardDirection;
  }> = [];

  for (let pass = 0; pass < DIRECTIONS.length; pass += 1) {
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];

      if (!item) {
        continue;
      }

      const directionIndex = (index + pass) % DIRECTIONS.length;
      const direction = DIRECTIONS[directionIndex];

      if (!direction) {
        continue;
      }

      const key = `${getItemKey(item)}:${direction}`;

      if (!existingKeys.has(key)) {
        candidates.push({ item, direction });
      }
    }
  }

  return candidates;
}

function createQueueEntry(card: Flashcard): FlashcardQueueEntry {
  return {
    flashcardId: card.scheduler.cardId,
    item: card.item,
    direction: card.direction,
    status: "pending",
  };
}

function findCardForQueueEntry(
  entry: FlashcardQueueEntry,
  cardsById: ReadonlyMap<string, Flashcard>,
): Flashcard {
  const card = cardsById.get(entry.flashcardId);

  if (
    !card ||
    card.item.kind !== entry.item.kind ||
    card.item.id !== entry.item.id ||
    card.direction !== entry.direction
  ) {
    throw new Error(
      `Flashcard session contains a missing or mismatched card: ${entry.flashcardId}.`,
    );
  }

  return card;
}

export class FlashcardSessionService {
  private readonly flashcardService: FlashcardOperations;
  private readonly learningRecordService: LearningRecordOperations;
  private readonly learningSessionService: LearningSessionOperations;
  private readonly userSettingsService: UserSettingsOperations;
  private readonly getCurrentDate: () => Date;

  constructor(
    flashcardService: FlashcardOperations,
    learningRecordService: LearningRecordOperations,
    learningSessionService: LearningSessionOperations,
    userSettingsService: UserSettingsOperations,
    dependencies: FlashcardSessionServiceDependencies = {},
  ) {
    this.flashcardService = flashcardService;
    this.learningRecordService = learningRecordService;
    this.learningSessionService = learningSessionService;
    this.userSettingsService = userSettingsService;
    this.getCurrentDate = dependencies.getCurrentDate ?? (() => new Date());
  }

  /**
   * Resumes an existing My learning session before creating a new one.
   * The persisted queue is the source of truth for card order and progress.
   */
  async startMyLearningSession(): Promise<FlashcardStudySession | null> {
    const sessions = await this.learningSessionService.getAllSessions();

    const activeSessions = sessions
      .filter(isMyLearningSession)
      .sort(
        (first, second) =>
          Date.parse(second.startedAt) - Date.parse(first.startedAt),
      );

    const existingSession = activeSessions[0];

    if (existingSession) {
      return this.resumeSession(existingSession);
    }

    return this.createMyLearningSession();
  }

  /**
   * Reads My learning availability without creating flashcards or sessions.
   * An active persisted queue remains the source of truth for pending work.
   */
  async getMyLearningAvailability(): Promise<MyLearningAvailability> {
    const now = this.getCurrentDate();
    const today = getLocalDateKey(now);

    const [sessions, records, existingCards, userSettings] = await Promise.all([
      this.learningSessionService.getAllSessions(),
      this.learningRecordService.getAllRecords(),
      this.flashcardService.getAll(),
      this.userSettingsService.getSettings(),
    ]);

    const activeSession = sessions
      .filter(isMyLearningSession)
      .sort(
        (first, second) =>
          Date.parse(second.startedAt) - Date.parse(first.startedAt),
      )[0];

    const latestStatuses = getLatestLearningStatuses(records);

    const activeItems = [...latestStatuses.values()]
      .filter((record) => isActiveLearningStatus(record.status))
      .sort(
        (first, second) =>
          Date.parse(first.occurredAt) - Date.parse(second.occurredAt),
      )
      .map((record) => record.item);

    const activeItemKeys = new Set(activeItems.map(getItemKey));

    const eligibleExistingCards = existingCards.filter((card) =>
      activeItemKeys.has(getItemKey(card.item)),
    );

    let cardsForNextReview = eligibleExistingCards;
    let dueReviewCount: number;
    let newAvailableCount: number;

    if (activeSession) {
      const queue = getMyLearningQueue(activeSession);
      const cardsById = new Map(
        existingCards.map((card) => [card.scheduler.cardId, card]),
      );

      const pendingCards = queue.cards
        .filter((entry) => entry.status === "pending")
        .map((entry) => findCardForQueueEntry(entry, cardsById));

      dueReviewCount = pendingCards.filter((card) =>
        isDueForReview(card, now),
      ).length;

      newAvailableCount = pendingCards.filter(isNewCard).length;
      cardsForNextReview = pendingCards;
    } else {
      dueReviewCount = eligibleExistingCards.filter((card) =>
        isDueForReview(card, now),
      ).length;

      const existingNewCards = eligibleExistingCards.filter(isNewCard);

      const cardsCreatedToday = new Set(
        existingCards
          .filter((card) => getLocalDateKey(new Date(card.createdAt)) === today)
          .map((card) => card.scheduler.cardId),
      );

      const dailyLimit = getFlashcardsDailyNewLimit(userSettings.settings);
      const remainingDailyLimit = Math.max(
        0,
        dailyLimit - cardsCreatedToday.size,
      );

      const candidates = createNewCardCandidates(activeItems, existingCards);

      newAvailableCount =
        existingNewCards.length +
        Math.min(candidates.length, remainingDailyLimit);
    }

    const nextReviewTimestamps = cardsForNextReview
      .filter((card) => card.scheduler.reps > 0)
      .map((card) => Date.parse(card.scheduler.dueAt))
      .filter(Number.isFinite);

    const nextReviewTimestamp =
      nextReviewTimestamps.length > 0
        ? Math.min(...nextReviewTimestamps)
        : null;

    return {
      dueReviewCount,
      newAvailableCount,
      totalCount: dueReviewCount + newAvailableCount,
      nextReviewAt:
        nextReviewTimestamp === null
          ? null
          : new Date(nextReviewTimestamp).toISOString(),
    };
  }

  private async resumeSession(
    session: LearningSession,
  ): Promise<FlashcardStudySession> {
    const queue = getMyLearningQueue(session);
    const cards = await this.flashcardService.getAll();

    const cardsById = new Map(
      cards.map((card) => [card.scheduler.cardId, card]),
    );

    const pendingCards = queue.cards
      .filter((entry) => entry.status === "pending")
      .map((entry) => findCardForQueueEntry(entry, cardsById));

    // Validate completed entries too. A missing card indicates corrupted
    // persisted session data and must not silently change the queue.
    for (const entry of queue.cards) {
      findCardForQueueEntry(entry, cardsById);
    }

    if (pendingCards.length === 0) {
      throw new Error(
        `Active flashcard session has no pending cards: ${session.id}.`,
      );
    }

    return {
      session,
      cards: pendingCards,
    };
  }

  private async createMyLearningSession(): Promise<FlashcardStudySession | null> {
    const now = this.getCurrentDate();
    const today = getLocalDateKey(now);

    const [records, existingCards, userSettings] = await Promise.all([
      this.learningRecordService.getAllRecords(),
      this.flashcardService.getAll(),
      this.userSettingsService.getSettings(),
    ]);

    const latestStatuses = getLatestLearningStatuses(records);

    const activeItems = [...latestStatuses.values()]
      .filter((record) => isActiveLearningStatus(record.status))
      .sort(
        (first, second) =>
          Date.parse(first.occurredAt) - Date.parse(second.occurredAt),
      )
      .map((record) => record.item);

    if (activeItems.length === 0) {
      return null;
    }

    const activeItemKeys = new Set(activeItems.map(getItemKey));

    const eligibleExistingCards = existingCards.filter((card) =>
      activeItemKeys.has(getItemKey(card.item)),
    );

    const dailyLimit = getFlashcardsDailyNewLimit(userSettings.settings);

    const cardsCreatedToday = new Set(
      existingCards
        .filter((card) => getLocalDateKey(new Date(card.createdAt)) === today)
        .map((card) => card.scheduler.cardId),
    );

    const candidates = createNewCardCandidates(activeItems, existingCards);

    const newlyCreatedCards: Flashcard[] = [];

    for (const candidate of candidates) {
      if (cardsCreatedToday.size >= dailyLimit) {
        break;
      }

      const card = await this.flashcardService.createCard(
        candidate.item,
        candidate.direction,
      );

      if (
        !newlyCreatedCards.some(
          (existing) => existing.scheduler.cardId === card.scheduler.cardId,
        )
      ) {
        newlyCreatedCards.push(card);
      }

      if (getLocalDateKey(new Date(card.createdAt)) === today) {
        cardsCreatedToday.add(card.scheduler.cardId);
      }
    }

    const allEligibleCards = [...eligibleExistingCards, ...newlyCreatedCards];

    const selectedCards = [
      ...allEligibleCards
        .filter((card) => isDueForReview(card, now))
        .sort(sortByDueAt),
      ...allEligibleCards.filter(isNewCard).sort(sortByCreationDate),
    ];

    const uniqueCards = [
      ...new Map(
        selectedCards.map((card) => [card.scheduler.cardId, card]),
      ).values(),
    ];

    if (uniqueCards.length === 0) {
      return null;
    }

    const session = await this.learningSessionService.startSession({
      exerciseType: "flashcards",
      totalItems: uniqueCards.length,
      startedAt: now.toISOString(),
      exerciseData: {
        flashcards: {
          mode: "my-learning",
          cards: uniqueCards.map(createQueueEntry),
        },
      },
    });

    return {
      session,
      cards: uniqueCards,
    };
  }

  /**
   * The repository RPC atomically persists the review, history record,
   * queue progress and session completion.
   */
  async saveSessionReview(
    input: SaveFlashcardSessionReviewInput,
  ): Promise<FlashcardSessionReviewResult> {
    const { sessionId, preparedReview } = input;
    const { flashcard, record } = preparedReview;

    if (
      preparedReview.sessionId !== sessionId ||
      record.details.sessionId !== sessionId
    ) {
      throw new Error(
        "The prepared review does not belong to the requested session.",
      );
    }

    const session = await this.learningSessionService.getSession(sessionId);

    if (!session || session.exerciseType !== "flashcards") {
      throw new Error(`Flashcard session not found: ${sessionId}.`);
    }

    const queue = getMyLearningQueue(session);
    const cardId = flashcard.scheduler.cardId;

    const entry = queue.cards.find(
      (candidate) => candidate.flashcardId === cardId,
    );

    if (
      !entry ||
      entry.item.kind !== flashcard.item.kind ||
      entry.item.id !== flashcard.item.id ||
      entry.direction !== flashcard.direction ||
      record.activity !== "flashcard" ||
      record.recordType !== "attempt" ||
      record.details.mode !== "my-learning" ||
      record.details.direction !== flashcard.direction
    ) {
      throw new Error(
        "The prepared review does not belong to this flashcard session.",
      );
    }

    // Pending reviews are saved normally. Completed entries are also
    // passed to the RPC to support an exact retry after an uncertain
    // network result. The RPC accepts only an identical existing record.
    await this.flashcardService.saveReview(preparedReview);

    const updatedSession =
      await this.learningSessionService.getSession(sessionId);

    if (!updatedSession) {
      throw new Error(
        `Flashcard session disappeared after saving a review: ${sessionId}.`,
      );
    }

    return {
      session: updatedSession,
      flashcard,
    };
  }

  async abandonSession(sessionId: string): Promise<LearningSession> {
    return this.learningSessionService.abandonSession(sessionId);
  }
}
