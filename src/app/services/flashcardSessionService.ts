import { FlashcardSessionService } from "../../features/flashcards/application/services/FlashcardSessionService";

import { flashcardService } from "./flashcardService";
import { learningRecordService } from "./learningRecordService";
import { learningSessionService } from "./learningSessionService";
import { userSettingsService } from "./userSettingsService";

export const flashcardSessionService: Promise<FlashcardSessionService> =
  flashcardService.then(
    (service) =>
      new FlashcardSessionService(
        service,
        learningRecordService,
        learningSessionService,
        userSettingsService,
      ),
  );
