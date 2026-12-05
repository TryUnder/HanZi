import type { MandarinTone } from "../models/pronunciationSyllable";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";

export type PronunciationTargetSource =
  | "learning-list"
  | "course-lesson"
  | "library-vocabulary"
  | "library-character"
  | "custom";

export type PronunciationWorkflowStatus =
  | "idle"
  | "loading"
  | "recording"
  | "processing"
  | "success"
  | "warning"
  | "error";

export interface PronunciationCourseContext {
  readonly courseId: string;
  readonly lessonId: string;
  readonly lessonTitle: string;
  readonly lessonOrder: number;
}

export interface PronunciationTarget {
  readonly id: string;
  readonly source: PronunciationTargetSource;
  readonly itemReference: LearningItemReference | null;
  readonly simplified: string;
  readonly pinyinDisplay: string;
  readonly numberedPinyin: string;
  readonly meaning: string;
  readonly hskLevel: number | null;
  readonly audioUrl: string | null;
  readonly expectedTones: readonly MandarinTone[];
  readonly courseContext?: PronunciationCourseContext;
}
