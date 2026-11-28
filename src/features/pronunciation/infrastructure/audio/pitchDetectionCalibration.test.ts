import { describe, expect, it } from "vitest";
import { detectPitch } from "./pitchDetectionService";

const sampleRate = 16_000;
const options = [
  ["standard", {}],
  ["bounded-recovery", { fallbackThreshold: 0.5 }],
] as const;

function deterministicNoise(length: number, amplitude = 1): Float32Array {
  const values = new Float32Array(length);
  let seed = 102132;
  for (let index = 0; index < length; index += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    values[index] = ((((seed >>> 0) / 4294967296) - 0.5) * 2) * amplitude;
  }
  return values;
}

function moderatelyNoisyVoicedSignal(): Float32Array {
  const waveform = deterministicNoise(sampleRate, 0.15);
  for (let index = 0; index < waveform.length; index += 1) {
    const time = index / sampleRate;
    waveform[index] = (waveform[index] ?? 0) +
      0.28 * Math.sin(2 * Math.PI * 180 * time) +
      0.15 * Math.sin(2 * Math.PI * 360 * time);
  }
  return waveform;
}

describe("YIN fallback noise calibration", () => {
  it.each(options)("tracks a moderately noisy 180 Hz voice in %s mode", (_, mode) => {
    const frames = detectPitch(moderatelyNoisyVoicedSignal(), sampleRate, mode);
    const voiced = frames.filter((frame) => frame.frequencyHz !== null);
    expect(voiced.length).toBeGreaterThan(frames.length * 0.8);
    const frequencies = voiced.map((frame) => frame.frequencyHz!).sort((a, b) => a - b);
    const median = frequencies[Math.floor(frequencies.length / 2)]!;
    expect(median).toBeGreaterThan(175);
    expect(median).toBeLessThan(185);
  });

  it.each(options)("does not mistake unvoiced random noise for F0 in %s mode", (_, mode) => {
    const frames = detectPitch(deterministicNoise(sampleRate, 0.5), sampleRate, mode);
    expect(frames.length).toBeGreaterThan(50);
    expect(frames.every((frame) => frame.frequencyHz === null)).toBe(true);
  });
});
