import type { LearningRecordService } from "../../../learning/application/services/LearningRecordService";
import type {
  LearningAttempt,
  MandarinTone,
  ToneAssessmentStatus,
} from "../../../learning/domain/types/learningRecord";
import { downmixToMono } from "../../../speaking/hooks/usePitchAnalysis";
import { detectPitch as detectSpeakingPitch } from "../../../speaking/utils/pitchDetection";
import type { PitchFrame as SpeakingPitchFrame } from "../../../speaking/utils/pitchDetection";
import { normalizePitchContour } from "../../../speaking/utils/pitchNormalization";
import { assessTone } from "../../../speaking/utils/toneAssessment";
import type { ToneAssessmentResult } from "../../../speaking/utils/toneAssessment";
import type { PronunciationTarget } from "../../domain/models/pronunciationPractice";
import { assessAudioQuality, describeAudioQualityIssues } from "../../domain/services/audioQualityService";
import type { PronunciationFeedbackSummary } from "../../domain/services/pronunciationFeedbackService";
import {
  buildFeedbackFromFallbackTone,
  buildFeedbackFromFullAnalysis,
} from "../../domain/services/pronunciationFeedbackService";
import {
  analyzeWordPronunciation,
  type PronunciationAnalysisResponse,
  type PronunciationAnalysisResult,
} from "./pronunciationAnalysisService";

const MINIMUM_DURATION_SECONDS = 0.25;

export type PronunciationEvaluationResult =
  | {
      readonly success: true;
      readonly mode: "charsiu-and-f0";
      readonly analysis: PronunciationAnalysisResult;
      readonly feedback: PronunciationFeedbackSummary;
    }
  | {
      readonly success: true;
      readonly mode: "f0-contour-only";
      readonly fallbackReason: string;
      readonly frames: readonly SpeakingPitchFrame[];
      readonly durationSeconds: number;
      readonly assessment: ToneAssessmentResult;
      readonly feedback: PronunciationFeedbackSummary;
    }
  | {
      readonly success: false;
      readonly error: string;
      readonly stage: string;
    };

export interface EvaluatePronunciationDependencies {
  readonly analyzeWithCharsiu?: (
    word: string,
    pinyin: string,
    recording: Blob,
  ) => Promise<PronunciationAnalysisResponse>;
  readonly decodeForFallback?: (
    recording: Blob,
  ) => Promise<{ readonly samples: Float32Array; readonly sampleRate: number; readonly durationSeconds: number }>;
}

export function buildToneCandidates(
  tone: MandarinTone,
  score: number | null,
): { tone: MandarinTone; score: number }[] {
  return score === null
    ? []
    : [{ tone, score: Math.max(0, Math.min(100, Math.round(score))) }];
}

async function defaultDecodeForFallback(recording: Blob): Promise<{
  readonly samples: Float32Array;
  readonly sampleRate: number;
  readonly durationSeconds: number;
}> {
  if (typeof AudioContext === "undefined") {
    throw new Error("Audio decoding is not supported in this browser.");
  }

  const audioContext = new AudioContext();
  try {
    const arrayBuffer = await recording.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    return {
      samples: downmixToMono(audioBuffer),
      sampleRate: audioBuffer.sampleRate,
      durationSeconds: audioBuffer.duration,
    };
  } finally {
    if (audioContext.state !== "closed") {
      await audioContext.close().catch(() => {});
    }
  }
}

export async function evaluatePronunciationPractice(
  target: Pick<
    PronunciationTarget,
    "simplified" | "numberedPinyin" | "expectedTones"
  >,
  recording: Blob,
  knownDurationSeconds?: number,
  dependencies: EvaluatePronunciationDependencies = {},
): Promise<PronunciationEvaluationResult> {
  if (!target.simplified.trim() || !target.numberedPinyin.trim()) {
    return {
      success: false,
      stage: "validation",
      error: "Select or enter a Chinese word and its numbered Pinyin first.",
    };
  }

  if (recording.size === 0) {
    return {
      success: false,
      stage: "validation",
      error: "The audio recording is empty. Record again before analyzing.",
    };
  }

  if (
    knownDurationSeconds !== undefined &&
    knownDurationSeconds > 0 &&
    knownDurationSeconds < MINIMUM_DURATION_SECONDS
  ) {
    return {
      success: false,
      stage: "validation",
      error:
        "The recording is too short (under 0.25 s). Speak clearly and try again.",
    };
  }

  const analyzeCharsiu =
    dependencies.analyzeWithCharsiu ?? analyzeWordPronunciation;

  let charsiuResponse: PronunciationAnalysisResponse;
  try {
    charsiuResponse = await analyzeCharsiu(
      target.simplified,
      target.numberedPinyin,
      recording,
    );
  } catch (error) {
    return {
      success: false,
      stage: "analysis",
      error: error instanceof Error ? error.message : "Pronunciation analysis failed.",
    };
  }

  if (charsiuResponse.success) {
    return {
      success: true,
      mode: "charsiu-and-f0",
      analysis: charsiuResponse.analysis,
      feedback: buildFeedbackFromFullAnalysis(charsiuResponse.analysis),
    };
  }

  // When the Charsiu ONNX model cannot load (e.g. offline/blocked network),
  // single-syllable targets can still be evaluated using local F0 contour analysis.
  const canUseSingleSyllableF0Fallback =
    charsiuResponse.error.stage === "model-loading" &&
    target.expectedTones.length === 1;

  if (!canUseSingleSyllableF0Fallback) {
    return {
      success: false,
      stage: charsiuResponse.error.stage,
      error: charsiuResponse.error.message,
    };
  }

  try {
    const decode = dependencies.decodeForFallback ?? defaultDecodeForFallback;
    const decoded = await decode(recording);

    const audioQuality = assessAudioQuality(decoded.samples, decoded.durationSeconds);
    if (audioQuality.status === "retry") {
      return {
        success: false,
        stage: "audio-quality",
        error: `${describeAudioQualityIssues(audioQuality.issues)} Please record again in a quiet place, speaking clearly near the microphone.`,
      };
    }

    if (decoded.durationSeconds < MINIMUM_DURATION_SECONDS) {
      return {
        success: false,
        stage: "audio-decoding",
        error:
          "The recording is too short to analyze. Speak clearly for at least 0.25 seconds.",
      };
    }

    const frames = detectSpeakingPitch(decoded.samples, decoded.sampleRate);
    const normalized = normalizePitchContour(frames);
    const assessment = assessTone(normalized);
    const expectedTone = target.expectedTones[0] ?? null;

    return {
      success: true,
      mode: "f0-contour-only",
      fallbackReason:
        "Speech alignment model unavailable; evaluated using local F0 pitch contour only.",
      frames,
      durationSeconds: decoded.durationSeconds,
      assessment,
      feedback: buildFeedbackFromFallbackTone(assessment, expectedTone),
    };
  } catch (error) {
    return {
      success: false,
      stage: "audio-decoding",
      error:
        error instanceof Error
          ? error.message
          : "Could not decode the recording for F0 analysis.",
    };
  }
}

function toRecordToneStatus(
  status:
    | "matched"
    | "needs-improvement"
    | "uncertain"
    | "insufficient-data"
    | "limited-assessment",
): ToneAssessmentStatus {
  switch (status) {
    case "matched":
      return "matched";
    case "limited-assessment":
      return "ambiguous";
    case "needs-improvement":
    case "uncertain":
      return "uncertain";
    case "insufficient-data":
      return "insufficient-data";
  }
}

export async function recordPronunciationPracticeAttempt(
  target: PronunciationTarget,
  evaluation: Extract<PronunciationEvaluationResult, { readonly success: true }>,
  recordService: Pick<LearningRecordService, "recordAttempt">,
): Promise<LearningAttempt | null> {
  if (!target.itemReference) {
    return null;
  }

  if (evaluation.mode === "f0-contour-only") {
    const expectedTone = target.expectedTones[0];

    if (!expectedTone) {
      return null;
    }

    const assessment = evaluation.assessment;

    return recordService.recordAttempt({
      recordType: "attempt",
      activity: "speaking",
      item: target.itemReference,
      details: {
        expectedTone,
        ...(assessment.matchedTone !== null
          ? { detectedTone: assessment.matchedTone }
          : {}),
        assessmentStatus: assessment.status,
        confidence: Math.max(0, Math.min(100, Math.round(assessment.confidence))),
        candidates: assessment.candidates.map((candidate) => ({
          tone: candidate.tone,
          score: Math.max(0, Math.min(100, Math.round(candidate.score))),
        })),
      },
    });
  }

  const { analysis } = evaluation;
  const firstRealization = analysis.syllableRealizations[0];
  const expectedTone: MandarinTone | undefined =
    firstRealization?.surfaceTone ?? target.expectedTones[0];

  if (!expectedTone) {
    return null;
  }

  if (analysis.toneAnalysis.status !== "completed") {
    return recordService.recordAttempt({
      recordType: "attempt",
      activity: "speaking",
      item: target.itemReference,
      details: {
        expectedTone,
        assessmentStatus: "insufficient-data",
        confidence: Math.max(
          0,
          Math.min(100, Math.round(analysis.quality.averageConfidence * 100)),
        ),
        candidates: [],
      },
    });
  }

  const firstAssessment = analysis.toneAnalysis.syllableAssessments[0];

  if (!firstAssessment) {
    return null;
  }

  const mappedStatus = toRecordToneStatus(firstAssessment.status);
  const allMatched = analysis.toneAnalysis.syllableAssessments.every(
    (item) => item.status === "matched" || item.status === "limited-assessment",
  );
  const finalStatus: ToneAssessmentStatus =
    mappedStatus === "matched" && !allMatched ? "uncertain" : mappedStatus;

  const confidencePercent = Math.max(
    0,
    Math.min(100, Math.round(firstAssessment.confidence * 100)),
  );

  const scoreValue = firstAssessment.score;

  return recordService.recordAttempt({
    recordType: "attempt",
    activity: "speaking",
    item: target.itemReference,
    details: {
      expectedTone,
      ...(finalStatus === "matched" ? { detectedTone: expectedTone } : {}),
      assessmentStatus: finalStatus,
      confidence: confidencePercent,
      candidates: buildToneCandidates(expectedTone, scoreValue),
    },
  });
}
