import { describe, expect, it } from "vitest";

import type { PronunciationAnalysisResult } from "../../application/services/pronunciationAnalysisService";
import { toNumberedPinyin } from "./pinyinToneMarks";
import {
  buildFeedbackFromFallbackTone,
  buildFeedbackFromFullAnalysis,
  F0_SCOPE_NOTICE,
} from "./pronunciationFeedbackService";

describe("toNumberedPinyin", () => {
  it("converts tone-marked Pinyin into numbered Pinyin", () => {
    expect(toNumberedPinyin("nǐ hǎo")).toBe("ni3 hao3");
    expect(toNumberedPinyin("lǜ")).toBe("lü4");
    expect(toNumberedPinyin("māma")).toBe("mama1");
    expect(toNumberedPinyin("nǚ'ér")).toBe("nü3 er2");
  });

  it("preserves already-numbered Pinyin and primary reading", () => {
    expect(toNumberedPinyin("ni3 hao3")).toBe("ni3 hao3");
    expect(toNumberedPinyin("de5 / di4")).toBe("de5");
  });
});

describe("pronunciationFeedbackService", () => {
  it("reports insufficient-data honestly for fallback tone analysis", () => {
    const feedback = buildFeedbackFromFallbackTone(
      {
        status: "insufficient-data",
        matchedTone: null,
        confidence: 0,
        candidates: [],
      },
      3,
    );

    expect(feedback.uiStatus).toBe("warning");
    expect(feedback.confidenceLevel).toBe("low");
    expect(feedback.scopeNotice).toBe(F0_SCOPE_NOTICE);
  });

  it("reports ambiguous fallback contours clearly", () => {
    const feedback = buildFeedbackFromFallbackTone(
      {
        status: "ambiguous",
        matchedTone: null,
        confidence: 72,
        candidates: [
          { tone: 1, score: 72 },
          { tone: 5, score: 72 },
        ],
      },
      1,
    );

    expect(feedback.uiStatus).toBe("warning");
    expect(feedback.confidenceLevel).toBe("medium");
    expect(feedback.summary).toContain("Tone 1");
    expect(feedback.summary).toContain("Tone 5");
  });

  it("handles skipped tone analysis when Charsiu alignment fails quality checks", () => {
    const mockAnalysis = {
      word: "你好",
      pinyin: "ni3 hao3",
      syllableRealizations: [],
      phonemizedPronunciation: {
        syllables: 2,
        phonemes: [],
        phoneIds: [],
      },
      forcedAlignment: {
        durationSeconds: 0.4,
        speechFrameCount: 10,
        alignedFrameCount: 4,
        frames: [],
      },
      syllableAlignment: {
        syllables: [],
      },
      quality: {
        status: "insufficient-data",
        averageConfidence: 0.2,
        phonemes: [],
        syllables: [],
        issues: [
          {
            code: "INSUFFICIENT_SYLLABLE_FRAMES",
            severity: "error",
            message: "Syllable 0 has too few aligned frames.",
            syllableIndex: 0,
          },
        ],
      },
      toneAnalysis: {
        status: "skipped",
        reason: "alignment-insufficient-data",
      },
    } as unknown as PronunciationAnalysisResult;

    const feedback = buildFeedbackFromFullAnalysis(mockAnalysis);

    expect(feedback.uiStatus).toBe("warning");
    expect(feedback.confidencePercent).toBe(20);
    expect(feedback.tips[0]).toContain("too few aligned frames");
  });
});
