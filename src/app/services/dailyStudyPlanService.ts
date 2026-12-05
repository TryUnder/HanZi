import { DailyStudyPlanService } from "../../features/dashboard/application/services/DailyStudyPlanService";
import { LocalStorageDailyStudyPlanRepository } from "../../features/dashboard/infrastructure/storage/localStorageDailyStudyPlanRepository";
import {
  getAllCourses,
  getLessonsByCourseId,
} from "../../features/course/repositories/courseRepository";
import { resolveStatisticsItemDisplay } from "../../features/statistics/application/resolvers/resolveStatisticsItemDisplay";
import { flashcardService } from "./flashcardService";
import { learningRecordService } from "./learningRecordService";
import { learningSessionService } from "./learningSessionService";
import { statisticsService } from "./statisticsService";

const dailyStudyPlanRepository = new LocalStorageDailyStudyPlanRepository();

export const dailyStudyPlanService = new DailyStudyPlanService(
  {
    getAll: async () => {
      const service = await flashcardService;
      return service.getAll();
    },
  },
  learningRecordService,
  learningSessionService,
  statisticsService,
  {
    getAllCourses,
    getLessonsByCourseId,
  },
  dailyStudyPlanRepository,
  {
    resolveItemDisplay: resolveStatisticsItemDisplay,
  },
);
