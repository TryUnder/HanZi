import type { SyllableAlignment } from "../../domain/models/syllableAlignment";
import type {
  SyllablePitchContour,
  WordPitchAnalysis,
} from "../../domain/models/syllablePitchContour";
import { analyzeSyllablePitch } from "../../domain/services/syllablePitchAnalysisService";
import { detectPitch } from "../../infrastructure/audio/pitchDetectionService";

/**
 * A fallback YIN pass must not turn a poorly aligned, noisy or discontinuous
 * recording into a confident tone score. This checks actual F0 evidence,
 * rather than reducing the minimum voiced-ratio requirement.
 */
export function canUseRecoveredPitch(
  primary: WordPitchAnalysis,
  candidate: WordPitchAnalysis,
): boolean {
  if (
    primary.syllables.length !== candidate.syllables.length ||
    primary.status === "analyzed"
  ) {
    return false;
  }

  let recovered = 0;
  for (let index = 0; index < primary.syllables.length; index += 1) {
    const before = primary.syllables[index]!;
    const after = candidate.syllables[index]!;

    if (before.syllableIndex !== after.syllableIndex) return false;

    if (before.status === "analyzed") {
      // Keep every already-accepted tone's F0 within 3 semitones.
      if (
        after.status !== "analyzed" ||
        before.medianFrequencyHz === null ||
        after.medianFrequencyHz === null ||
        Math.abs(12 * Math.log2(after.medianFrequencyHz / before.medianFrequencyHz)) > 3
      ) {
        return false;
      }
    } else if (after.status === "analyzed") {
      if (!recoveredContourHasEvidence(after)) return false;
      recovered += 1;
    }
  }

  return recovered > 0;
}

function recoveredContourHasEvidence(contour: SyllablePitchContour): boolean {
  const points = contour.points;

  // Independent of the domain's ≥5 frames and ≥35% voiced requirements,
  // rescue additionally requires a time-distributed, coherent F0 sequence.
  if (
    points.length < 8 ||
    contour.voicedFrameCount < 8 ||
    contour.voicedRatio < 0.35 ||
    contour.medianFrequencyHz === null ||
    points[points.length - 1]!.timeSeconds - points[0]!.timeSeconds < 0.08
  ) {
    return false;
  }

  for (let index = 1; index < points.length; index += 1) {
    const earlier = points[index - 1]!;
    const later = points[index]!;
    const gap = later.timeSeconds - earlier.timeSeconds;
    const jump = Math.abs(12 * Math.log2(later.frequencyHz / earlier.frequencyHz));

    if (gap <= 0 || gap > 0.15 || jump > 5.5) return false;
  }

  return true;
}

/**
 * Ordinary conservative YIN remains the default. Only when its F0 data are
 * insufficient, a second pass tries a wider cumulative-difference cutoff
 * (0.50 instead of 0.35). The scorer and required voiced ratios are unchanged.
 */
export function analyzePitchWithRecovery(
  waveform: Float32Array,
  alignments: readonly SyllableAlignment[],
  sampleRate = 16_000,
): WordPitchAnalysis {
  const primary = analyzeSyllablePitch(
    detectPitch(waveform, sampleRate),
    alignments,
  );

  if (primary.status === "analyzed") return primary;

  const recovery = analyzeSyllablePitch(
    detectPitch(waveform, sampleRate, { fallbackThreshold: 0.5 }),
    alignments,
  );

  return canUseRecoveredPitch(primary, recovery) ? recovery : primary;
}
