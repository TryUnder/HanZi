import { FlashcardService } from "../../features/flashcards/application/services/FlashcardService";
import type { FlashcardRepository } from "../../features/flashcards/application/ports/flashcardRepository";
import type { FlashcardScheduler } from "../../features/flashcards/domain/ports/flashcardScheduler";
import type { LearningRecordService } from "../../features/learning/application/services/LearningRecordService";
import { SupabaseFlashcardRepository } from "../../features/flashcards/infrastructure/supabase/supabaseFlashcardRepository";
import { FsrsFlashcardScheduler } from "../../features/flashcards/infrastructure/scheduler/fsrsFlashcardScheduler";
import { learningRecordService } from "./learningRecordService";
import { supabase } from "../../services/supabase/supabaseClient";

type FlashcardAttemptFactory = Pick<LearningRecordService, "createAttempt">;

export function createFlashcardService(
  repository: FlashcardRepository,
  scheduler: FlashcardScheduler,
  recordService: FlashcardAttemptFactory,
): FlashcardService {
  return new FlashcardService(repository, scheduler, recordService);
}

const flashcardRepository = new SupabaseFlashcardRepository(supabase);

export const flashcardService: Promise<FlashcardService> =
  FsrsFlashcardScheduler.create().then((scheduler) =>
    createFlashcardService(
      flashcardRepository,
      scheduler,
      learningRecordService,
    ),
  );
