import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { learningRecordService } from "../../../../app/services/learningRecordService";
import type {
  LearningRecord,
  SpeakingLearningAttempt,
} from "../../../learning/domain/types/learningRecord";
import {
  evaluatePronunciationPractice,
  recordPronunciationPracticeAttempt,
  type PronunciationEvaluationResult,
} from "../../application/services/pronunciationPracticeService";
import {
  buildPronunciationTargets,
  createCustomPronunciationTarget,
  resolveInitialPronunciationTarget,
  type PronunciationTargetsCollection,
} from "../../application/services/pronunciationTargetService";
import type {
  PronunciationTarget,
  PronunciationTargetSource,
  PronunciationWorkflowStatus,
} from "../../domain/models/pronunciationPractice";
import { usePronunciationRecorder } from "./usePronunciationRecorder";

const MAX_VISIBLE_TARGETS = 40;

export interface UsePronunciationLabOptions {
  readonly itemParam: string | null;
  readonly courseIdParam: string | null;
  readonly lessonIdParam: string | null;
}

export function usePronunciationLab({
  itemParam,
  courseIdParam,
  lessonIdParam,
}: UsePronunciationLabOptions) {
  const recorder = usePronunciationRecorder();

  const [records, setRecords] = useState<readonly LearningRecord[]>([]);
  const [isLoadingTargets, setIsLoadingTargets] = useState(true);
  const [targetsError, setTargetsError] = useState<string | null>(null);

  const [sourceTab, setSourceTab] =
    useState<PronunciationTargetSource>("course-lesson");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTarget, setSelectedTarget] =
    useState<PronunciationTarget | null>(null);

  const [customWord, setCustomWord] = useState("你好");
  const [customPinyin, setCustomPinyin] = useState("ni3 hao3");

  const [uploadedRecording, setUploadedRecording] = useState<Blob | null>(null);
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [evaluation, setEvaluation] =
    useState<PronunciationEvaluationResult | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const uploadedUrlRef = useRef<string | null>(null);
  const analysisRequestIdRef = useRef(0);

  useEffect(() => {
    let active = true;

    learningRecordService
      .getAllRecords()
      .then((loaded) => {
        if (!active) {
          return;
        }
        setRecords(loaded);
        setTargetsError(null);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setTargetsError(
          error instanceof Error
            ? error.message
            : "Could not load your learning records.",
        );
      })
      .finally(() => {
        if (active) {
          setIsLoadingTargets(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const targetsCollection: PronunciationTargetsCollection = useMemo(
    () => buildPronunciationTargets(records),
    [records],
  );

  // Initialize selected target once targets are ready or URL query params change.
  const initialResolvedTarget = useMemo(
    () =>
      resolveInitialPronunciationTarget(
        itemParam,
        courseIdParam,
        lessonIdParam,
        targetsCollection,
      ),
    [courseIdParam, itemParam, lessonIdParam, targetsCollection],
  );

  const activeTarget = useMemo(() => {
    if (sourceTab === "custom") {
      return createCustomPronunciationTarget(customWord, customPinyin);
    }

    return selectedTarget ?? initialResolvedTarget;
  }, [customPinyin, customWord, initialResolvedTarget, selectedTarget, sourceTab]);

  const visibleTargets = useMemo(() => {
    let list: readonly PronunciationTarget[];

    switch (sourceTab) {
      case "learning-list":
        list = targetsCollection.learningListTargets;
        break;
      case "course-lesson":
        list = targetsCollection.courseTargets;
        break;
      case "library-character":
        list = targetsCollection.characterTargets;
        break;
      case "library-vocabulary":
        list = targetsCollection.vocabularyTargets;
        break;
      case "custom":
        return [];
    }

    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = normalizedQuery
      ? list.filter(
          (target) =>
            target.simplified.toLowerCase().includes(normalizedQuery) ||
            target.pinyinDisplay.toLowerCase().includes(normalizedQuery) ||
            target.numberedPinyin.toLowerCase().includes(normalizedQuery) ||
            target.meaning.toLowerCase().includes(normalizedQuery),
        )
      : list;

    return filtered.slice(0, MAX_VISIBLE_TARGETS);
  }, [searchQuery, sourceTab, targetsCollection]);

  const recentAttempts = useMemo(() => {
    const speakingAttempts = records.filter(
      (record): record is SpeakingLearningAttempt =>
        record.recordType === "attempt" && record.activity === "speaking",
    );

    const sorted = [...speakingAttempts].sort(
      (first, second) =>
        Date.parse(second.occurredAt) - Date.parse(first.occurredAt),
    );

    if (activeTarget?.itemReference) {
      const ref = activeTarget.itemReference;
      const itemAttempts = sorted.filter(
        (attempt) =>
          attempt.item.kind === ref.kind && attempt.item.id === ref.id,
      );
      if (itemAttempts.length > 0) {
        return itemAttempts.slice(0, 5);
      }
    }

    return sorted.slice(0, 5);
  }, [activeTarget, records]);

  useEffect(() => {
    return () => {
      if (uploadedUrlRef.current) {
        URL.revokeObjectURL(uploadedUrlRef.current);
        uploadedUrlRef.current = null;
      }
    };
  }, []);

  const clearUploadedFile = useCallback(() => {
    if (uploadedUrlRef.current) {
      URL.revokeObjectURL(uploadedUrlRef.current);
      uploadedUrlRef.current = null;
    }

    setUploadedRecording(null);
    setUploadedAudioUrl(null);
    setUploadedFileName(null);
  }, []);

  const selectTarget = useCallback(
    (target: PronunciationTarget) => {
      analysisRequestIdRef.current += 1;
      setSelectedTarget(target);
      setSourceTab(target.source);
      setEvaluation(null);
      setSaveNotice(null);
      recorder.clearRecording();
      clearUploadedFile();
    },
    [clearUploadedFile, recorder],
  );

  const changeSourceTab = useCallback((nextTab: PronunciationTargetSource) => {
    setSourceTab(nextTab);
    setSearchQuery("");
  }, []);

  const handleStartRecording = useCallback(async () => {
    analysisRequestIdRef.current += 1;
    clearUploadedFile();
    setEvaluation(null);
    setSaveNotice(null);
    await recorder.startRecording();
  }, [clearUploadedFile, recorder]);

  const handleUploadFile = useCallback(
    (file: Blob, name: string) => {
      analysisRequestIdRef.current += 1;
      recorder.clearRecording();
      clearUploadedFile();

      const objectUrl = URL.createObjectURL(file);
      uploadedUrlRef.current = objectUrl;

      setUploadedRecording(file);
      setUploadedAudioUrl(objectUrl);
      setUploadedFileName(name);
      setEvaluation(null);
      setSaveNotice(null);
    },
    [clearUploadedFile, recorder],
  );

  const handleClearRecording = useCallback(() => {
    analysisRequestIdRef.current += 1;
    recorder.clearRecording();
    clearUploadedFile();
    setEvaluation(null);
    setSaveNotice(null);
    setIsAnalyzing(false);
  }, [clearUploadedFile, recorder]);

  const recording = uploadedRecording ?? recorder.recording;
  const userAudioUrl = uploadedAudioUrl ?? recorder.audioUrl;

  const handleAnalyze = useCallback(async () => {
    if (!activeTarget || !recording) {
      return;
    }

    const requestId = ++analysisRequestIdRef.current;
    setIsAnalyzing(true);
    setEvaluation(null);
    setSaveNotice(null);

    try {
      const result = await evaluatePronunciationPractice(
        activeTarget,
        recording,
        uploadedRecording ? undefined : recorder.durationSeconds,
      );

      if (requestId !== analysisRequestIdRef.current) {
        return;
      }

      setEvaluation(result);

      if (result.success && activeTarget.itemReference) {
        try {
          const saved = await recordPronunciationPracticeAttempt(
            activeTarget,
            result,
            learningRecordService,
          );

          if (saved && requestId === analysisRequestIdRef.current) {
            setRecords((previous) => [...previous, saved]);
            setSaveNotice("Attempt saved to your learning history.");
          }
        } catch {
          if (requestId === analysisRequestIdRef.current) {
            setSaveNotice(
              "Analysis finished, but the attempt could not be saved to history.",
            );
          }
        }
      }
    } finally {
      if (requestId === analysisRequestIdRef.current) {
        setIsAnalyzing(false);
      }
    }
  }, [activeTarget, recorder.durationSeconds, recording, uploadedRecording]);

  const workflowStatus: PronunciationWorkflowStatus = useMemo(() => {
    if (recorder.isRecording) {
      return "recording";
    }

    if (isAnalyzing) {
      return "processing";
    }

    if (isLoadingTargets) {
      return "loading";
    }

    if (recorder.error || (evaluation && !evaluation.success)) {
      return "error";
    }

    if (evaluation?.success) {
      return evaluation.feedback.uiStatus;
    }

    return "idle";
  }, [evaluation, isAnalyzing, isLoadingTargets, recorder.error, recorder.isRecording]);

  return {
    recorder,
    isLoadingTargets,
    targetsError,
    targetsCollection,
    sourceTab,
    changeSourceTab,
    searchQuery,
    setSearchQuery,
    visibleTargets,
    activeTarget,
    selectTarget,
    customWord,
    setCustomWord,
    customPinyin,
    setCustomPinyin,
    recording,
    userAudioUrl,
    uploadedFileName,
    isAnalyzing,
    evaluation,
    saveNotice,
    recentAttempts,
    workflowStatus,
    handleStartRecording,
    handleUploadFile,
    handleClearRecording,
    handleAnalyze,
  };
}
