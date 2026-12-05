export type AudioQualityIssue = "too-quiet" | "clipped" | "too-short" | "no-voice";

export interface AudioQualityReport {
  readonly status: "usable" | "retry";
  readonly issues: readonly AudioQualityIssue[];
}
