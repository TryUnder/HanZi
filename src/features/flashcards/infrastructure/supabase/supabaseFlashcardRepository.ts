import type { SupabaseClient } from "@supabase/supabase-js";

import type { FlashcardRepository } from "../../application/ports/flashcardRepository";
import { isFlashcard } from "../../domain/rules/flashcardValidation";
import type { Flashcard } from "../../domain/types/flashcard";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { FlashcardLearningAttempt } from "../../../learning/domain/types/learningRecord";
import { isLearningRecord } from "../../../learning/domain/rules/learningRecordValidation";

interface FlashcardRow {
  readonly id: string;
  readonly user_id: string;
  readonly item_kind: string;
  readonly item_id: string;
  readonly direction: string;
  readonly scheduler: unknown;
  readonly created_at: string;
  readonly updated_at: string;
}

interface FlashcardInsert {
  readonly id: string;
  readonly item_kind: LearningItemReference["kind"];
  readonly item_id: string;
  readonly direction: Flashcard["direction"];
  readonly scheduler: Flashcard["scheduler"];
  readonly created_at: string;
}

const FLASHCARD_COLUMNS = [
  "id",
  "user_id",
  "item_kind",
  "item_id",
  "direction",
  "scheduler",
  "created_at",
  "updated_at",
].join(", ");

function isValidTimestamp(value: string): boolean {
  return value.trim().length > 0 && Number.isFinite(Date.parse(value));
}

export class SupabaseFlashcardRepositoryError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "SupabaseFlashcardRepositoryError";
  }
}

export class SupabaseFlashcardRepository implements FlashcardRepository {
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  private mapRows(rows: readonly FlashcardRow[]): Flashcard[] {
    return rows.map((row) => {
      const flashcard: Flashcard = {
        item: {
          kind: row.item_kind as LearningItemReference["kind"],
          id: row.item_id,
        },
        direction: row.direction as Flashcard["direction"],
        scheduler: row.scheduler as Flashcard["scheduler"],
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

      if (!isFlashcard(flashcard)) {
        throw new SupabaseFlashcardRepositoryError(
          `Invalid flashcard data received from Supabase: ${row.id}.`,
        );
      }

      const metadataMatches =
        row.id === flashcard.scheduler.cardId &&
        row.item_kind === flashcard.item.kind &&
        row.item_id === flashcard.item.id &&
        row.direction === flashcard.direction &&
        Number.isFinite(Date.parse(row.created_at)) &&
        Number.isFinite(Date.parse(row.updated_at));

      if (!metadataMatches) {
        throw new SupabaseFlashcardRepositoryError(
          `Flashcard metadata does not match its payload: ${row.id}.`,
        );
      }

      return {
        ...flashcard,
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
      };
    });
  }

  private toInsertRow(flashcard: Flashcard): FlashcardInsert {
    return {
      id: flashcard.scheduler.cardId,
      item_kind: flashcard.item.kind,
      item_id: flashcard.item.id,
      direction: flashcard.direction,
      scheduler: flashcard.scheduler,
      created_at: flashcard.createdAt,
    };
  }

  private async findByItemAndDirection(
    item: LearningItemReference,
    direction: Flashcard["direction"],
  ): Promise<Flashcard | null> {
    const cards = await this.getByItem(item);

    return cards.find((card) => card.direction === direction) ?? null;
  }

  async getAll(): Promise<readonly Flashcard[]> {
    const { data, error } = await this.client
      .from("flashcards")
      .select(FLASHCARD_COLUMNS)
      .order("updated_at", { ascending: false });

    if (error) {
      throw new SupabaseFlashcardRepositoryError(
        "Unable to load flashcards from Supabase.",
        { cause: error },
      );
    }

    return this.mapRows((data ?? []) as unknown as FlashcardRow[]);
  }

  async getByItem(item: LearningItemReference): Promise<readonly Flashcard[]> {
    const { data, error } = await this.client
      .from("flashcards")
      .select(FLASHCARD_COLUMNS)
      .eq("item_kind", item.kind)
      .eq("item_id", item.id)
      .order("direction", { ascending: true });

    if (error) {
      throw new SupabaseFlashcardRepositoryError(
        "Unable to load flashcards for a learning item from Supabase.",
        { cause: error },
      );
    }

    return this.mapRows((data ?? []) as unknown as FlashcardRow[]);
  }

  async createIfAbsent(flashcard: Flashcard): Promise<Flashcard> {
    if (!isFlashcard(flashcard)) {
      throw new SupabaseFlashcardRepositoryError("The flashcard is invalid.");
    }

    const { data, error } = await this.client
      .from("flashcards")
      .insert(this.toInsertRow(flashcard))
      .select(FLASHCARD_COLUMNS)
      .single();

    if (!error && data) {
      const [created] = this.mapRows([data as unknown as FlashcardRow]);

      if (!created) {
        throw new SupabaseFlashcardRepositoryError(
          "Supabase did not return the created flashcard.",
        );
      }

      return created;
    }

    if (error?.code === "23505") {
      const existing = await this.findByItemAndDirection(
        flashcard.item,
        flashcard.direction,
      );

      if (existing) {
        return existing;
      }
    }

    throw new SupabaseFlashcardRepositoryError(
      "Unable to create flashcard in Supabase.",
      { cause: error ?? undefined },
    );
  }

  async saveReview(
    flashcard: Flashcard,
    record: FlashcardLearningAttempt,
    sessionId: string,
    expectedUpdatedAt: string,
  ): Promise<void> {
    if (!isFlashcard(flashcard)) {
      throw new SupabaseFlashcardRepositoryError("The flashcard is invalid.");
    }

    if (
      !isLearningRecord(record) ||
      record.recordType !== "attempt" ||
      record.activity !== "flashcard" ||
      record.item.kind !== flashcard.item.kind ||
      record.item.id !== flashcard.item.id ||
      record.details.direction !== flashcard.direction ||
      record.details.mode !== "my-learning" ||
      record.details.sessionId !== sessionId ||
      typeof sessionId !== "string" ||
      sessionId.trim().length === 0 ||
      typeof expectedUpdatedAt !== "string" ||
      !isValidTimestamp(expectedUpdatedAt)
    ) {
      throw new SupabaseFlashcardRepositoryError(
        "The flashcard learning record or session metadata is invalid.",
      );
    }

    const { error } = await this.client.rpc("review_flashcard", {
      p_flashcard: flashcard,
      p_learning_record: record,
      p_session_id: sessionId,
      p_expected_updated_at: expectedUpdatedAt,
    });

    if (error) {
      throw new SupabaseFlashcardRepositoryError(
        "Unable to save flashcard review.",
        { cause: error },
      );
    }
  }
}
