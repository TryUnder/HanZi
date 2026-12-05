import { describe, expect, it } from "vitest";

import { assessAudioQuality } from "./audioQualityService";

describe("assessAudioQuality", () => {
  it("accepts a voiced signal with sufficient duration and headroom", () => {
    const samples = Float32Array.from({ length: 16_000 }, (_, index) =>
      0.2 * Math.sin((2 * Math.PI * 180 * index) / 16_000),
    );
    expect(assessAudioQuality(samples, 1).status).toBe("usable");
  });

  it("flags a low level before model normalization", () => {
    expect(assessAudioQuality(new Float32Array(16_000).fill(0.001), 1).issues)
      .toContain("too-quiet");
  });

  it("flags sustained clipping", () => {
    expect(assessAudioQuality(new Float32Array(16_000).fill(1), 1).issues)
      .toContain("clipped");
  });

  it("distinguishes silence from a tone mismatch", () => {
    expect(assessAudioQuality(new Float32Array(16_000), 1).issues)
      .toContain("no-voice");
  });

  it("rejects recordings shorter than the minimum duration", () => {
    expect(assessAudioQuality(new Float32Array(1_000).fill(0.1), 0.06).issues)
      .toContain("too-short");
  });
});
