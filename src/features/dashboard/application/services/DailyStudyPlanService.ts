import type { Course } from "../../../course/domain/types/course";
import type { Lesson } from "../../../course/domain/types/lesson";
import type { FlashcardService } from "../../../flashcards/application/services/FlashcardService";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type { LearningRecordService } from "../../../learning/application/services/LearningRecordService";
import type { LearningSessionService } from "../../../learning/application/services/LearningSessionService";
import { resolveStatisticsItemDisplay } from "../../../statistics/application/resolvers/resolveStatisticsItemDisplay";
import type { StatisticsService } from "../../../statistics/application/services/StatisticsService";
import { getLocalDateKey } from "../../domain/rules/dailyStudyPlanDate";
import { evaluateDailyStudyPlan } from "../../domain/rules/evaluateDailyStudyPlanCompletion";
import { generateDailyStudyPlanSnapshot } from "../../domain/rules/generateDailyStudyPlan";
import type {
  DailyStudyPlan,
  DailyStudyPlanSnapshot,
  StudyPlanItemDisplay,
} from "../../domain/types/dailyStudyPlan";
import type { DailyStudyPlanRepository } from "../ports/dailyStudyPlanRepository";

export interface CourseCatalogProvider {
  getAllCourses(): readonly Course[];
  getLessonsByCourseId(courseId: string): readonly Lesson[];
}

export interface DailyStudyPlanServiceDependencies {
  readonly getCurrentDate?: () => Date;
  readonly resolveItemDisplay?: (
    item: LearningItemReference,
  ) => StudyPlanItemDisplay;
}

export class DailyStudyPlanService {
  private readonly flashcardService: Pick<FlashcardService, "getAll">;
  private readonly learningRecordService: Pick<
    LearningRecordService,
    "getAllRecords"
  >;
  private readonly learningSessionService: Pick<
    LearningSessionService,
    "getAllSessions"
  >;
  private readonly statisticsService: Pick<StatisticsService, "getStatistics">;
  private readonly courseCatalog: CourseCatalogProvider;
  private readonly repository: DailyStudyPlanRepository;
  private readonly getCurrentDate: () => Date;
  private readonly resolveItemDisplay: (
    item: LearningItemReference,
  ) => StudyPlanItemDisplay;

  constructor(
    flashcardService: Pick<FlashcardService, "getAll">,
    learningRecordService: Pick<LearningRecordService, "getAllRecords">,
    learningSessionService: Pick<LearningSessionService, "getAllSessions">,
    statisticsService: Pick<StatisticsService, "getStatistics">,
    courseCatalog: CourseCatalogProvider,
    repository: DailyStudyPlanRepository,
    dependencies: DailyStudyPlanServiceDependencies = {},
  ) {
    this.flashcardService = flashcardService;
    this.learningRecordService = learningRecordService;
    this.learningSessionService = learningSessionService;
    this.statisticsService = statisticsService;
    this.courseCatalog = courseCatalog;
    this.repository = repository;
    this.getCurrentDate = dependencies.getCurrentDate ?? (() => new Date());
    this.resolveItemDisplay =
      dependencies.resolveItemDisplay ?? resolveStatisticsItemDisplay;
  }

  async getTodayStudyPlan(): Promise<DailyStudyPlan> {
    const now = this.getCurrentDate();
    const todayDateKey = getLocalDateKey(now);

    const [flashcards, records, sessions, statistics] = await Promise.all([
      this.flashcardService.getAll(),
      this.learningRecordService.getAllRecords(),
      this.learningSessionService.getAllSessions(),
      this.statisticsService.getStatistics(),
    ]);

    const storedSnapshot = this.repository.load();
    let activeSnapshot: DailyStudyPlanSnapshot;

    if (
      storedSnapshot !== null &&
      storedSnapshot.dateKey === todayDateKey &&
      storedSnapshot.tasks.length > 0
    ) {
      activeSnapshot = storedSnapshot;
    } else {
      const generated = generateDailyStudyPlanSnapshot({
        flashcards,
        records,
        sessions,
        statistics,
        courses: this.courseCatalog.getAllCourses(),
        getLessonsByCourseId: (courseId) =>
          this.courseCatalog.getLessonsByCourseId(courseId),
        resolveItemDisplay: this.resolveItemDisplay,
        now,
      });

      if (
        storedSnapshot !== null &&
        storedSnapshot.dateKey === todayDateKey &&
        generated.tasks.length === 0
      ) {
        activeSnapshot = storedSnapshot;
      } else {
        activeSnapshot = generated;
        this.repository.save(activeSnapshot);
      }
    }

    return evaluateDailyStudyPlan(activeSnapshot, {
      sessions,
      records,
    });
  }
}
