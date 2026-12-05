import type { LearningExerciseType } from "../../../learning/domain/types/learningSession";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { LessonActivityType } from "../../../course/domain/types/lesson";

export type StudyPlanPriority = 1 | 2 | 3 | 4;

export interface StudyPlanItemDisplay {
  readonly simplified: string;
  readonly pinyin: string;
  readonly meaning: string;
}

export type SupportedCourseActivityType = Extract<
  LessonActivityType,
  "vocabulary" | "writing" | "writing-memory"
>;

export type SupportedCourseExerciseType = Extract<
  LearningExerciseType,
  "vocabulary-recognition" | "writing-practice" | "memory-writing"
>;

interface StudyPlanTaskBase {
  readonly id: string;
  readonly priority: StudyPlanPriority;
  readonly title: string;
  readonly description: string;
  readonly estimatedMinutes: number;
  readonly route: string;
}

export interface DueFlashcardsStudyPlanTask extends StudyPlanTaskBase {
  readonly kind: "due-flashcards";
  readonly priority: 1;
  readonly flashcardIds: readonly string[];
  readonly items: readonly LearningItemReference[];
}

export interface NeedsPracticeStudyPlanTask extends StudyPlanTaskBase {
  readonly kind: "needs-practice-item";
  readonly priority: 2;
  readonly item: LearningItemReference;
  readonly lastAttemptAt: string | null;
}

export interface CourseExerciseStudyPlanTask extends StudyPlanTaskBase {
  readonly kind: "course-exercise";
  readonly priority: 3;
  readonly courseId: string;
  readonly lessonId: string;
  readonly activityId: string;
  readonly activityType: SupportedCourseActivityType;
  readonly exerciseType: SupportedCourseExerciseType;
}

export interface DifficultyPracticeCourseContext {
  readonly courseId: string;
  readonly lessonId: string;
  readonly activityId: string;
}

export interface DifficultyPracticeStudyPlanTask extends StudyPlanTaskBase {
  readonly kind: "difficulty-practice";
  readonly priority: 4;
  readonly item: LearningItemReference;
  readonly difficultyRate: number;
  readonly attemptCount: number;
  readonly courseContext?: DifficultyPracticeCourseContext;
}

export type StudyPlanTask =
  | DueFlashcardsStudyPlanTask
  | NeedsPracticeStudyPlanTask
  | CourseExerciseStudyPlanTask
  | DifficultyPracticeStudyPlanTask;

export interface DailyStudyPlanSnapshot {
  readonly version: 1;
  readonly dateKey: string;
  readonly generatedAt: string;
  readonly tasks: readonly StudyPlanTask[];
}

export type DailyStudyPlanTaskView = StudyPlanTask & {
  readonly isCompleted: boolean;
  readonly completionSessionId: string | null;
};

export interface DailyStudyPlan {
  readonly dateKey: string;
  readonly generatedAt: string;
  readonly tasks: readonly DailyStudyPlanTaskView[];
  readonly totalEstimatedMinutes: number;
  readonly remainingEstimatedMinutes: number;
  readonly completedCount: number;
  readonly totalCount: number;
}
