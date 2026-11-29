import { StatisticsService } from "../../features/statistics/application/services/StatisticsService";

import { flashcardService } from "./flashcardService";
import { learningRecordService } from "./learningRecordService";

export const statisticsService = new StatisticsService(learningRecordService, {
  getAll: async () => {
    const service = await flashcardService;
    return service.getAll();
  },
});
