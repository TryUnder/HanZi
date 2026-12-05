import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router";

import type {
  DailyStudyPlanTaskView,
  StudyPlanPriority,
} from "../domain/types/dailyStudyPlan";
import { useDailyStudyPlan } from "../hooks/useDailyStudyPlan";
import styles from "./DailyStudyPlanSection.module.css";

const PRIORITY_LABELS: Record<StudyPlanPriority, string> = {
  1: "Due review",
  2: "Needs practice",
  3: "Active course",
  4: "Extra practice",
};

function TaskKindIcon({ task }: { readonly task: DailyStudyPlanTaskView }) {
  if (task.isCompleted) {
    return <CheckCircle2 size={18} strokeWidth={2} />;
  }

  switch (task.kind) {
    case "due-flashcards":
      return <Layers size={18} strokeWidth={1.9} />;
    case "needs-practice-item":
      return <Target size={18} strokeWidth={1.9} />;
    case "course-exercise":
      return <GraduationCap size={18} strokeWidth={1.9} />;
    case "difficulty-practice":
      return <BookOpen size={18} strokeWidth={1.9} />;
  }
}

export function DailyStudyPlanSection() {
  const { plan, isLoading, error, refreshPlan } = useDailyStudyPlan();

  const progressPercent =
    plan && plan.totalCount > 0
      ? Math.round((plan.completedCount / plan.totalCount) * 100)
      : 0;

  return (
    <section
      className={styles.section}
      aria-labelledby="daily-study-plan-heading"
    >
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.eyebrow}>DAILY PLAN · TWÓJ PLAN NA DZIŚ</span>
          <h2 id="daily-study-plan-heading">Today&apos;s Study Plan</h2>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshButton}
            onClick={() => void refreshPlan()}
            disabled={isLoading}
            aria-label="Refresh today's study plan"
          >
            <RefreshCw size={15} className={isLoading ? styles.spinning : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className={styles.card}>
        {error && plan && (
          <div className={styles.inlineError} role="alert">
            Study plan could not be refreshed: {error}
          </div>
        )}

        {isLoading && !plan ? (
          <div className={styles.stateBox}>
            <RefreshCw size={20} className={styles.spinning} />
            <strong>Preparing your study plan...</strong>
            <p>
              Checking due flashcards, practice items, active lessons and
              recognition statistics.
            </p>
          </div>
        ) : error && !plan ? (
          <div className={styles.stateBox} role="alert">
            <div className={styles.stateIcon}>
              <AlertCircle size={20} />
            </div>
            <strong>Today&apos;s study plan could not be loaded</strong>
            <p>{error}</p>
            <div className={styles.stateActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => void refreshPlan()}
              >
                <RefreshCw size={14} />
                Try again
              </button>
            </div>
          </div>
        ) : !plan || plan.tasks.length === 0 ? (
          <div className={styles.stateBox}>
            <div className={styles.stateIcon}>
              <Sparkles size={20} />
            </div>
            <strong>No study tasks scheduled for today</strong>
            <p>
              Start a course lesson, mark characters for learning, or review
              flashcards to build your daily plan.
            </p>
            <div className={styles.stateActions}>
              <Link to="/courses" className={styles.primaryButton}>
                Explore courses <ArrowRight size={14} />
              </Link>
              <Link to="/library/learning" className={styles.secondaryLink}>
                Open learning list <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className={styles.summaryBar}>
              <div className={styles.summaryStats}>
                <span className={styles.statItem}>
                  <Clock size={15} />
                  <span>
                    Estimated total:{" "}
                    <strong>~{plan.totalEstimatedMinutes} min</strong>
                  </span>
                </span>

                {plan.completedCount > 0 &&
                  plan.completedCount < plan.totalCount && (
                    <span className={styles.statItem}>
                      <span>
                        Remaining:{" "}
                        <strong>~{plan.remainingEstimatedMinutes} min</strong>
                      </span>
                    </span>
                  )}
              </div>

              <div className={styles.progressWrapper}>
                <div className={styles.progressMeta}>
                  <span>Daily progress</span>
                  <span>
                    {plan.completedCount} / {plan.totalCount} completed
                  </span>
                </div>

                <div
                  className={styles.progressTrack}
                  role="progressbar"
                  aria-label="Today's study plan progress"
                  aria-valuemin={0}
                  aria-valuemax={plan.totalCount}
                  aria-valuenow={plan.completedCount}
                >
                  <div
                    className={styles.progressFill}
                    style={{ width: `${progressPercent}%` }}
                    data-complete={plan.completedCount === plan.totalCount}
                  />
                </div>
              </div>
            </div>

            <div className={styles.taskList}>
              {plan.tasks.map((task) => (
                <article
                  key={task.id}
                  className={styles.taskRow}
                  data-completed={task.isCompleted}
                >
                  <div className={styles.taskMain}>
                    <div
                      className={styles.taskIcon}
                      data-priority={task.priority}
                      data-completed={task.isCompleted}
                    >
                      <TaskKindIcon task={task} />
                    </div>

                    <div className={styles.taskContent}>
                      <div className={styles.taskBadges}>
                        <span
                          className={styles.priorityBadge}
                          data-priority={task.priority}
                        >
                          {PRIORITY_LABELS[task.priority]}
                        </span>

                        {task.isCompleted && (
                          <span className={styles.completedBadge}>
                            <CheckCircle2 size={11} />
                            Completed
                          </span>
                        )}

                        <span className={styles.durationLabel}>
                          <Clock size={11} />~{task.estimatedMinutes} min
                        </span>
                      </div>

                      <strong className={styles.taskTitle}>{task.title}</strong>
                      <p className={styles.taskDescription}>
                        {task.description}
                      </p>
                    </div>
                  </div>

                  <Link to={task.route} className={styles.taskAction}>
                    <span>{task.isCompleted ? "Review again" : "Start"}</span>
                    <ArrowUpRight size={14} />
                  </Link>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
