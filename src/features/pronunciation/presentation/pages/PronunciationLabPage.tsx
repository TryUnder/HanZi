import type { ChangeEvent } from "react";
import { useMemo } from "react";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  CheckCircle2,
  Clock,
  FileAudio,
  GraduationCap,
  History,
  Info,
  LoaderCircle,
  Mic,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Upload,
} from "lucide-react";
import { Link, useSearchParams } from "react-router";

import { PronunciationPlayer } from "../../../speaking/components/PronunciationPlayer";
import { PitchContourChart } from "../../../speaking/components/PitchContourChart";
import type { SyllablePitchContour } from "../../domain/models/syllablePitchContour";
import type {
  PronunciationTargetSource,
  PronunciationWorkflowStatus,
} from "../../domain/models/pronunciationPractice";
import { TONE_ARTICULATION_GUIDES } from "../../domain/services/pronunciationFeedbackService";
import { realizeWordPronunciation } from "../../domain/services/toneRealizationService";
import { usePronunciationLab } from "../hooks/usePronunciationLab";
import styles from "./PronunciationLabPage.module.css";

const WORKFLOW_STEPS = [
  "Select",
  "Listen",
  "Understand",
  "Record",
  "Compare",
  "Analyze",
  "Improve",
  "Progress",
] as const;

const SOURCE_TABS: readonly {
  readonly id: PronunciationTargetSource;
  readonly label: string;
}[] = [
  { id: "course-lesson", label: "Course lessons" },
  { id: "learning-list", label: "Learning list" },
  { id: "library-vocabulary", label: "Vocabulary" },
  { id: "library-character", label: "Characters" },
  { id: "custom", label: "Custom" },
];

const STATUS_BADGES: Record<
  PronunciationWorkflowStatus,
  { readonly label: string; readonly hint: string }
> = {
  idle: {
    label: "Ready",
    hint: "Listen to the reference audio, or press Record when you are ready to practice.",
  },
  loading: {
    label: "Loading material",
    hint: "Loading your learning items and recent pronunciation attempts.",
  },
  recording: {
    label: "Recording",
    hint: "Speak clearly at a natural pace. Press Stop recording when finished.",
  },
  processing: {
    label: "Analyzing",
    hint: "Evaluating your pitch contour and alignment. First run may fetch the Charsiu model.",
  },
  success: {
    label: "Matched",
    hint: "Review the pitch contour and compare with the reference, or record another attempt.",
  },
  warning: {
    label: "Needs attention",
    hint: "Check the confidence note and coaching tips below, then try another recording.",
  },
  error: {
    label: "Attention needed",
    hint: "Resolve the microphone or audio issue below and try again.",
  },
};

function formatSeconds(value: number): string {
  return `${value.toFixed(2)} s`;
}

function CharsiuPitchChart({
  contours,
  durationSeconds,
}: {
  readonly contours: readonly SyllablePitchContour[];
  readonly durationSeconds: number;
}) {
  const width = 760;
  const height = 240;
  const left = 56;
  const right = 20;
  const top = 20;
  const bottom = 44;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const points = contours.flatMap((contour) => contour.points);

  if (points.length === 0 || durationSeconds <= 0) {
    return (
      <div className={styles.emptyChart}>
        Not enough voiced F0 frames to draw the tone contour chart.
      </div>
    );
  }

  const minimum = Math.min(
    -6,
    ...points.map((point) => point.semitonesFromReference),
  );
  const maximum = Math.max(
    6,
    ...points.map((point) => point.semitonesFromReference),
  );
  const range = Math.max(maximum - minimum, 1);
  const paddedMin = minimum - range * 0.1;
  const paddedMax = maximum + range * 0.1;
  const paddedRange = paddedMax - paddedMin;

  const x = (timeSeconds: number) =>
    left + (timeSeconds / durationSeconds) * chartWidth;
  const y = (semitones: number) =>
    top + ((paddedMax - semitones) / paddedRange) * chartHeight;

  const gridValues = [paddedMin, 0, paddedMax];

  return (
    <div className={styles.chartWrapper}>
      <svg
        className={styles.pitchChart}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Syllable F0 pitch contour chart in semitones over time"
      >
        {gridValues.map((value) => (
          <g key={value}>
            <line
              x1={left}
              x2={width - right}
              y1={y(value)}
              y2={y(value)}
              className={
                value === 0 ? styles.zeroGridLine : styles.gridLine
              }
            />
            <text
              x={left - 8}
              y={y(value) + 4}
              textAnchor="end"
              className={styles.axisLabel}
            >
              {`${value > 0 ? "+" : ""}${value.toFixed(1)} st`}
            </text>
          </g>
        ))}

        {contours.map((contour) => {
          const startX = x(contour.startSeconds);
          const endX = x(contour.endSeconds);

          return (
            <g key={contour.syllableIndex}>
              <line
                x1={startX}
                x2={startX}
                y1={top}
                y2={height - bottom}
                className={styles.syllableBoundary}
              />
              <line
                x1={endX}
                x2={endX}
                y1={top}
                y2={height - bottom}
                className={styles.syllableBoundary}
              />
              <text
                x={(startX + endX) / 2}
                y={height - 16}
                textAnchor="middle"
                className={styles.syllableLabel}
              >
                {`Syllable ${contour.syllableIndex + 1}`}
              </text>

              {contour.points.length > 1 && (
                <polyline
                  points={contour.points
                    .map(
                      (point) =>
                        `${x(point.timeSeconds)},${y(point.semitonesFromReference)}`,
                    )
                    .join(" ")}
                  className={styles.pitchLine}
                />
              )}

              {contour.points.map((point, index) => (
                <circle
                  key={`${contour.syllableIndex}-${index}`}
                  cx={x(point.timeSeconds)}
                  cy={y(point.semitonesFromReference)}
                  r="3.2"
                  className={styles.pitchPoint}
                >
                  <title>
                    {`${point.frequencyHz.toFixed(1)} Hz · ${point.semitonesFromReference.toFixed(2)} st · clarity ${(point.clarity * 100).toFixed(0)}%`}
                  </title>
                </circle>
              ))}
            </g>
          );
        })}

        <text x={left} y={height - 2} className={styles.axisLabel}>
          0.00 s
        </text>
        <text
          x={(left + width - right) / 2}
          y={height - 2}
          textAnchor="middle"
          className={styles.axisLabel}
        >
          Time (seconds)
        </text>
        <text
          x={width - right}
          y={height - 2}
          textAnchor="end"
          className={styles.axisLabel}
        >
          {formatSeconds(durationSeconds)}
        </text>
      </svg>

      <p className={styles.chartCaption}>
        Y-axis: pitch relative to your median voiced frequency in semitones
        (st). X-axis: recording time with aligned syllable boundaries.
      </p>
    </div>
  );
}

export function PronunciationLabPage() {
  const [searchParams] = useSearchParams();
  const lab = usePronunciationLab({
    itemParam: searchParams.get("item"),
    courseIdParam: searchParams.get("courseId"),
    lessonIdParam: searchParams.get("lessonId"),
  });

  const activeTarget = lab.activeTarget;

  const toneRealizations = useMemo(() => {
    if (!activeTarget || !activeTarget.numberedPinyin) {
      return [];
    }
    const result = realizeWordPronunciation(
      activeTarget.simplified,
      activeTarget.numberedPinyin,
    );
    return result.success ? result.syllables : [];
  }, [activeTarget]);

  const activeStepIndex = useMemo(() => {
    if (lab.evaluation?.success) {
      return 6;
    }
    if (lab.isAnalyzing) {
      return 5;
    }
    if (lab.recording) {
      return 4;
    }
    if (lab.recorder.isRecording) {
      return 3;
    }
    return 1;
  }, [lab.evaluation, lab.isAnalyzing, lab.recorder.isRecording, lab.recording]);

  const statusMeta = STATUS_BADGES[lab.workflowStatus];

  const charsiuEvaluation =
    lab.evaluation?.success && lab.evaluation.mode === "charsiu-and-f0"
      ? lab.evaluation
      : null;

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      lab.handleUploadFile(file, file.name);
    }
    event.target.value = "";
  };

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>PRONUNCIATION STUDIO</span>
          <h1>Pronunciation Lab</h1>
          <p>
            Select Chinese characters or words, listen to reference audio,
            record your voice, and compare your pitch contour honestly.
          </p>
        </div>

        <div
          className={styles.statusPill}
          data-status={lab.workflowStatus}
          role="status"
          aria-live="polite"
        >
          {lab.workflowStatus === "recording" && (
            <span className={styles.recordingDot} aria-hidden="true" />
          )}
          {lab.workflowStatus === "processing" && (
            <LoaderCircle size={15} className={styles.spinner} />
          )}
          {lab.workflowStatus === "success" && <CheckCircle2 size={15} />}
          {lab.workflowStatus === "warning" && <AlertCircle size={15} />}
          {lab.workflowStatus === "error" && <AlertCircle size={15} />}
          {lab.workflowStatus === "idle" && <Activity size={15} />}
          {lab.workflowStatus === "loading" && (
            <LoaderCircle size={15} className={styles.spinner} />
          )}
          <span>{statusMeta.label}</span>
        </div>
      </header>

      <nav className={styles.workflowBar} aria-label="Pronunciation workflow">
        {WORKFLOW_STEPS.map((step, index) => (
          <div
            key={step}
            className={styles.workflowStep}
            data-active={index === activeStepIndex}
            data-done={index < activeStepIndex}
          >
            <span className={styles.stepNumber}>{index + 1}</span>
            <span>{step}</span>
          </div>
        ))}
      </nav>

      {lab.targetsError && (
        <div className={styles.inlineWarning} role="alert">
          <AlertCircle size={16} />
          <span>{lab.targetsError}</span>
        </div>
      )}

      <div className={styles.workspaceGrid}>
        {/* Left column: Select, Listen, Understand */}
        <section className={styles.column}>
          <article className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <span className={styles.eyebrow}>1 · SELECT MATERIAL</span>
                <h2>Practice target</h2>
              </div>

              <Link to="/speaking" className={styles.subtleLink}>
                Tone trainer <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className={styles.tabRow} role="tablist" aria-label="Material sources">
              {SOURCE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={lab.sourceTab === tab.id}
                  className={styles.tabButton}
                  data-active={lab.sourceTab === tab.id}
                  onClick={() => lab.changeSourceTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {lab.sourceTab === "custom" ? (
              <div className={styles.customInputs}>
                <label className={styles.field}>
                  <span>Chinese word or character</span>
                  <input
                    value={lab.customWord}
                    onChange={(event) => lab.setCustomWord(event.target.value)}
                    placeholder="你好"
                    spellCheck={false}
                  />
                </label>

                <label className={styles.field}>
                  <span>Numbered or tone-marked Pinyin</span>
                  <input
                    value={lab.customPinyin}
                    onChange={(event) => lab.setCustomPinyin(event.target.value)}
                    placeholder="ni3 hao3 or nǐ hǎo"
                    spellCheck={false}
                  />
                </label>
              </div>
            ) : (
              <>
                <div className={styles.searchBox}>
                  <Search size={15} />
                  <input
                    type="search"
                    value={lab.searchQuery}
                    onChange={(event) => lab.setSearchQuery(event.target.value)}
                    placeholder="Filter by Chinese, pinyin or meaning..."
                    aria-label="Filter pronunciation targets"
                  />
                </div>

                {lab.visibleTargets.length === 0 ? (
                  <div className={styles.emptyList}>
                    <BookOpen size={20} />
                    <p>
                      {lab.sourceTab === "learning-list"
                        ? "Your Learning List has no active items yet. Add characters or words from the Library, or switch to Course lessons."
                        : "No matching entries found for this filter."}
                    </p>
                  </div>
                ) : (
                  <div className={styles.targetList} role="list">
                    {lab.visibleTargets.map((target) => {
                      const isSelected = activeTarget?.id === target.id;
                      return (
                        <button
                          key={target.id}
                          type="button"
                          className={styles.targetItem}
                          data-selected={isSelected}
                          onClick={() => lab.selectTarget(target)}
                        >
                          <span className={styles.targetChinese} lang="zh">
                            {target.simplified}
                          </span>

                          <span className={styles.targetMeta}>
                            <strong>{target.pinyinDisplay || target.numberedPinyin}</strong>
                            <small>{target.meaning}</small>
                          </span>

                          {target.courseContext && (
                            <span className={styles.targetTag}>
                              <GraduationCap size={12} />
                              L{target.courseContext.lessonOrder}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </article>

          {activeTarget && (
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <span className={styles.eyebrow}>2 & 3 · LISTEN & UNDERSTAND</span>
                  <h2>Reference &amp; tone breakdown</h2>
                </div>

                {activeTarget.hskLevel !== null && (
                  <span className={styles.levelBadge}>
                    HSK {activeTarget.hskLevel}
                  </span>
                )}
              </div>

              <div className={styles.targetHero}>
                <div className={styles.heroWord} lang="zh">
                  {activeTarget.simplified}
                </div>

                <div className={styles.heroDetails}>
                  <strong className={styles.heroPinyin}>
                    {activeTarget.pinyinDisplay || activeTarget.numberedPinyin}
                  </strong>
                  <p className={styles.heroMeaning}>{activeTarget.meaning}</p>
                  {activeTarget.courseContext && (
                    <Link
                      to={`/courses/${activeTarget.courseContext.courseId}/lessons/${activeTarget.courseContext.lessonId}`}
                      className={styles.subtleLink}
                    >
                      Lesson {activeTarget.courseContext.lessonOrder}:{" "}
                      {activeTarget.courseContext.lessonTitle}
                      <ArrowUpRight size={13} />
                    </Link>
                  )}
                </div>

                <div className={styles.referencePlayer}>
                  <PronunciationPlayer
                    audioUrl={activeTarget.audioUrl}
                    text={activeTarget.simplified}
                    label={activeTarget.simplified}
                  />
                  <span>
                    {activeTarget.audioUrl
                      ? "Reference audio (with zh-CN fallback)"
                      : "Browser zh-CN speech synthesis"}
                  </span>
                </div>
              </div>

              <div className={styles.toneGuideList}>
                {toneRealizations.length > 0
                  ? toneRealizations.map((realization, index) => {
                      const guide =
                        TONE_ARTICULATION_GUIDES[realization.surfaceTone];
                      const hasSandhi =
                        realization.syllable.lexicalTone !==
                        realization.surfaceTone;

                      return (
                        <div
                          className={styles.toneGuideItem}
                          key={`${realization.syllable.pinyin}-${index}`}
                        >
                          <div className={styles.toneGuideTop}>
                            <strong>
                              {realization.syllable.pinyin} · Tone{" "}
                              {realization.surfaceTone} ({guide.contourLabel})
                            </strong>

                            {hasSandhi && (
                              <span className={styles.sandhiTag}>
                                Sandhi: Tone {realization.syllable.lexicalTone} →{" "}
                                {realization.surfaceTone}
                              </span>
                            )}
                          </div>
                          <p>{guide.coachingTip}</p>
                        </div>
                      );
                    })
                  : activeTarget.expectedTones.map((tone, index) => {
                      const guide = TONE_ARTICULATION_GUIDES[tone];
                      return (
                        <div className={styles.toneGuideItem} key={`${tone}-${index}`}>
                          <div className={styles.toneGuideTop}>
                            <strong>{guide.name}</strong>
                          </div>
                          <p>{guide.coachingTip}</p>
                        </div>
                      );
                    })}
              </div>
            </article>
          )}
        </section>

        {/* Right column: Record, Compare, Analyze, Improve, Progress */}
        <section className={styles.column}>
          <article className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <span className={styles.eyebrow}>4 & 5 · RECORD & COMPARE</span>
                <h2>Your pronunciation attempt</h2>
              </div>
            </div>

            <div
              className={styles.guidanceBanner}
              data-status={lab.workflowStatus}
              role="status"
              aria-live="polite"
            >
              <Info size={16} />
              <span>{statusMeta.hint}</span>
            </div>

            {!lab.recorder.isSupported && (
              <div className={styles.errorBox} role="alert">
                <AlertCircle size={17} />
                <span>
                  Microphone recording is unavailable in this browser. You can
                  still upload an audio file below.
                </span>
              </div>
            )}

            <div className={styles.recorderStage}>
              <div className={styles.recorderPrimaryRow}>
                {!lab.recorder.isRecording ? (
                  <button
                    type="button"
                    className={styles.recordButton}
                    onClick={() => void lab.handleStartRecording()}
                    disabled={lab.isAnalyzing || !lab.recorder.isSupported}
                    aria-label={
                      lab.recording
                        ? "Record pronunciation again"
                        : "Start recording pronunciation"
                    }
                  >
                    <Mic size={20} />
                    <span>
                      {lab.recording ? "Record again" : "Start recording"}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className={styles.stopButton}
                    onClick={lab.recorder.stopRecording}
                    aria-label="Stop recording pronunciation"
                  >
                    <Square size={18} />
                    <span>Stop recording</span>
                  </button>
                )}

                <label
                  className={`${styles.secondaryButton} ${
                    lab.isAnalyzing || lab.recorder.isRecording
                      ? styles.disabledControl
                      : ""
                  }`}
                >
                  <Upload size={15} />
                  <span>Upload audio</span>
                  <input
                    type="file"
                    accept="audio/*,.wav,.mp3,.webm,.m4a,.ogg"
                    onChange={handleFileInput}
                    disabled={lab.isAnalyzing || lab.recorder.isRecording}
                    hidden
                  />
                </label>

                {(lab.recording || lab.evaluation) && (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={lab.handleClearRecording}
                    disabled={lab.isAnalyzing || lab.recorder.isRecording}
                  >
                    <RotateCcw size={15} />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              {lab.recorder.isRecording && (
                <div className={styles.liveMonitor} aria-live="polite">
                  <div className={styles.liveMonitorHeader}>
                    <span className={styles.liveBadge}>
                      <span className={styles.recordingDot} />
                      Listening…
                    </span>
                    <span className={styles.timer}>
                      <Clock size={13} />
                      {formatSeconds(lab.recorder.durationSeconds)}
                    </span>
                  </div>

                  <div
                    className={styles.levelTrack}
                    aria-label="Microphone input level"
                  >
                    <div
                      className={styles.levelFill}
                      style={{
                        width: `${Math.max(6, Math.round(lab.recorder.audioLevel * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {lab.recorder.error && (
                <div className={styles.errorBox} role="alert">
                  <AlertCircle size={17} />
                  <span>{lab.recorder.error}</span>
                </div>
              )}
            </div>

            {lab.recording && lab.userAudioUrl && activeTarget && (
              <div className={styles.compareGrid}>
                <div className={styles.compareCard}>
                  <span className={styles.compareLabel}>REFERENCE</span>
                  <div className={styles.compareRow}>
                    <PronunciationPlayer
                      audioUrl={activeTarget.audioUrl}
                      text={activeTarget.simplified}
                      label={`Reference ${activeTarget.simplified}`}
                    />
                    <span>
                      {activeTarget.simplified} ·{" "}
                      {activeTarget.pinyinDisplay || activeTarget.numberedPinyin}
                    </span>
                  </div>
                </div>

                <div className={styles.compareCard}>
                  <span className={styles.compareLabel}>YOUR RECORDING</span>
                  <div className={styles.userAudioMeta}>
                    <FileAudio size={15} />
                    <span>
                      {lab.uploadedFileName ??
                        `Microphone (${formatSeconds(lab.recorder.durationSeconds)})`}
                    </span>
                  </div>
                  <audio
                    className={styles.audioElement}
                    controls
                    src={lab.userAudioUrl}
                    preload="metadata"
                  />
                </div>
              </div>
            )}

            <div className={styles.analyzeRow}>
              <button
                type="button"
                className={styles.analyzeButton}
                onClick={() => void lab.handleAnalyze()}
                disabled={
                  !lab.recording ||
                  !activeTarget ||
                  !activeTarget.simplified.trim() ||
                  !activeTarget.numberedPinyin.trim() ||
                  lab.isAnalyzing ||
                  lab.recorder.isRecording
                }
              >
                {lab.isAnalyzing ? (
                  <LoaderCircle size={17} className={styles.spinner} />
                ) : (
                  <AudioLines size={17} />
                )}
                <span>
                  {lab.isAnalyzing
                    ? "Analyzing pronunciation…"
                    : "Analyze pronunciation"}
                </span>
              </button>

              {lab.saveNotice && (
                <span className={styles.saveNotice}>{lab.saveNotice}</span>
              )}
            </div>

            {lab.evaluation && !lab.evaluation.success && (
              <div className={styles.errorBox} role="alert">
                <AlertCircle size={17} />
                <div>
                  <strong>Analysis could not complete</strong>
                  <p>{lab.evaluation.error}</p>
                </div>
              </div>
            )}
          </article>

          {lab.evaluation?.success && (
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <span className={styles.eyebrow}>6 & 7 · ANALYZE & IMPROVE</span>
                  <h2>{lab.evaluation.feedback.headline}</h2>
                </div>

                <span
                  className={styles.confidenceBadge}
                  data-level={lab.evaluation.feedback.confidenceLevel}
                >
                  {lab.evaluation.feedback.confidencePercent}% confidence
                </span>
              </div>

              <p className={styles.resultSummary}>
                {lab.evaluation.feedback.summary}
              </p>

              {lab.evaluation.mode === "f0-contour-only" && (
                <div className={styles.scopeBanner}>
                  <AlertCircle size={15} />
                  <span>{lab.evaluation.fallbackReason}</span>
                </div>
              )}

              {charsiuEvaluation &&
              charsiuEvaluation.analysis.toneAnalysis.status === "completed" ? (
                <>
                  <CharsiuPitchChart
                    contours={
                      charsiuEvaluation.analysis.toneAnalysis.pitchAnalysis
                        .syllables
                    }
                    durationSeconds={
                      charsiuEvaluation.analysis.forcedAlignment.durationSeconds
                    }
                  />

                  <div className={styles.syllableResultGrid}>
                    {charsiuEvaluation.analysis.syllableRealizations.map(
                      (realization, index) => {
                        const assessment =
                          charsiuEvaluation.analysis.toneAnalysis.status ===
                          "completed"
                            ? charsiuEvaluation.analysis.toneAnalysis
                                .syllableAssessments[index]
                            : undefined;

                        return (
                          <div className={styles.syllableResultCard} key={index}>
                            <div className={styles.syllableResultTop}>
                              <strong>
                                {realization.syllable.pinyin} (Tone{" "}
                                {realization.surfaceTone})
                              </strong>
                              <span
                                className={styles.syllableStatus}
                                data-status={assessment?.status ?? "uncertain"}
                              >
                                {assessment?.status ?? "uncertain"}
                              </span>
                            </div>

                            <div className={styles.syllableResultMetrics}>
                              <span>
                                Contour score:{" "}
                                <strong>
                                  {assessment?.score !== null &&
                                  assessment?.score !== undefined
                                    ? `${assessment.score}/100`
                                    : "Limited"}
                                </strong>
                              </span>
                              <span>
                                Confidence:{" "}
                                <strong>
                                  {Math.round(
                                    (assessment?.confidence ?? 0) * 100,
                                  )}
                                  %
                                </strong>
                              </span>
                            </div>
                          </div>
                        );
                      },
                    )}
                  </div>
                </>
              ) : lab.evaluation.mode === "f0-contour-only" ? (
                <PitchContourChart
                  frames={[...lab.evaluation.frames]}
                  duration={lab.evaluation.durationSeconds}
                />
              ) : null}

              <div className={styles.tipsBox}>
                <h3>What to focus on next</h3>
                <ul>
                  {lab.evaluation.feedback.tips.map((tip, index) => (
                    <li key={index}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div className={styles.scopeNotice}>
                <Sparkles size={15} />
                <span>{lab.evaluation.feedback.scopeNotice}</span>
              </div>

              <div className={styles.improveActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => void lab.handleStartRecording()}
                  disabled={lab.recorder.isRecording || !lab.recorder.isSupported}
                >
                  <Mic size={15} />
                  <span>Try again</span>
                </button>
              </div>
            </article>
          )}

          <article className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <span className={styles.eyebrow}>8 · PROGRESS</span>
                <h2>Recent pronunciation attempts</h2>
              </div>

              <Link to="/statistics" className={styles.subtleLink}>
                Full statistics <ArrowUpRight size={14} />
              </Link>
            </div>

            {lab.recentAttempts.length === 0 ? (
              <div className={styles.emptyHistory}>
                <History size={19} />
                <p>
                  No recorded speaking attempts yet. Listening alone does not
                  record an attempt — analyze a recording of a Library or Course
                  item to track progress.
                </p>
              </div>
            ) : (
              <div className={styles.historyList}>
                {lab.recentAttempts.map((attempt) => (
                  <div className={styles.historyItem} key={attempt.id}>
                    <div>
                      <strong>
                        Expected Tone {attempt.details.expectedTone}
                        {attempt.details.detectedTone
                          ? ` · Detected Tone ${attempt.details.detectedTone}`
                          : ""}
                      </strong>
                      <small>
                        {new Date(attempt.occurredAt).toLocaleString(
                          undefined,
                          {
                            dateStyle: "medium",
                            timeStyle: "short",
                          },
                        )}
                      </small>
                    </div>

                    <div className={styles.historyRight}>
                      <span
                        className={styles.syllableStatus}
                        data-status={attempt.details.assessmentStatus}
                      >
                        {attempt.details.assessmentStatus}
                      </span>
                      <small>{attempt.details.confidence}% conf.</small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>
      </div>
    </main>
  );
}
