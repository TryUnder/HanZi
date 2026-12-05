import type { DailyStudyPlanSnapshot } from "../../domain/types/dailyStudyPlan";

export interface DailyStudyPlanRepository {
  load(): DailyStudyPlanSnapshot | null;
  save(snapshot: DailyStudyPlanSnapshot): void;
  clear(): void;
}
