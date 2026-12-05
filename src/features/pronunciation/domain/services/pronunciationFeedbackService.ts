import type { PronunciationAnalysisResult } from "../../application/services/pronunciationAnalysisService";
import type { ToneAssessmentResult } from "../../../speaking/utils/toneAssessment";
import type { MandarinTone } from "../models/pronunciationSyllable";
import type {
  SyllableToneAssessment,
  SyllableToneFeedbackCode,
} from "../models/syllableToneAssessment";

export type PronunciationFeedbackToneStatus = "success" | "warning" | "error";

export type ConfidenceLevel = "high" | "medium" | "low";

export interface ToneArticulationGuide {
  readonly tone: MandarinTone;
  readonly name: string;
  readonly contourLabel: string;
  readonly coachingTip: string;
}

export interface PronunciationFeedbackSummary {
  readonly uiStatus: PronunciationFeedbackToneStatus;
  readonly headline: string;
  readonly summary: string;
  readonly confidencePercent: number;
  readonly confidenceLevel: ConfidenceLevel;
  readonly tips: readonly string[];
  readonly scopeNotice: string;
}

export const TONE_ARTICULATION_GUIDES: Record<
  MandarinTone,
  ToneArticulationGuide
> = {
  1: {
    tone: 1,
    name: "First tone (55)",
    contourLabel: "High & level",
    coachingTip:
      "Start high in your comfortable vocal range and keep pitch steady without dropping at the end.",
  },
  2: {
    tone: 2,
    name: "Second tone (35)",
    contourLabel: "Rising",
    coachingTip:
      "Begin at mid pitch and glide smoothly upward, similar to asking a brief question.",
  },
  3: {
    tone: 3,
    name: "Third tone (214 / 21)",
    contourLabel: "Low dipping",
    coachingTip:
      "Drop down into the lowest part of your voice; in connected speech a half-third stays low without a full final rise.",
  },
  4: {
    tone: 4,
    name: "Fourth tone (51)",
    contourLabel: "Sharp falling",
    coachingTip:
      "Start high and drop firmly and briskly downward, keeping the syllable crisp.",
  },
  5: {
    tone: 5,
    name: "Neutral tone",
    contourLabel: "Short & light",
    coachingTip:
      "Keep the syllable brief, relaxed, and unstressed; its pitch follows the preceding tone.",
  },
};

export const F0_SCOPE_NOTICE =
  "This estimates tone from F0 contours and uses Charsiu to align the expected syllables. It does not produce an overall pronunciation accuracy score, compare your voice with the reference recording, or grade consonant/vowel articulation. Noise, room echo, and playback from another device cannot be reliably detected and may affect the result.";

export function getConfidenceLevel(confidencePercent: number): ConfidenceLevel {
  if (confidencePercent >= 75) {
    return "high";
  }

  if (confidencePercent >= 45) {
    return "medium";
  }

  return "low";
}

function getSyllableTip(assessment: SyllableToneAssessment): string {
  const guide = TONE_ARTICULATION_GUIDES[assessment.expectedTone];
  const codeTips: Record<SyllableToneFeedbackCode, string> = {
    STABLE_CONTOUR: `Tone ${assessment.expectedTone} contour stayed steady.`,
    RISING_CONTOUR: `Tone ${assessment.expectedTone} showed a clear upward glide.`,
    FALLING_CONTOUR: `Tone ${assessment.expectedTone} showed a clear downward drop.`,
    DIPPING_CONTOUR: `Tone ${assessment.expectedTone} captured the low dip and rise.`,
    LOW_FALLING_CONTOUR: `Tone ${assessment.expectedTone} followed a natural low half-third shape.`,
    UNSTABLE_CONTOUR: `Tone ${assessment.expectedTone} (${guide.contourLabel}) needs a clearer shape: ${guide.coachingTip}`,
    INSUFFICIENT_PITCH_DATA: `Not enough clear voiced F0 frames on this syllable. Speak slightly louder and closer to the microphone.`,
    NEUTRAL_TONE_LIMITATION: `Neutral tone cannot be reliably graded from pitch contour alone — keep it short and relaxed.`,
    AMBIGUOUS_CONTOUR: `Pitch contour was ambiguous or low confidence. Slow down slightly and emphasize the vowel.`,
  };

  return codeTips[assessment.feedbackCode];
}

export function buildFeedbackFromFullAnalysis(
  analysis: PronunciationAnalysisResult,
): PronunciationFeedbackSummary {
  const alignmentConfidencePercent = Math.round(
    analysis.quality.averageConfidence * 100,
  );

  if (analysis.toneAnalysis.status === "skipped") {
    const tips = analysis.quality.issues.map((issue) => issue.message);
    return {
      uiStatus: "warning",
      headline: "Recording alignment did not pass quality checks",
      summary:
        "Too little speech matched the expected syllables to evaluate tone contours reliably.",
      confidencePercent: alignmentConfidencePercent,
      confidenceLevel: getConfidenceLevel(alignmentConfidencePercent),
      tips:
        tips.length > 0
          ? [
              ...tips,
              "Speak clearly at normal speed, reduce background noise, and record the full word.",
            ]
          : [
              "Record the complete word clearly with minimal silence or background noise.",
            ],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  if (analysis.toneAnalysis.status === "failed") {
    return {
      uiStatus: "error",
      headline: "Tone analysis could not finish",
      summary: analysis.toneAnalysis.message,
      confidencePercent: alignmentConfidencePercent,
      confidenceLevel: getConfidenceLevel(alignmentConfidencePercent),
      tips: ["Record again and verify your microphone input is clear."],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  const assessments = analysis.toneAnalysis.syllableAssessments;
  const gradable = assessments.filter(
    (item) => item.status !== "limited-assessment",
  );

  const avgConfidence =
    assessments.length > 0
      ? Math.round(
          (assessments.reduce((sum, item) => sum + item.confidence, 0) /
            assessments.length) *
            100,
        )
      : alignmentConfidencePercent;

  const matchedCount = gradable.filter(
    (item) => item.status === "matched",
  ).length;
  const insufficientCount = gradable.filter(
    (item) => item.status === "insufficient-data",
  ).length;
  const needsWork = gradable.filter(
    (item) =>
      item.status === "needs-improvement" || item.status === "uncertain",
  );

  const tips = assessments
    .filter((item) => item.status !== "matched")
    .map(getSyllableTip);

  if (gradable.length === 0) {
    return {
      uiStatus: "warning",
      headline: "Neutral tone recorded (limited automated grading)",
      summary:
        "All syllables in this target use the neutral tone, which cannot be graded reliably from F0 shape alone.",
      confidencePercent: avgConfidence,
      confidenceLevel: getConfidenceLevel(avgConfidence),
      tips: [TONE_ARTICULATION_GUIDES[5].coachingTip],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  if (insufficientCount === gradable.length) {
    return {
      uiStatus: "warning",
      headline: "Insufficient voiced F0 data for tone grading",
      summary:
        "Speech was aligned, but too few voiced frames had clear pitch to evaluate the tone contour.",
      confidencePercent: avgConfidence,
      confidenceLevel: getConfidenceLevel(avgConfidence),
      tips:
        tips.length > 0
          ? tips
          : ["Speak a bit louder and hold the vowel slightly longer."],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  if (matchedCount === gradable.length && insufficientCount === 0) {
    return {
      uiStatus: "success",
      headline: "Pitch contour matches expected tone pattern",
      summary: `All ${gradable.length} ${gradable.length === 1 ? "syllable matches" : "syllables match"} the expected F0 tone contour.`,
      confidencePercent: avgConfidence,
      confidenceLevel: getConfidenceLevel(avgConfidence),
      tips:
        tips.length > 0
          ? tips
          : [
              "Compare your recording side-by-side with the reference audio to fine-tune vowel quality and rhythm.",
            ],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  return {
    uiStatus: "warning",
    headline:
      needsWork.length > 0
        ? "Tone contour partially matched — room to refine"
        : "Uncertain or incomplete tone measurement",
    summary: `${matchedCount} of ${gradable.length} gradable ${gradable.length === 1 ? "syllable" : "syllables"} matched the expected tone contour.`,
    confidencePercent: avgConfidence,
    confidenceLevel: getConfidenceLevel(avgConfidence),
    tips:
      tips.length > 0
        ? tips
        : ["Listen to the reference again and record a steady attempt."],
    scopeNotice: F0_SCOPE_NOTICE,
  };
}

export function buildFeedbackFromFallbackTone(
  assessment: ToneAssessmentResult,
  expectedTone: MandarinTone | null,
): PronunciationFeedbackSummary {
  const confidencePercent = Math.round(assessment.confidence);
  const confidenceLevel = getConfidenceLevel(confidencePercent);

  if (assessment.status === "insufficient-data") {
    return {
      uiStatus: "warning",
      headline: "Not enough clear voice data",
      summary:
        "The recording was too short, quiet, or noisy to extract a reliable F0 pitch contour.",
      confidencePercent: 0,
      confidenceLevel: "low",
      tips: [
        "Hold the syllable for at least 0.3 seconds.",
        "Speak closer to the microphone in a quiet environment.",
      ],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  if (assessment.status === "ambiguous") {
    const candidateLabels = assessment.candidates
      .map((candidate) => `Tone ${candidate.tone}`)
      .join(" / ");
    return {
      uiStatus: "warning",
      headline: "Ambiguous pitch contour",
      summary: candidateLabels
        ? `Measured contour resembles multiple shapes (${candidateLabels}). Note that flat contours cannot distinguish Tone 1 from Tone 5.`
        : "The contour could not be separated cleanly between tone candidates.",
      confidencePercent,
      confidenceLevel,
      tips: expectedTone
        ? [TONE_ARTICULATION_GUIDES[expectedTone].coachingTip]
        : ["Exaggerate the pitch rise or fall slightly on your next attempt."],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  if (assessment.status === "uncertain") {
    return {
      uiStatus: "warning",
      headline: "Pitch contour did not match a clear tone template",
      summary:
        "The detected F0 shape was irregular or noisy, so no reliable tone match was made.",
      confidencePercent,
      confidenceLevel,
      tips: expectedTone
        ? [TONE_ARTICULATION_GUIDES[expectedTone].coachingTip]
        : ["Try speaking more steadily without abrupt breaks."],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  if (expectedTone !== null && assessment.matchedTone === expectedTone) {
    return {
      uiStatus: "success",
      headline: `Contour aligns with Tone ${expectedTone}`,
      summary: `F0 contour matched Tone ${expectedTone} (${TONE_ARTICULATION_GUIDES[expectedTone].contourLabel}).`,
      confidencePercent,
      confidenceLevel,
      tips: [
        "Listen back to compare vowel quality and syllable timing with the reference.",
      ],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  if (expectedTone !== null && assessment.matchedTone !== null) {
    return {
      uiStatus: "warning",
      headline: `Detected Tone ${assessment.matchedTone} instead of Tone ${expectedTone}`,
      summary: `Your pitch contour resembled Tone ${assessment.matchedTone} (${TONE_ARTICULATION_GUIDES[assessment.matchedTone].contourLabel}).`,
      confidencePercent,
      confidenceLevel,
      tips: [TONE_ARTICULATION_GUIDES[expectedTone].coachingTip],
      scopeNotice: F0_SCOPE_NOTICE,
    };
  }

  return {
    uiStatus: "success",
    headline: `Detected Tone ${assessment.matchedTone ?? ""}`.trim(),
    summary: "F0 pitch contour analysis completed.",
    confidencePercent,
    confidenceLevel,
    tips: ["Compare your recording against the reference audio."],
    scopeNotice: F0_SCOPE_NOTICE,
  };
}
