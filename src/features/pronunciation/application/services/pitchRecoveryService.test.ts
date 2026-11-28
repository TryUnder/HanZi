import { describe, expect, it } from "vitest";
import {
  analyzePitchWithRecovery,
  canUseRecoveredPitch,
} from "./pitchRecoveryService";
import type {
  SyllablePitchContour,
  WordPitchAnalysis,
} from "../../domain/models/syllablePitchContour";
import type { SyllableAlignment } from "../../domain/models/syllableAlignment";

function contour(
  syllableIndex: number,
  frequencies: readonly number[],
  options: { status?: "analyzed" | "insufficient-data"; ratio?: number; start?: number } = {},
): SyllablePitchContour {
  const start = options.start ?? syllableIndex * 0.5;
  const status = options.status ?? "analyzed";
  const sorted = [...frequencies].sort((a,b)=>a-b);
  return {
    syllableIndex,
    startSeconds: start,
    endSeconds: start + 0.35,
    durationSeconds: 0.35,
    status,
    points: status === "analyzed"
      ? frequencies.map((frequencyHz, i) => ({
          timeSeconds: start + 0.03 + i*0.02,
          relativePosition: (0.03+i*0.02)/0.35,
          frequencyHz,
          semitonesFromReference: 12*Math.log2(frequencyHz/200),
          clarity: 0.85,
        }))
      : [],
    voicedFrameCount: frequencies.length,
    availableFrameCount: 30,
    voicedRatio: options.ratio ?? (frequencies.length/30),
    medianFrequencyHz: frequencies.length
      ? sorted[Math.floor(sorted.length/2)]!
      : null,
    minimumFrequencyHz: frequencies.length ? Math.min(...frequencies) : null,
    maximumFrequencyHz: frequencies.length ? Math.max(...frequencies) : null,
  };
}
function word(syllables: readonly SyllablePitchContour[]): WordPitchAnalysis {
  return {
    status: syllables.every(s => s.status === "analyzed")
      ? "analyzed" : "insufficient-data",
    referenceFrequencyHz: 180,
    syllables,
  };
}
const ni=contour(0,[201,201,202,204,205,209,211,213,218,220,225,230],{ratio:.5});
const haoMissing=contour(1,[],{status:"insufficient-data",ratio:0,start:.5});
const haoGood=contour(1,[144,143,143,143,143,175,176,177,178,178,176],{ratio:11/30,start:.5});
describe("conservative YIN recovery gate",()=>{
  it("uses a sufficiently supported and coherent rising-falling / dipping real-world-like contour",()=>{
    expect(canUseRecoveredPitch(word([ni,haoMissing]),word([ni,haoGood]))).toBe(true);
  });
  it("keeps insufficient data if fewer than eight voiced frames were recovered",()=>{
    const sparse=contour(1,[144,143,143,175,176,178,178],{ratio:.4,start:.5});
    expect(canUseRecoveredPitch(word([ni,haoMissing]),word([ni,sparse]))).toBe(false);
  });
  it("rejects octave jumps even if all frames appear voiced",()=>{
    const octave=contour(1,[144,143,143,72,72,176,178,178,176,178,176],{ratio:.4,start:.5});
    expect(canUseRecoveredPitch(word([ni,haoMissing]),word([ni,octave]))).toBe(false);
  });
  it("does not replace a previously accepted F0 with a shifted octave",()=>{
    const niWrong=contour(0,[100,100,101,103,103,105,107,108,109,110,112,115],{ratio:.5});
    expect(canUseRecoveredPitch(word([ni,haoMissing]),word([niWrong,haoGood]))).toBe(false);
  });
  it("does not rerun or substitute an already fully analyzed word",()=>{
    expect(canUseRecoveredPitch(word([ni,haoGood]),word([ni,haoGood]))).toBe(false);
  });
  it("preserves insufficient-data for silence instead of creating scores",()=>{
    const alignment:SyllableAlignment={
      syllableIndex:0,startSeconds:0,endSeconds:.3,durationSeconds:.3,
      confidence:.9,alignedFrames:30,
      finalAlignment:{startSeconds:0,endSeconds:.3,durationSeconds:.3,confidence:.9,alignedFrames:30,firstPhoneIndex:0,lastPhoneIndex:0},
    };
    const silence=analyzePitchWithRecovery(new Float32Array(16_000),[alignment]);
    expect(silence.status).toBe("insufficient-data");
    expect(silence.syllables[0]!.points).toHaveLength(0);
  });
});
