import type { UserSettingsObject } from "../../../settings/domain/types/userSettings";

export const DEFAULT_FLASHCARDS_DAILY_NEW_LIMIT = 2;
export const MAX_FLASHCARDS_DAILY_NEW_LIMIT = 50;

export function getFlashcardsDailyNewLimit(
  settings: UserSettingsObject,
): number {
  const value = settings.flashcardsDailyNewLimit;

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MAX_FLASHCARDS_DAILY_NEW_LIMIT
  ) {
    return DEFAULT_FLASHCARDS_DAILY_NEW_LIMIT;
  }

  return value;
}
