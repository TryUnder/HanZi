import { describe, expect, it } from "vitest";

import type { LearningSession } from "../../domain/types/learningSession";
import type { LearningSessionRepository } from "../ports/learningSessionRepository";
import {
  LearningSessionService,
  LearningSessionServiceError,
} from "./LearningSessionService";

class InMemoryLearningSessionRepository implements LearningSessionRepository {
  private readonly sessions = new Map<string, LearningSession>();

  async getAll(): Promise<readonly LearningSession[]> {
    return [...this.sessions.values()];
  }

  async getById(id: string): Promise<LearningSession | null> {
    return this.sessions.get(id) ?? null;
  }

  async create(session: LearningSession): Promise<void> {
    if (this.sessions.has(session.id)) {
      throw new Error("Duplicate session ID.");
    }

    this.sessions.set(session.id, session);
  }

  async createIdempotent(session: LearningSession): Promise<void> {
    const existing = this.sessions.get(session.id);

    if (existing) {
      if (
        existing.exerciseType !== session.exerciseType ||
        existing.totalItems !== session.totalItems
      ) {
        throw new Error("Session creation data does not match.");
      }

      return;
    }

    this.sessions.set(session.id, session);
  }

  async update(session: LearningSession): Promise<void> {
    if (!this.sessions.has(session.id)) {
      throw new Error("Session not found.");
    }

    this.sessions.set(session.id, session);
  }
}

describe("LearningSessionService exercise data", () => {
  function createService() {
    const repository = new InMemoryLearningSessionRepository();

    const service = new LearningSessionService(repository, {
      generateId: () => "session-1",
      getCurrentTimestamp: () => "2026-11-28T12:00:00.000Z",
    });

    return { service, repository };
  }

  it("persists exercise data when starting a session", async () => {
    const { service, repository } = createService();

    const exerciseData = {
      cards: [
        {
          flashcardId: "card-1",
          status: "pending",
        },
      ],
    };

    const session = await service.startSession({
      exerciseType: "flashcards",
      totalItems: 1,
      exerciseData,
    });

    expect(session.exerciseData).toEqual(exerciseData);

    await expect(repository.getById(session.id)).resolves.toEqual(session);
  });

  it("returns an existing session by ID", async () => {
    const { service } = createService();

    const created = await service.startSession({
      exerciseType: "flashcards",
      totalItems: 1,
      exerciseData: {
        cards: [],
      },
    });

    await expect(service.getSession(created.id)).resolves.toEqual(created);
  });

  it("throws when the requested session does not exist", async () => {
    const { service } = createService();

    await expect(service.getSession("missing-session")).rejects.toThrow(
      LearningSessionServiceError,
    );
  });

  it("preserves exercise data when updating progress", async () => {
    const { service } = createService();

    const exerciseData = {
      cards: [
        {
          flashcardId: "card-1",
          status: "pending",
        },
      ],
    };

    const session = await service.startSession({
      exerciseType: "flashcards",
      totalItems: 2,
      exerciseData,
    });

    const updated = await service.updateProgress(session.id, 1);

    expect(updated.exerciseData).toEqual(exerciseData);
    expect(updated.completedItems).toBe(1);
  });
});
