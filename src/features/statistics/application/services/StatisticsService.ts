import type { LearningRecordService } from "../../../learning/application/services/LearningRecordService";
import type { FlashcardService } from "../../../flashcards/application/services/FlashcardService";

import { aggregateLearningRecords } from "../../domain/aggregations/aggregateLearningRecords";
import { aggregateFlashcardStatistics } from "../../domain/aggregations/aggregateFlashcardStatistics";
import type { StatisticsDashboardData } from "../types/statisticsDashboardData";
import { resolveStatisticsItemDisplay } from "../resolvers/resolveStatisticsItemDisplay";

interface StatisticsServiceDependencies {
  readonly getCurrentDate?: () => Date;
}

export class StatisticsService {
  private readonly learningRecordService: Pick<
    LearningRecordService,
    "getAllRecords"
  >;

  private readonly flashcardService: Pick<FlashcardService, "getAll">;
  private readonly getCurrentDate: () => Date;

  constructor(
    learningRecordService: Pick<LearningRecordService, "getAllRecords">,
    flashcardService: Pick<FlashcardService, "getAll">,
    dependencies: StatisticsServiceDependencies = {},
  ) {
    this.learningRecordService = learningRecordService;
    this.flashcardService = flashcardService;
    this.getCurrentDate = dependencies.getCurrentDate ?? (() => new Date());
  }

  async getStatistics(): Promise<StatisticsDashboardData> {
    const [records, flashcards] = await Promise.all([
      this.learningRecordService.getAllRecords(),
      this.flashcardService.getAll(),
    ]);

    const statistics = aggregateLearningRecords(records);
    const flashcardStatistics = aggregateFlashcardStatistics(
      flashcards,
      records,
      this.getCurrentDate(),
    );

    return {
      ...statistics,
      items: statistics.items.map((item) => ({
        ...item,
        display: resolveStatisticsItemDisplay(item.item),
      })),
      flashcards: flashcardStatistics,
    };
  }
}
