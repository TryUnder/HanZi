
import { useMemo } from "react";
import { Link } from "react-router";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  GraduationCap,
  Languages,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";

import { getAllCourses, getLessonsByCourseId } from "../../course/repositories/courseRepository";
import { useLearningStatistics } from "../../statistics/hooks/useLearningStatistics";

import styles from "./DashboardPage.module.css";

const RECENT_ACTIVITY_DAYS = 7;

type DashboardItem = NonNullable<
  ReturnType<typeof useLearningStatistics>["statistics"]
>["items"][number];

interface RecentActivityDay {
  readonly date: string;
  readonly attemptCount: number;
  readonly label: string;
  readonly fullLabel: string;
}

function getUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getRecentActivity(
  dailyActivity: readonly {
    readonly date: string;
    readonly attemptCount: number;
  }[],
): readonly RecentActivityDay[] {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const activityByDate = new Map(
    dailyActivity.map((day) => [day.date, day.attemptCount]),
  );

  return Array.from({ length: RECENT_ACTIVITY_DAYS }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - (RECENT_ACTIVITY_DAYS - 1 - index));

    const dateKey = getUtcDateKey(date);

    return {
      date: dateKey,
      attemptCount: activityByDate.get(dateKey) ?? 0,
      label: new Intl.DateTimeFormat("en", {
        weekday: "short",
        timeZone: "UTC",
      }).format(date),
      fullLabel: new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(date),
    };
  });
}

function getItemStatusLabel(status: "learning" | "needs-practice"): string {
  return status === "needs-practice" ? "Needs practice" : "Learning";
}

function getItemRoute(item: {
  readonly kind: "character" | "vocabulary";
}): string {
  return item.kind === "character"
    ? "/library/characters"
    : "/library/vocabulary";
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  accent,
}: {
  readonly label: string;
  readonly value: number;
  readonly description: string;
  readonly icon: typeof Target;
  readonly accent: "purple" | "green" | "blue";
}) {
  return (
    <article className={styles.metricCard}>
      <div className={`${styles.metricIcon} ${styles[accent]}`}>
        <Icon size={19} strokeWidth={1.9} />
      </div>

      <div className={styles.metricContent}>
        <span className={styles.metricLabel}>{label}</span>
        <strong className={styles.metricValue}>
          {value.toLocaleString()}
        </strong>
        <span className={styles.metricDescription}>{description}</span>
      </div>
    </article>
  );
}

function RecentActivity({
  activity,
}: {
  readonly activity: readonly RecentActivityDay[];
}) {
  const maxAttempts = Math.max(
    1,
    ...activity.map((day) => day.attemptCount),
  );

  const totalAttempts = activity.reduce(
    (total, day) => total + day.attemptCount,
    0,
  );

  const activeDays = activity.filter(
    (day) => day.attemptCount > 0,
  ).length;

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <span className={styles.eyebrow}>YOUR ROUTINE</span>
          <h2>Recent activity</h2>
          <p>Exercise attempts recorded over the last seven days.</p>
        </div>

        <div className={styles.panelHeaderIcon}>
          <Activity size={19} />
        </div>
      </div>

      <div className={styles.activityChart}>
        {activity.map((day) => {
          const height =
            day.attemptCount === 0
              ? 4
              : Math.max(12, (day.attemptCount / maxAttempts) * 100);

          return (
            <div className={styles.activityColumn} key={day.date}>
              <span className={styles.activityCount}>
                {day.attemptCount > 0 ? day.attemptCount : ""}
              </span>

              <div className={styles.activityBarTrack}>
                <div
                  className={styles.activityBar}
                  style={{ height: `${height}%` }}
                  data-active={day.attemptCount > 0}
                  title={`${day.fullLabel}: ${day.attemptCount} attempts`}
                />
              </div>

              <span className={styles.activityDayLabel}>
                {day.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className={styles.activityFooter}>
        <div className={styles.activitySummary}>
          <strong>{totalAttempts.toLocaleString()}</strong>
          <span>attempts</span>
        </div>

        <div className={styles.activitySummary}>
          <strong>{activeDays}</strong>
          <span>active days</span>
        </div>
      </div>
    </section>
  );
}

function PracticeFocus({
  items,
}: {
readonly items: readonly DashboardItem[];
}) {
  if (items.length === 0) {
    return (
      <section className={`${styles.panel} ${styles.focusPanel}`}>
        <div className={styles.panelHeader}>
          <div>
            <span className={styles.eyebrow}>YOUR LEARNING COLLECTION</span>
            <h2>Practice focus</h2>
            <p>Items you have marked for learning or further practice.</p>
          </div>

          <div className={styles.panelHeaderIcon}>
            <Target size={19} />
          </div>
        </div>

        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <Sparkles size={21} />
          </div>
          <strong>Your practice list is clear</strong>
          <span>
            Add characters or vocabulary to your learning collection from the
            Library.
          </span>
          <Link to="/library/characters" className={styles.textLink}>
            Explore the library <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={`${styles.panel} ${styles.focusPanel}`}>
      <div className={styles.panelHeader}>
        <div>
          <span className={styles.eyebrow}>YOUR LEARNING COLLECTION</span>
          <h2>Practice focus</h2>
          <p>Items you have marked for learning or further practice.</p>
        </div>

        <div className={styles.panelHeaderIcon}>
          <Target size={19} />
        </div>
      </div>

      <div className={styles.practiceList}>
        {items.map((item) => {
          const display = item.display;
          const status = item.latestStatus;

          if (status !== "learning" && status !== "needs-practice") {
            return null;
          }

          return (
            <Link
              to={getItemRoute(item.item)}
              className={styles.practiceItem}
              key={`${item.item.kind}:${item.item.id}`}
            >
              <div className={styles.practiceCharacter}>
                <strong lang="zh">{display.simplified}</strong>
                {display.traditional &&
                  display.traditional !== display.simplified && (
                    <span>{display.traditional}</span>
                  )}
              </div>

              <div className={styles.practiceDetails}>
                <strong className={styles.practicePinyin}>
                  {display.pinyin || "—"}
                </strong>
                <span className={styles.practiceMeaning}>
                  {display.meaning || "Meaning unavailable"}
                </span>
                <span className={styles.practiceMeta}>
                  {item.item.kind === "character" ? "Character" : "Vocabulary"}
                  {" · "}
                  {item.attemptCount}{" "}
                  {item.attemptCount === 1 ? "attempt" : "attempts"}
                </span>
              </div>

              <div className={styles.practiceStatus}>
                <span data-status={status}>
                  {getItemStatusLabel(status)}
                </span>
                <ArrowUpRight size={15} />
              </div>
            </Link>
          );
        })}
      </div>

      <Link to="/library/characters" className={styles.panelFooterLink}>
        Open learning library <ArrowRight size={14} />
      </Link>
    </section>
  );
}

function LearningSpace({
  courseCount,
  lessonCount,
}: {
  readonly courseCount: number;
  readonly lessonCount: number;
}) {
  const destinations = [
    {
      title: "Courses",
      description: `${courseCount} ${courseCount === 1 ? "course" : "courses"} · ${lessonCount} ${lessonCount === 1 ? "lesson" : "lessons"}`,
      icon: GraduationCap,
      to: "/courses",
      accent: "purple",
    },
    {
      title: "Characters",
      description: "Explore Chinese characters",
      icon: BookOpen,
      to: "/library/characters",
      accent: "green",
    },
    {
      title: "Vocabulary",
      description: "Browse words and readings",
      icon: Languages,
      to: "/library/vocabulary",
      accent: "blue",
    },
    {
      title: "Statistics",
      description: "Explore your learning data",
      icon: ChartNoAxesCombined,
      to: "/statistics",
      accent: "orange",
    },
  ] as const;

  return (
    <section className={styles.learningSpace}>
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.eyebrow}>KEEP EXPLORING</span>
          <h2>Your learning space</h2>
        </div>
      </div>

      <div className={styles.destinationGrid}>
        {destinations.map((destination) => {
          const Icon = destination.icon;

          return (
            <Link
              to={destination.to}
              className={styles.destinationCard}
              key={destination.title}
            >
              <div
                className={`${styles.destinationIcon} ${
                  styles[destination.accent]
                }`}
              >
                <Icon size={20} strokeWidth={1.8} />
              </div>

              <div className={styles.destinationContent}>
                <strong>{destination.title}</strong>
                <span>{destination.description}</span>
              </div>

              <ArrowUpRight
                size={16}
                className={styles.destinationArrow}
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function DashboardPage() {
  const { statistics, isLoading, error, refreshStatistics } =
    useLearningStatistics();

  const courses = useMemo(() => getAllCourses(), []);

  const lessonCount = useMemo(
    () =>
      courses.reduce(
        (total, course) =>
          total + getLessonsByCourseId(course.id).length,
        0,
      ),
    [courses],
  );

  const recentActivity = useMemo(
    () => getRecentActivity(statistics?.dailyActivity ?? []),
    [statistics?.dailyActivity],
  );

  const practiceItems = useMemo(() => {
    if (!statistics) {
      return [];
    }

    return statistics.items
      .filter(
        (item) =>
          item.latestStatus === "learning" ||
          item.latestStatus === "needs-practice",
      )
      .sort((a, b) => {
        const statusPriority = (status: typeof a.latestStatus) =>
          status === "needs-practice" ? 0 : 1;

        const priorityDifference =
          statusPriority(a.latestStatus) - statusPriority(b.latestStatus);

        if (priorityDifference !== 0) {
          return priorityDifference;
        }

        return (
          (b.lastAttemptAt
            ? new Date(b.lastAttemptAt).getTime()
            : 0) -
          (a.lastAttemptAt
            ? new Date(a.lastAttemptAt).getTime()
            : 0)
        );
      });
  }, [statistics]);

  if (isLoading && !statistics) {
    return (
      <main className={styles.page}>
        <div className={styles.stateCard}>
          <RefreshCw size={18} className={styles.spinning} />
          <span>Preparing your learning overview...</span>
        </div>
      </main>
    );
  }

  if (error && !statistics) {
    return (
      <main className={styles.page}>
        <div className={styles.stateCard}>
          <div className={styles.stateIcon}>
            <Activity size={22} />
          </div>
          <h2>Dashboard could not be loaded</h2>
          <p>{error}</p>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => void refreshStatistics()}
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!statistics) {
    return null;
  }

  const activeDays = new Set(
    statistics.dailyActivity
      .filter((day) => day.attemptCount > 0)
      .map((day) => day.date),
  ).size;

  return (
    <main className={styles.page}>
      <header className={styles.welcome}>
        <div className={styles.welcomeContent}>
          <span className={styles.eyebrow}>YOUR CHINESE LEARNING SPACE</span>
          <h1>Welcome back</h1>
          <p>
            Every character you explore and every exercise you complete brings
            you one step further.
          </p>
        </div>

        <div className={styles.welcomeDecoration} aria-hidden="true">
          <span>学</span>
          <span>习</span>
          <span>中文</span>
        </div>
      </header>

      {error && (
        <div className={styles.inlineError} role="alert">
          Statistics may be out of date: {error}
        </div>
      )}

      <section className={styles.overviewSection}>
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.eyebrow}>AT A GLANCE</span>
            <h2>Your learning overview</h2>
          </div>

          <button
            type="button"
            className={styles.refreshButton}
            onClick={() => void refreshStatistics()}
            disabled={isLoading}
            aria-label="Refresh learning statistics"
          >
            <RefreshCw
              size={15}
              className={isLoading ? styles.spinning : ""}
            />
            <span>Refresh</span>
          </button>
        </div>

        <div className={styles.metricsGrid}>
          <MetricCard
            label="ATTEMPTS"
            value={statistics.overview.attemptCount}
            description="Recorded exercise attempts"
            icon={Target}
            accent="purple"
          />

          <MetricCard
            label="TRACKED ITEMS"
            value={statistics.overview.distinctItemCount}
            description="Characters and vocabulary"
            icon={BookOpen}
            accent="green"
          />

          <MetricCard
            label="ACTIVE DAYS"
            value={activeDays}
            description="Days with recorded exercises"
            icon={CalendarDays}
            accent="blue"
          />
        </div>
      </section>

      <div className={styles.mainGrid}>
        <RecentActivity activity={recentActivity} />

        <PracticeFocus items={practiceItems} />
      </div>

      <LearningSpace
        courseCount={courses.length}
        lessonCount={lessonCount}
      />

      <footer className={styles.footer}>
        <span>HanZi Chinese Learning Studio</span>
        <span>慢慢来 · Take it one step at a time</span>
      </footer>
    </main>
  );
}
