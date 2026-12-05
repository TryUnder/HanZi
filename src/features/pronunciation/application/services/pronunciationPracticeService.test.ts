import { describe, expect, it, vi } from "vitest";

import { resolveAudioUrl } from "../../../../shared/infrastructure/audio/resolveAudioUrl";
import {
  createCustomPronunciationTarget,
  resolveInitialPronunciationTarget,
  buildPronunciationTargets,
} from "./pronunciationTargetService";
import {
  buildToneCandidates,
  evaluatePronunciationPractice,
  recordPronunciationPracticeAttempt,
} from "./pronunciationPracticeService";

describe("pronunciationPracticeService & target integration", () => {
  it("keeps confidence out of score candidates when no contour score exists", () => {
    expect(buildToneCandidates(3, null)).toEqual([]);
    expect(buildToneCandidates(3, 64.7)).toEqual([{ tone: 3, score: 65 }]);
  });

  it("never alters blob: URLs in resolveAudioUrl", () => {
    const blobUrl = "blob:http://localhost:5173/1234-5678";
    expect(resolveAudioUrl(blobUrl)).toBe(blobUrl);
  });

  it("rejects empty or too-short recordings before running analysis", async () => {
    const target = createCustomPronunciationTarget("好", "hao3");

    const emptyResult = await evaluatePronunciationPractice(
      target,
      new Blob([], { type: "audio/webm" }),
    );
    expect(emptyResult.success).toBe(false);

    const shortResult = await evaluatePronunciationPractice(
      target,
      new Blob(["audio"], { type: "audio/webm" }),
      0.1,
    );
    expect(shortResult.success).toBe(false);
    if (!shortResult.success) {
      expect(shortResult.error).toContain("too short");
    }
  });

  it("falls back to local F0 contour analysis for single-syllable targets when Charsiu model is unavailable", async () => {
    const target = createCustomPronunciationTarget("好", "hao3");
    const recording = new Blob(["audio"], { type: "audio/webm" });

    // Generate 0.6s of flat 150 Hz sine wave -> ambiguous Tone 1 / Tone 5 (no false positive Tone 3!)
    const sampleRate = 16_000;
    const length = Math.floor(sampleRate * 0.6);
    const samples = new Float32Array(length);
    for (let i = 0; i < length; i += 1) {
      samples[i] = 0.5 * Math.sin((2 * Math.PI * 150 * i) / sampleRate);
    }

    const result = await evaluatePronunciationPractice(target, recording, 0.6, {
      analyzeWithCharsiu: async () => ({
        success: false,
        error: {
          stage: "model-loading",
          code: "MODEL_UNAVAILABLE",
          message: "Network offline",
        },
      }),
      decodeForFallback: async () => ({
        samples,
        sampleRate,
        durationSeconds: 0.6,
      }),
    });

    expect(result.success).toBe(true);
    if (result.success && result.mode === "f0-contour-only") {
      expect(result.assessment.status).toBe("ambiguous");
      expect(result.feedback.uiStatus).toBe("warning");
    }
  });

  it("does not run fallback tone analysis for a quiet recording", async () => {
    const target = createCustomPronunciationTarget("好", "hao3");
    const result = await evaluatePronunciationPractice(
      target,
      new Blob(["audio"], { type: "audio/webm" }),
      0.6,
      {
        analyzeWithCharsiu: async () => ({
          success: false,
          error: { stage: "model-loading", code: "MODEL_UNAVAILABLE", message: "Offline" },
        }),
        decodeForFallback: async () => ({
          samples: new Float32Array(9_600).fill(0.001),
          sampleRate: 16_000,
          durationSeconds: 0.6,
        }),
      },
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.stage).toBe("audio-quality");
      expect(result.error).toContain("level is too low");
    }
  });

  it("reports a thrown Charsiu/model error instead of leaving analysis unresolved", async () => {
    const target = createCustomPronunciationTarget("好", "hao3");
    const result = await evaluatePronunciationPractice(
      target,
      new Blob(["audio"], { type: "audio/webm" }),
      0.6,
      { analyzeWithCharsiu: async () => { throw new Error("Model fetch failed"); } },
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.stage).toBe("analysis");
      expect(result.error).toBe("Model fetch failed");
    }
  });

  it("records speaking attempts only for real library/course targets, never custom targets", async () => {
    const recordAttempt = vi.fn(async (attempt) => ({
      ...attempt,
      id: "rec-1",
      occurredAt: "2026-12-05T12:00:00.000Z",
    }));

    const customTarget = createCustomPronunciationTarget("好", "hao3");
    const evaluation = {
      success: true as const,
      mode: "f0-contour-only" as const,
      fallbackReason: "Fallback",
      frames: [],
      durationSeconds: 0.6,
      assessment: {
        status: "matched" as const,
        matchedTone: 3 as const,
        confidence: 84,
        candidates: [{ tone: 3 as const, score: 84 }],
      },
      feedback: {
        uiStatus: "success" as const,
        headline: "Matched",
        summary: "Matched",
        confidencePercent: 84,
        confidenceLevel: "high" as const,
        tips: [],
        scopeNotice: "F0 only",
      },
    };

    const customSaved = await recordPronunciationPracticeAttempt(
      customTarget,
      evaluation,
      { recordAttempt },
    );
    expect(customSaved).toBeNull();
    expect(recordAttempt).not.toHaveBeenCalled();

    const collection = buildPronunciationTargets([]);
    const libraryTarget = resolveInitialPronunciationTarget(
      "character:hao",
      null,
      null,
      collection,
    );
    expect(libraryTarget).not.toBeNull();

    if (libraryTarget) {
      await recordPronunciationPracticeAttempt(libraryTarget, evaluation, {
        recordAttempt,
      });
      expect(recordAttempt).toHaveBeenCalledTimes(1);
      expect(recordAttempt).toHaveBeenCalledWith(
        expect.objectContaining({
          recordType: "attempt",
          activity: "speaking",
          item: { kind: "character", id: "hao" },
        }),
      );
    }
  });
});
