import { describe, expect, it, vi } from "vitest";

import {
  toggleOrSpeakChineseUtterance,
  type SpeechSynthesisLike,
} from "./audioPlaybackController";
import type { PitchNormalizationResult } from "./pitchNormalization";
import { assessTone } from "./toneAssessment";

describe("audioPlaybackController", () => {
  it("falls back to zh-CN SpeechSynthesisUtterance and toggles pause/resume", () => {
    class MockUtterance {
      text: string;
      lang = "";
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onpause: (() => void) | null = null;
      onresume: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;

      constructor(text: string) {
        this.text = text;
      }
    }

    const zhVoice = { lang: "zh-CN", name: "Chinese" } as SpeechSynthesisVoice;
    const speech: SpeechSynthesisLike = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [zhVoice],
      speak: vi.fn(() => {
        speech.speaking = true;
      }),
      pause: vi.fn(() => {
        speech.paused = true;
      }),
      resume: vi.fn(() => {
        speech.paused = false;
      }),
      cancel: vi.fn(),
    };

    const utterance = toggleOrSpeakChineseUtterance(
      speech,
      MockUtterance as unknown as typeof SpeechSynthesisUtterance,
      null,
      "你好",
      {
        onStart: vi.fn(),
        onPause: vi.fn(),
        onResume: vi.fn(),
        onEnd: vi.fn(),
        onError: vi.fn(),
      },
    );

    expect(utterance).not.toBeNull();
    expect((utterance as unknown as MockUtterance).lang).toBe("zh-CN");
    expect((utterance as unknown as MockUtterance).voice).toBe(zhVoice);
    expect(speech.speak).toHaveBeenCalledTimes(1);

    // Pause active utterance
    toggleOrSpeakChineseUtterance(
      speech,
      MockUtterance as unknown as typeof SpeechSynthesisUtterance,
      utterance,
      "你好",
      {
        onStart: vi.fn(),
        onPause: vi.fn(),
        onResume: vi.fn(),
        onEnd: vi.fn(),
        onError: vi.fn(),
      },
    );
    expect(speech.pause).toHaveBeenCalledTimes(1);

    // Resume paused utterance
    toggleOrSpeakChineseUtterance(
      speech,
      MockUtterance as unknown as typeof SpeechSynthesisUtterance,
      utterance,
      "你好",
      {
        onStart: vi.fn(),
        onPause: vi.fn(),
        onResume: vi.fn(),
        onEnd: vi.fn(),
        onError: vi.fn(),
      },
    );
    expect(speech.resume).toHaveBeenCalledTimes(1);
  });
});

describe("assessTone anti-false-positive guards", () => {
  it("classifies narrow semitone jitter (< 1.2 st) as ambiguous Tone 1/5 instead of Tone 2/3/4", () => {
    // 140 Hz -> 141 Hz stretched to 0..1 would look like Tone 2 without the semitone excursion guard.
    const contour: PitchNormalizationResult = {
      points: Array.from({ length: 40 }, (_, index) => ({
        time: index * 0.02,
        normalizedPitch: index / 39,
        frequency: 140 + (index / 39) * 1,
        clarity: 0.9,
      })),
      minFrequency: 140,
      maxFrequency: 141,
      duration: 0.78,
    };

    const result = assessTone(contour);

    expect(result.status).toBe("ambiguous");
    expect(result.matchedTone).toBeNull();
    expect(result.candidates.map((c) => c.tone)).toEqual([1, 5]);
  });

  it("returns insufficient-data when average clarity is too low", () => {
    const noisyContour: PitchNormalizationResult = {
      points: Array.from({ length: 40 }, (_, index) => ({
        time: index * 0.02,
        normalizedPitch: 0.85 - (index / 39) * 0.7,
        frequency: 200 - (index / 39) * 60,
        clarity: 0.2,
      })),
      minFrequency: 140,
      maxFrequency: 200,
      duration: 0.78,
    };

    const result = assessTone(noisyContour);

    expect(result.status).toBe("insufficient-data");
    expect(result.matchedTone).toBeNull();
  });
});
