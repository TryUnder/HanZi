import { getAllCourses, getLessonsByCourseId } from "../../../course/repositories/courseRepository";
import { resolveLessonItems } from "../../../course/application/services/lessonContentService";
import type { LearningItemReference } from "../../../learning/domain/types/learningItem";
import type {
  LearningRecord,
  LearningStatus,
} from "../../../learning/domain/types/learningRecord";
import { getLatestLearningStatuses } from "../../../learning/domain/rules/getLatestLearningStatuses";
import { resolveLearningItemDisplay } from "../../../library/application/resolvers/resolveLearningItemDisplay";
import { characters } from "../../../library/data/characters";
import { getAllVocabulary } from "../../../library/data/vocabularyLearningRepository";
import { createVocabularyDisplay } from "../../../library/domain/vocabulary/vocabularyDisplay";
import type { MandarinTone } from "../../domain/models/pronunciationSyllable";
import type { PronunciationTarget } from "../../domain/models/pronunciationPractice";
import { parsePinyin } from "../../domain/services/pinyinParser";
import { toNumberedPinyin } from "../../domain/services/pinyinToneMarks";
import { realizeWordPronunciation } from "../../domain/services/toneRealizationService";

export interface PronunciationTargetsCollection {
  readonly learningListTargets: readonly PronunciationTarget[];
  readonly courseTargets: readonly PronunciationTarget[];
  readonly characterTargets: readonly PronunciationTarget[];
  readonly vocabularyTargets: readonly PronunciationTarget[];
}

export function extractExpectedTones(
  word: string,
  numberedPinyin: string,
): readonly MandarinTone[] {
  const realized = realizeWordPronunciation(word, numberedPinyin);

  if (realized.success) {
    return realized.syllables.map((syllable) => syllable.surfaceTone);
  }

  const parsed = parsePinyin(numberedPinyin);

  if (parsed.success) {
    return parsed.syllables.map((syllable) => syllable.lexicalTone);
  }

  return [];
}

export function createCustomPronunciationTarget(
  word: string,
  pinyin: string,
): PronunciationTarget {
  const cleanWord = word.trim();
  const cleanPinyin = pinyin.trim();
  const numberedPinyin = toNumberedPinyin(cleanPinyin);

  return {
    id: `custom:${cleanWord}:${numberedPinyin}`,
    source: "custom",
    itemReference: null,
    simplified: cleanWord,
    pinyinDisplay: cleanPinyin || numberedPinyin,
    numberedPinyin,
    meaning: "Custom pronunciation practice",
    hskLevel: null,
    audioUrl: null,
    expectedTones: extractExpectedTones(cleanWord, numberedPinyin),
  };
}

export function createTargetFromItemReference(
  item: LearningItemReference,
  source: PronunciationTarget["source"],
  courseContext?: PronunciationTarget["courseContext"],
): PronunciationTarget | null {
  const resolved = resolveLearningItemDisplay(item);

  if (!resolved) {
    return null;
  }

  if (resolved.kind === "character") {
    const numberedPinyin = toNumberedPinyin(resolved.data.pinyin);
    return {
      id: `${source}:character:${resolved.data.id}`,
      source,
      itemReference: item,
      simplified: resolved.data.simplified,
      pinyinDisplay: resolved.data.pinyin,
      numberedPinyin,
      meaning: resolved.data.meaning,
      hskLevel: resolved.data.hskLevel,
      audioUrl: resolved.data.audioUrl ?? null,
      expectedTones: [resolved.data.tone],
      ...(courseContext ? { courseContext } : {}),
    };
  }

  const primaryReading = resolved.data.readings[0];
  const pinyinDisplay = primaryReading?.pinyin ?? "";
  const numberedPinyin = toNumberedPinyin(pinyinDisplay);

  return {
    id: `${source}:vocabulary:${resolved.data.id}${courseContext ? `:${courseContext.lessonId}` : ""}`,
    source,
    itemReference: item,
    simplified: resolved.data.simplified,
    pinyinDisplay,
    numberedPinyin,
    meaning:
      resolved.data.meanings.join("; ") ||
      primaryReading?.definitions[0] ||
      "Vocabulary entry",
    hskLevel: resolved.data.hskLevels[0] ?? null,
    audioUrl: resolved.data.audioUrl,
    expectedTones: extractExpectedTones(
      resolved.data.simplified,
      numberedPinyin,
    ),
    ...(courseContext ? { courseContext } : {}),
  };
}

export function buildPronunciationTargets(
  records: readonly LearningRecord[],
): PronunciationTargetsCollection {
  const latestStatuses = getLatestLearningStatuses(records);

  const statusOrder: Record<LearningStatus, number> = {
    "needs-practice": 0,
    learning: 1,
    known: 2,
    "not-learning": 3,
  };

  const learningListTargets = Array.from(latestStatuses.values())
    .filter(
      (record) =>
        record.status === "needs-practice" || record.status === "learning",
    )
    .sort(
      (first, second) =>
        statusOrder[first.status] - statusOrder[second.status] ||
        Date.parse(second.occurredAt) - Date.parse(first.occurredAt),
    )
    .flatMap((record) => {
      const target = createTargetFromItemReference(record.item, "learning-list");
      return target ? [target] : [];
    });

  const courseTargets: PronunciationTarget[] = [];

  for (const course of getAllCourses()) {
    const lessons = getLessonsByCourseId(course.id);

    for (const lesson of lessons) {
      const resolved = resolveLessonItems(lesson.items);
      for (const entry of resolved.items) {
        const target = createTargetFromItemReference(
          entry.reference,
          "course-lesson",
          {
            courseId: course.id,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            lessonOrder: lesson.order,
          },
        );
        if (target) {
          courseTargets.push(target);
        }
      }
    }
  }

  const characterTargets = characters.map((character) => {
    const numberedPinyin = toNumberedPinyin(character.pinyin);
    return {
      id: `library-character:character:${character.id}`,
      source: "library-character" as const,
      itemReference: { kind: "character" as const, id: character.id },
      simplified: character.simplified,
      pinyinDisplay: character.pinyin,
      numberedPinyin,
      meaning: character.meaning,
      hskLevel: character.hskLevel,
      audioUrl: character.audioUrl ?? null,
      expectedTones: [character.tone],
    };
  });

  const vocabularyTargets = getAllVocabulary()
    .filter((entry) => entry.hskLevels.length > 0 || entry.audioUrl !== null)
    .map((entry) => {
      const display = createVocabularyDisplay(entry);
      const primaryReading = display.readings[0];
      const pinyinDisplay = primaryReading?.pinyin ?? "";
      const numberedPinyin = toNumberedPinyin(pinyinDisplay);

      return {
        id: `library-vocabulary:vocabulary:${entry.id}`,
        source: "library-vocabulary" as const,
        itemReference: { kind: "vocabulary" as const, id: entry.id },
        simplified: entry.simplified,
        pinyinDisplay,
        numberedPinyin,
        meaning:
          display.meanings.join("; ") ||
          primaryReading?.definitions[0] ||
          "Vocabulary entry",
        hskLevel: entry.hskLevels[0] ?? null,
        audioUrl: entry.audioUrl,
        expectedTones: extractExpectedTones(entry.simplified, numberedPinyin),
      };
    });

  return {
    learningListTargets,
    courseTargets,
    characterTargets,
    vocabularyTargets,
  };
}

export function resolveInitialPronunciationTarget(
  itemParam: string | null,
  courseIdParam: string | null,
  lessonIdParam: string | null,
  collection: PronunciationTargetsCollection,
): PronunciationTarget | null {
  if (itemParam) {
    const [kind, ...idParts] = itemParam.split(":");
    const id = idParts.join(":");

    if ((kind === "character" || kind === "vocabulary") && id.trim()) {
      const reference: LearningItemReference = { kind, id };

      if (courseIdParam && lessonIdParam) {
        const courseMatch = collection.courseTargets.find(
          (target) =>
            target.itemReference?.kind === kind &&
            target.itemReference.id === id &&
            target.courseContext?.courseId === courseIdParam &&
            target.courseContext.lessonId === lessonIdParam,
        );
        if (courseMatch) {
          return courseMatch;
        }
      }

      const directTarget = createTargetFromItemReference(
        reference,
        kind === "character" ? "library-character" : "library-vocabulary",
      );
      if (directTarget) {
        return directTarget;
      }
    }
  }

  return (
    collection.learningListTargets[0] ??
    collection.courseTargets[0] ??
    collection.characterTargets[0] ??
    collection.vocabularyTargets[0] ??
    null
  );
}
