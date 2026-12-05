import type { AudioQualityReport, AudioQualityIssue } from "../models/audioQuality";

const MINIMUM_DURATION_SECONDS = 0.25;
const MINIMUM_RMS = 0.005;
const CLIPPING_PEAK = 0.999;
const MAXIMUM_CLIPPED_SAMPLE_RATIO = 0.01;

/**
 * Checks measurable waveform problems before model normalization changes its level.
 * This cannot identify background noise, room echo, or audio played by another device.
 */
export function assessAudioQuality(
  samples: Float32Array,
  durationSeconds: number,
): AudioQualityReport {
  const issues: AudioQualityIssue[] = [];

  if (!Number.isFinite(durationSeconds) || durationSeconds < MINIMUM_DURATION_SECONDS) {
    issues.push("too-short");
  }

  if (samples.length === 0 || samples.every((sample) => sample === 0)) {
    issues.push("no-voice");
    return { status: "retry", issues };
  }

  let sumSquares = 0;
  let clippedSamples = 0;

  for (const sample of samples) {
    if (!Number.isFinite(sample)) {
      issues.push("no-voice");
      return { status: "retry", issues };
    }
    sumSquares += sample * sample;
    if (Math.abs(sample) >= CLIPPING_PEAK) clippedSamples += 1;
  }

  const rms = Math.sqrt(sumSquares / samples.length);
  if (rms < MINIMUM_RMS) issues.push("too-quiet");
  if (clippedSamples / samples.length > MAXIMUM_CLIPPED_SAMPLE_RATIO) {
    issues.push("clipped");
  }

  return { status: issues.length === 0 ? "usable" : "retry", issues };
}

export function describeAudioQualityIssues(issues: readonly AudioQualityIssue[]): string {
  const descriptions: Record<AudioQualityIssue, string> = {
    "too-quiet": "The recording level is too low.",
    clipped: "The recording is distorted or clipping.",
    "too-short": "The recording is too short.",
    "no-voice": "No usable voiced audio was detected.",
  };

  return issues.map((issue) => descriptions[issue]).join(" ");
}
