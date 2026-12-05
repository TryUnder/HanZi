import { useState } from "react";
import {
  BookOpen,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutDashboard,
  Library,
  PenLine,
  Search,
  Settings,
  Sparkles,
  Target,
} from "lucide-react";
import { NavLink, useLocation } from "react-router";

import styles from "./UserGuidePage.module.css";

const SECTIONS = [
  {
    id: "getting-started",
    label: "Getting Started",
    icon: Sparkles,
    description: "First steps in HanZi",
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "Your learning overview",
  },
  {
    id: "courses",
    label: "Courses",
    icon: GraduationCap,
    description: "HSK structured learning",
  },
  {
    id: "library",
    label: "Library",
    icon: Library,
    description: "Characters & vocabulary",
  },
  {
    id: "learning-list",
    label: "Learning List",
    icon: BookOpen,
    description: "Manage your study items",
  },
  {
    id: "flashcards",
    label: "Flashcards",
    icon: Layers,
    description: "Spaced repetition (FSRS)",
  },
  {
    id: "writing",
    label: "Writing Practice",
    icon: PenLine,
    description: "Stroke order training",
  },
  {
    id: "statistics",
    label: "Statistics",
    icon: ChartNoAxesCombined,
    description: "Track your progress",
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    description: "Personalize your experience",
  },
  {
    id: "faq",
    label: "FAQ",
    icon: HelpCircle,
    description: "Common questions",
  },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

interface SectionProps {
  id: SectionId;
  isActive: boolean;
  onNavigate: (id: SectionId) => void;
}

function SectionLink({ id, isActive, onNavigate }: SectionProps) {
  const section = SECTIONS.find((s) => s.id === id);
  if (!section) return null;

  const Icon = section.icon;

  return (
    <button
      type="button"
      className={`${styles.tocLink} ${isActive ? styles.active : ""}`}
      onClick={() => onNavigate(id)}
      aria-current={isActive ? "location" : undefined}
    >
      <Icon size={15} strokeWidth={2} />
      <span>{section.label}</span>
      {isActive && <ChevronRight size={12} className={styles.tocIndicator} />}
    </button>
  );
}

export function UserGuidePage() {
  const location = useLocation();
  const hash = location.hash.slice(1) as SectionId;
  const [activeSection, setActiveSection] = useState<SectionId>(
    SECTIONS.find((s) => s.id === hash) ? hash : "getting-started",
  );

  const handleSectionChange = (id: SectionId) => {
    setActiveSection(id);
    // Smooth scroll to top of content
    const content = document.querySelector(`.${styles.content}`);
    content?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <span className={styles.eyebrow}>HANZI USER GUIDE</span>
          <h1>Welcome to HanZi</h1>
          <p>
            Your comprehensive Chinese learning studio. This guide will help you
            understand every feature and get the most out of your studies.
          </p>
        </div>
        <div className={styles.headerIcon}>
          <HelpCircle size={28} />
        </div>
      </header>

      <div className={styles.layout}>
        <nav className={styles.tableOfContents} aria-label="Guide sections">
          <div className={styles.tocHeader}>
            <Search size={14} />
            <span>Sections</span>
          </div>
          <div className={styles.tocList}>
            {SECTIONS.map((section) => (
              <SectionLink
                key={section.id}
                id={section.id}
                isActive={activeSection === section.id}
                onNavigate={handleSectionChange}
              />
            ))}
          </div>
        </nav>

        <div className={styles.contentWrapper}>
          <article className={styles.content} id="guide-content">
            {activeSection === "getting-started" && <GettingStartedSection />}
            {activeSection === "dashboard" && <DashboardSection />}
            {activeSection === "courses" && <CoursesSection />}
            {activeSection === "library" && <LibrarySection />}
            {activeSection === "learning-list" && <LearningListSection />}
            {activeSection === "flashcards" && <FlashcardsSection />}
            {activeSection === "writing" && <WritingSection />}
            {activeSection === "statistics" && <StatisticsSection />}
            {activeSection === "settings" && <SettingsSection />}
            {activeSection === "faq" && <FAQSection />}
          </article>
        </div>
      </div>
    </main>
  );
}

/* ────────────────────────────────────────────────────────────── */
/* SECTION COMPONENTS                                              */
/* ────────────────────────────────────────────────────────────── */

function SectionTitle({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <header className={styles.sectionHeader}>
      <div className={styles.sectionIconWrapper}>
        <Icon size={22} strokeWidth={1.8} />
      </div>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </header>
  );
}

function Step({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={styles.step}>
      <div className={styles.stepNumber}>{number}</div>
      <div className={styles.stepContent}>
        <h3>{title}</h3>
        <p>{description}</p>
        {children}
      </div>
    </div>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.tip}>
      <Sparkles size={14} />
      <span>{children}</span>
    </div>
  );
}

function KeyPoint({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.keyPoint}>
      <Target size={14} />
      <span>{children}</span>
    </div>
  );
}

function NavHint({ to, label }: { to: string; label: string }) {
  return (
    <NavLink to={to} className={() => styles.navHint}>
      <ChevronRight size={13} />
      <span>{label}</span>
    </NavLink>
  );
}

function GettingStartedSection() {
  return (
    <>
      <SectionTitle
        icon={Sparkles}
        title="Getting Started"
        description="Learn what HanZi is and how to begin your Chinese learning journey."
      />

      <section className={styles.section}>
        <h3>What is HanZi?</h3>
        <p>
          HanZi is a comprehensive Chinese learning studio that combines
          structured courses, vocabulary exploration, writing practice, speaking
          training, and intelligent flashcards powered by the FSRS spaced
          repetition algorithm. Everything you need to progress from beginner to
          advanced Chinese in one application.
        </p>

        <h3>Core Learning Loop</h3>
        <p>HanZi is built around a natural learning cycle:</p>

        <ol className={styles.steps}>
          <Step
            number={1}
            title="Discover"
            description="Browse courses, vocabulary, and characters in the Library"
          />
          <Step
            number={2}
            title="Collect"
            description="Add items to your Learning List with one click"
          />
          <Step
            number={3}
            title="Practice"
            description="Study through Courses, Writing, Speaking, or Flashcards"
          />
          <Step
            number={4}
            title="Review"
            description="Flashcards automatically schedule optimal review times"
          />
          <Step
            number={5}
            title="Track"
            description="Monitor progress in Statistics and adjust your focus"
          />
        </ol>

        <Tip>
          Start by exploring the <strong>Library</strong> to add your first
          characters or words to your Learning List, then try a
          <strong>Flashcards</strong> session or begin an{" "}
          <strong>HSK Course</strong>.
        </Tip>
      </section>

      <section className={styles.section}>
        <h3>HSK Levels Explained</h3>
        <p>
          HanZi organizes content around the official HSK (Hanyu Shuiping
          Kaoshi) standard — the internationally recognized Chinese proficiency
          test:
        </p>

        <table className={styles.table}>
          <thead>
            <tr>
              <th>Level</th>
              <th>Name</th>
              <th>Vocabulary</th>
              <th>Target</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>HSK 1</td>
              <td>Beginner</td>
              <td>150 words</td>
              <td>Basic everyday expressions</td>
            </tr>
            <tr>
              <td>HSK 2</td>
              <td>Elementary</td>
              <td>300 words</td>
              <td>Simple daily conversations</td>
            </tr>
            <tr>
              <td>HSK 3</td>
              <td>Intermediate</td>
              <td>600 words</td>
              <td>Common situations & travel</td>
            </tr>
            <tr>
              <td>HSK 4</td>
              <td>Upper Intermediate</td>
              <td>1,200 words</td>
              <td>Fluent communication</td>
            </tr>
            <tr>
              <td>HSK 5</td>
              <td>Advanced</td>
              <td>2,500 words</td>
              <td>Complex texts & media</td>
            </tr>
            <tr>
              <td>HSK 6</td>
              <td>Mastery</td>
              <td>5,000 words</td>
              <td>Professional proficiency</td>
            </tr>
          </tbody>
        </table>

        <KeyPoint>
          Courses are currently available for HSK 1. Higher levels are in
          development.
        </KeyPoint>
      </section>

      <section className={styles.section}>
        <h3>First-Time Setup Checklist</h3>
        <ol className={styles.checklist}>
          <li>
            <strong>Set your default HSK level</strong> in Settings →
            Preferences to filter content to your current level.
          </li>
          <li>
            <strong>Adjust daily flashcard limit</strong> in Settings →
            Flashcards (default: 10 new cards/day).
          </li>
          <li>
            <strong>Visit the Library</strong> and add 10–20 items to your
            Learning List to seed your flashcard sessions.
          </li>
          <li>
            <strong>Try a Flashcards session</strong> to experience spaced
            repetition.
          </li>
          <li>
            <strong>Explore a Course lesson</strong> if you prefer structured
            guided learning.
          </li>
        </ol>
      </section>
    </>
  );
}

function DashboardSection() {
  return (
    <>
      <SectionTitle
        icon={LayoutDashboard}
        title="Dashboard"
        description="Your personal command center — an at-a-glance overview of your learning journey."
      />

      <section className={styles.section}>
        <h3>Overview Metrics</h3>
        <p>The top metric cards show your key learning indicators:</p>
        <ul className={styles.featureList}>
          <li>
            <strong>Attempts</strong> — Total exercise attempts recorded across
            all activities.
          </li>
          <li>
            <strong>Tracked Items</strong> — Unique characters and vocabulary
            you've interacted with.
          </li>
          <li>
            <strong>Active Days</strong> — Days on which you completed at least
            one exercise.
          </li>
        </ul>
        <KeyPoint>
          Click the <strong>Refresh</strong> button to update statistics
          immediately after a study session.
        </KeyPoint>
      </section>

      <section className={styles.section}>
        <h3>Recent Activity (7-Day Heatmap)</h3>
        <p>
          A visual bar chart showing your exercise attempts for each of the last
          seven days. Taller bars indicate more practice. This helps you build
          and maintain a consistent daily habit.
        </p>
        <ul className={styles.featureList}>
          <li>
            <strong>Total attempts</strong> and <strong>active days</strong>
            summaries at the bottom.
          </li>
          <li>Days with zero attempts show a minimal baseline bar.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Practice Focus</h3>
        <p>
          Displays items from your Learning List that are currently marked as
          <strong>Learning</strong> or <strong>Needs practice</strong>, sorted
          by priority:
        </p>
        <ul className={styles.featureList}>
          <li>
            <strong>Needs practice</strong> items (orange badge) appear first —
            these are items you've studied but the system suggests revisiting.
          </li>
          <li>
            <strong>Learning</strong> items (purple badge) follow — actively
            studied items.
          </li>
          <li>
            Each item shows character, pinyin, meaning, type, and attempt count.
          </li>
          <li>
            Click any item or the <strong>Open learning library</strong> link to
            manage your list.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Your Learning Space</h3>
        <p>Quick navigation cards to the main learning areas:</p>
        <ul className={styles.featureList}>
          <li>
            <NavHint to="/courses" label="Courses — Structured HSK lessons" />
          </li>
          <li>
            <NavHint
              to="/library/learning"
              label="Learning — Your personal study list"
            />
          </li>
          <li>
            <NavHint
              to="/library/vocabulary"
              label="Vocabulary — Browse the full dictionary"
            />
          </li>
          <li>
            <NavHint
              to="/statistics"
              label="Statistics — Detailed progress analytics"
            />
          </li>
        </ul>
      </section>
    </>
  );
}

function CoursesSection() {
  return (
    <>
      <SectionTitle
        icon={GraduationCap}
        title="Courses"
        description="Structured HSK-aligned lessons with vocabulary, writing, pronunciation, and grammar."
      />

      <section className={styles.section}>
        <h3>Course Overview</h3>
        <p>
          The Courses page displays all six HSK levels. Currently, HSK 1 is
          fully available with complete lessons. Higher levels show as "Coming
          soon" and will be unlocked as content is published.
        </p>
        <ul className={styles.featureList}>
          <li>
            Each level shows the HSK number, name, description, and vocabulary
            count.
          </li>
          <li>
            Available courses have a <strong>Start learning</strong> button.
          </li>
          <li>Locked courses display a lock icon and "Coming soon" label.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Course Detail Page</h3>
        <p>
          Clicking a course opens its detail view with all lessons listed in
          order. Each lesson shows:
        </p>
        <ul className={styles.featureList}>
          <li>Lesson number and title</li>
          <li>Description of what you'll learn</li>
          <li>
            Learning activities included (vocabulary, writing, pronunciation,
            grammar, etc.)
          </li>
          <li>A link to start the lesson</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Lesson Structure</h3>
        <p>
          Each lesson contains multiple activity types, presented in a
          recommended sequence:
        </p>
        <ol className={styles.steps}>
          <Step
            number={1}
            title="Vocabulary Exercise"
            description="Learn new words with recognition practice (Chinese → Meaning / Meaning → Chinese)"
          />
          <Step
            number={2}
            title="Guided Writing"
            description="Practice stroke order with visual guidance for each character"
          />
          <Step
            number={3}
            title="Memory Writing"
            description="Write characters from memory without stroke hints"
          />
          <Step
            number={4}
            title="Pronunciation / Listening"
            description="Tone training and audio recognition exercises"
          />
          <Step
            number={5}
            title="Grammar"
            description="Explanations of key grammar points with examples"
          />
          <Step
            number={6}
            title="Review"
            description="Summary vocabulary list for the lesson"
          />
        </ol>

        <KeyPoint>
          Your progress in each exercise is saved automatically. You can leave
          and return to a lesson anytime.
        </KeyPoint>
      </section>

      <section className={styles.section}>
        <h3>Exercise Types in Lessons</h3>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Activity</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Vocabulary</td>
              <td>Recognition drills with instant feedback</td>
            </tr>
            <tr>
              <td>Writing (Guided)</td>
              <td>Stroke-by-stroke character practice with outline</td>
            </tr>
            <tr>
              <td>Writing (Memory)</td>
              <td>Freehand writing from memory, then compare</td>
            </tr>
            <tr>
              <td>Pronunciation</td>
              <td>Record and compare your speech to native audio</td>
            </tr>
            <tr>
              <td>Listening</td>
              <td>Identify words from audio playback</td>
            </tr>
            <tr>
              <td>Grammar</td>
              <td>Read explanations and example sentences</td>
            </tr>
            <tr>
              <td>Review</td>
              <td>Lesson vocabulary summary with quick access</td>
            </tr>
          </tbody>
        </table>
      </section>
    </>
  );
}

function LibrarySection() {
  return (
    <>
      <SectionTitle
        icon={Library}
        title="Library"
        description="Your Chinese knowledge base — two tabs for browsing vocabulary and managing your personal learning collection."
      />

      <section className={styles.section}>
        <h3>Library Tabs</h3>
        <p>The Library has two main views, accessible via tabs at the top:</p>

        <div className={styles.tabComparison}>
          <div className={styles.tabCard}>
            <div className={styles.tabCardHeader}>
              <BookOpen size={18} />
              <h4>Learning</h4>
            </div>
            <p>
              Your personal collection. Only items you've explicitly added.
              Shows status badges (Learning / Needs practice / Known).
            </p>
          </div>
          <div className={styles.tabCard}>
            <div className={styles.tabCardHeader}>
              <Search size={18} />
              <h4>Vocabulary</h4>
            </div>
            <p>
              The full dictionary. Browse all HSK words with search, filters,
              and detailed entries. Add any item to your Learning List.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h3>Shared Features (Both Tabs)</h3>
        <ul className={styles.featureList}>
          <li>
            <strong>Search</strong> — Type Chinese characters, pinyin (with or
            without tone numbers), or English/Polish meanings.
          </li>
          <li>
            <strong>HSK Level Filter</strong> — Show "All levels" or filter to a
            specific HSK 1–6. Your default level from Settings is pre-selected.
          </li>
          <li>
            <strong>Click any item</strong> to open the detail panel on the
            right (desktop) or below (mobile).
          </li>
          <li>
            <strong>Pronunciation audio</strong> — Play native speaker
            recordings for every character and word.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Learning Tab — Your Collection</h3>
        <p>
          Displays only items you've added. Each card shows the current status:
        </p>
        <ul className={styles.featureList}>
          <li>
            <strong>Learning</strong> (purple) — Actively studying this item.
          </li>
          <li>
            <strong>Needs practice</strong> (orange) — Previously learned but
            flagged for review.
          </li>
          <li>
            <strong>Known</strong> (green, check icon) — Mastered, hidden from
            the main list but still tracked.
          </li>
        </ul>
        <p>
          Click the <strong>+ / ✓</strong> button in the detail panel to toggle
          an item's status. The cycle is: Not in list → Learning → Known →
          (remove) → Not in list.
        </p>

        <Tip>
          Items marked "Known" are hidden from the Learning tab by default but
          still count in your statistics and are available for flashcards.
        </Tip>
      </section>

      <section className={styles.section}>
        <h3>Vocabulary Tab — Full Dictionary</h3>
        <p>
          Browse the complete HSK vocabulary database. Statistics at the top
          show:
        </p>
        <ul className={styles.featureList}>
          <li>
            <strong>Total words</strong> in the dictionary
          </li>
          <li>
            <strong>Verified</strong> — Entries with reviewed Polish learning
            content
          </li>
          <li>
            <strong>Not reviewed</strong> — Entries pending verification
          </li>
        </ul>
        <p>The detail panel shows comprehensive information:</p>
        <ul className={styles.featureList}>
          <li>Simplified &amp; traditional characters</li>
          <li>All pinyin readings with tone numbers</li>
          <li>Traditional variants (if different)</li>
          <li>Multiple definitions (English/Polish)</li>
          <li>Example sentences with translations</li>
          <li>Learning notes (usage tips, mnemonics)</li>
          <li>Verification status badge</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Character Details (Learning Tab)</h3>
        <p>
          When viewing a character in the Learning tab, the detail panel
          includes:
        </p>
        <ul className={styles.featureList}>
          <li>Large character display with HSK level badge</li>
          <li>Pinyin with tone and audio playback</li>
          <li>Meaning (Polish)</li>
          <li>Radical, stroke count, tone category</li>
          <li>Example words using this character</li>
          <li>Add/remove from Learning List button</li>
        </ul>
      </section>
    </>
  );
}

function LearningListSection() {
  return (
    <>
      <SectionTitle
        icon={BookOpen}
        title="Learning List"
        description="Your personalized study collection — add items, track status, and feed the flashcard system."
      />

      <section className={styles.section}>
        <h3>What Is the Learning List?</h3>
        <p>
          The Learning List is your personal curriculum. It powers the
          <strong>Flashcards</strong> system (only items in your list appear
          there) and the <strong>Practice Focus</strong> panel on the Dashboard.
          Think of it as your "to-study" pile.
        </p>
      </section>

      <section className={styles.section}>
        <h3>Three Statuses</h3>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Status</th>
              <th>Badge</th>
              <th>Meaning</th>
              <th>Flashcard Eligibility</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Learning</td>
              <td>
                <span
                  className={styles.badge}
                  style={{
                    background: "var(--color-purple-background)",
                    color: "var(--color-purple)",
                  }}
                >
                  Learning
                </span>
              </td>
              <td>Actively studying; needs regular review</td>
              <td>✅ High priority for new cards &amp; reviews</td>
            </tr>
            <tr>
              <td>Needs practice</td>
              <td>
                <span
                  className={styles.badge}
                  style={{
                    background: "var(--color-orange-background)",
                    color: "var(--color-orange)",
                  }}
                >
                  Needs practice
                </span>
              </td>
              <td>Previously learned but flagged for extra review</td>
              <td>✅ Prioritized in review sessions</td>
            </tr>
            <tr>
              <td>Known</td>
              <td>
                <span
                  className={styles.badge}
                  style={{
                    background: "var(--color-green-background)",
                    color: "var(--color-green)",
                  }}
                >
                  Known
                </span>
              </td>
              <td>Mastered; hidden from main list but tracked</td>
              <td>⚠️ Only appears for due reviews, not new cards</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className={styles.section}>
        <h3>How to Add Items</h3>
        <ol className={styles.steps}>
          <Step
            number={1}
            title="Open Library → Vocabulary or Learning tab"
            description="Browse or search for characters/words"
          />
          <Step
            number={2}
            title="Click an item"
            description="Detail panel opens on the right"
          />
          <Step
            number={3}
            title="Click <strong>Add to learning list</strong> (+ icon)"
            description="Item enters with 'Learning' status"
          />
        </ol>
        <p>
          You can also add items directly from <strong>Course lessons</strong>—
          each lesson vocabulary list has an add button.
        </p>
      </section>

      <section className={styles.section}>
        <h3>Managing Your List</h3>
        <ul className={styles.featureList}>
          <li>
            <strong>Change status:</strong> Open detail panel → click the status
            button (cycles Learning → Known → Remove).
          </li>
          <li>
            <strong>Remove completely:</strong> From "Known" status, click once
            more to remove from list entirely.
          </li>
          <li>
            <strong>Search &amp; filter:</strong> Use the search box and HSK
            filter on the Learning tab to find specific items.
          </li>
          <li>
            <strong>Bulk actions:</strong> Not currently available — manage
            items individually.
          </li>
        </ul>

        <KeyPoint>
          Only items with <strong>Learning</strong> or{" "}
          <strong>Needs practice</strong> status are eligible for{" "}
          <strong>new</strong>
          flashcard introduction. "Known" items only appear when they're due for
          review.
        </KeyPoint>
      </section>

      <section className={styles.section}>
        <h3>Flashcard Integration</h3>
        <p>
          The Flashcards page reads directly from your Learning List. When you
          start a session:
        </p>
        <ul className={styles.featureList}>
          <li>Due reviews (any status) come first</li>
          <li>
            New cards are drawn from <strong>Learning</strong> items only
          </li>
          <li>Daily new card limit (Settings → Flashcards) controls pacing</li>
          <li>
            Two directions per item: Chinese → Meaning &amp; Meaning → Chinese
          </li>
        </ul>
      </section>
    </>
  );
}

function FlashcardsSection() {
  return (
    <>
      <SectionTitle
        icon={Layers}
        title="Flashcards"
        description="Intelligent spaced repetition powered by FSRS — the modern gold standard for memory scheduling."
      />

      <section className={styles.section}>
        <h3>How It Works</h3>
        <p>
          HanZi uses <strong>FSRS (Free Spaced Repetition Scheduler)</strong>, a
          state-of-the-art algorithm that predicts the optimal time to review
          each card based on your personal history. Unlike simple interval
          systems, FSRS adapts to your actual performance.
        </p>
        <ul className={styles.featureList}>
          <li>
            Each item in your Learning List generates <strong>two cards</strong>
            : Chinese → Meaning and Meaning → Chinese.
          </li>
          <li>Reviews are scheduled independently per direction.</li>
          <li>Due reviews always take priority over new cards.</li>
          <li>Daily new card limit (Settings) prevents overload.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Starting a Session</h3>
        <ol className={styles.steps}>
          <Step
            number={1}
            title="Open Flashcards page"
            description="Overview shows next review countdown and available cards"
          />
          <Step
            number={2}
            title="Click <strong>Start or resume learning</strong>"
            description="System builds a session from due reviews + new cards (up to daily limit)"
          />
          <Step
            number={3}
            title="See the question"
            description="Front of card: character/word or meaning (depending on direction)"
          />
          <Step
            number={4}
            title="Click <strong>Reveal answer</strong>"
            description="Back of card shows full details: character, pinyin, meaning, audio"
          />
          <Step
            number={5}
            title="Rate your recall"
            description="Choose Again / Hard / Good / Easy — this drives the scheduler"
          />
        </ol>
      </section>

      <section className={styles.section}>
        <h3>The Four Ratings</h3>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Rating</th>
              <th>When to Choose</th>
              <th>Effect on Schedule</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Again</strong>
              </td>
              <td>Forgot completely or wrong answer</td>
              <td>Resets interval; card returns very soon (minutes/hours)</td>
            </tr>
            <tr>
              <td>
                <strong>Hard</strong>
              </td>
              <td>Recalled with significant effort</td>
              <td>Shortens interval; more frequent reviews</td>
            </tr>
            <tr>
              <td>
                <strong>Good</strong>
              </td>
              <td>Correct recall with normal effort</td>
              <td>Standard interval increase (default expectation)</td>
            </tr>
            <tr>
              <td>
                <strong>Easy</strong>
              </td>
              <td>Instant, effortless recall</td>
              <td>Lengthens interval significantly; fewer future reviews</td>
            </tr>
          </tbody>
        </table>

        <Tip>
          Be honest with ratings. <strong>Good</strong> is the intended default
          for successful recalls. Reserve <strong>Easy</strong> for truly
          instant recognition.
        </Tip>
      </section>

      <section className={styles.section}>
        <h3>Session Features</h3>
        <ul className={styles.featureList}>
          <li>
            <strong>Progress bar</strong> — Shows completed / total cards in
            current session.
          </li>
          <li>
            <strong>Direction badge</strong> — "Chinese → Meaning" or "Meaning →
            Chinese" for each card.
          </li>
          <li>
            <strong>Expand meaning</strong> — Toggle full definition on answer
            side.
          </li>
          <li>
            <strong>Audio playback</strong> — Hear pronunciation on answer
            reveal.
          </li>
          <li>
            <strong>Session persistence</strong> — Leave mid-session and resume
            later; progress is saved.
          </li>
          <li>
            <strong>Next review countdown</strong> — Overview shows time until
            next card becomes due.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Flashcard Statistics</h3>
        <p>
          Detailed flashcard analytics are available in the
          <strong>Statistics → Flashcards</strong> section, including:
        </p>
        <ul className={styles.featureList}>
          <li>Retention rate &amp; average ease factor</li>
          <li>Reviews today / this week / this month</li>
          <li>New cards learned vs. reviews completed</li>
          <li>Upcoming review forecast</li>
          <li>Card state distribution (New, Learning, Review, Relearning)</li>
        </ul>
      </section>
    </>
  );
}

function WritingSection() {
  return (
    <>
      <SectionTitle
        icon={PenLine}
        title="Writing Practice"
        description="Master Chinese character stroke order with guided tracing and memory writing modes."
      />

      <section className={styles.section}>
        <h3>Character Selector</h3>
        <p>
          Choose any character from the built-in library (HSK 1–6 characters).
          The dropdown shows: character, pinyin, meaning, stroke count, and HSK
          level.
        </p>
        <KeyPoint>
          The character library is separate from your Learning List — you can
          practice writing any character anytime, not just ones you've added.
        </KeyPoint>
      </section>

      <section className={styles.section}>
        <h3>Writing Workspace</h3>
        <p>The main practice area provides a canvas for drawing characters:</p>
        <ul className={styles.featureList}>
          <li>
            <strong>Guided mode (default):</strong> Shows the character outline
            with numbered stroke order. Trace each stroke in sequence.
          </li>
          <li>
            <strong>Stroke feedback:</strong> Real-time validation — correct
            strokes turn green, incorrect ones red.
          </li>
          <li>
            <strong>Stroke counter:</strong> Shows current stroke number / total
            strokes.
          </li>
          <li>
            <strong>Undo / Clear:</strong> Remove last stroke or reset canvas.
          </li>
          <li>
            <strong>Show/Hide outline:</strong> Toggle the reference outline to
            test memory.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Session Tracking</h3>
        <p>Each writing attempt is recorded with:</p>
        <ul className={styles.featureList}>
          <li>Character practiced</li>
          <li>Timestamp</li>
          <li>Stroke-by-stroke accuracy</li>
          <li>Total time taken</li>
        </ul>
        <p>
          History appears below the workspace, grouped by character. Click any
          past session to see detailed stroke analysis.
        </p>
      </section>

      <section className={styles.section}>
        <h3>Writing History</h3>
        <p>The history panel shows:</p>
        <ul className={styles.featureList}>
          <li>All practiced characters with attempt counts</li>
          <li>Average accuracy per character</li>
          <li>Stroke mistake chart — which strokes you miss most often</li>
          <li>Session details: individual stroke timings and correctness</li>
        </ul>
        <Tip>
          Use the history to identify characters needing more practice, then add
          them to your Learning List for flashcard review.
        </Tip>
      </section>

      <section className={styles.section}>
        <h3>Writing in Courses</h3>
        <p>
          Lessons include two writing exercise types that feed into the same
          history system:
        </p>
        <ul className={styles.featureList}>
          <li>
            <strong>Guided Writing</strong> — Stroke order with outline (same as
            standalone)
          </li>
          <li>
            <strong>Memory Writing</strong> — Write from memory, then compare to
            model
          </li>
        </ul>
      </section>
    </>
  );
}

function StatisticsSection() {
  return (
    <>
      <SectionTitle
        icon={ChartNoAxesCombined}
        title="Statistics"
        description="Comprehensive analytics to understand your learning patterns and identify areas for improvement."
      />

      <section className={styles.section}>
        <h3>Overview Metrics</h3>
        <p>Four key indicators at the top:</p>
        <ul className={styles.featureList}>
          <li>
            <strong>Total Attempts</strong> — All exercise attempts ever
            recorded
          </li>
          <li>
            <strong>Items Studied</strong> — Unique characters &amp; vocabulary
            touched
          </li>
          <li>
            <strong>Tracked Sessions</strong> — Sessions with recorded activity
          </li>
          <li>
            <strong>Total Records</strong> — Includes status changes
            (Learning/Known transitions)
          </li>
        </ul>
        <KeyPoint>
          Hover the <strong>help icon (ⓘ)</strong> next to any metric for a
          detailed explanation of how it's calculated.
        </KeyPoint>
      </section>

      <section className={styles.section}>
        <h3>Learning Activity Heatmap (52 Weeks)</h3>
        <p>
          A GitHub-style contribution calendar showing your daily exercise
          volume for up to one year:
        </p>
        <ul className={styles.featureList}>
          <li>
            Each square = one day; color intensity = attempt count (4 levels)
          </li>
          <li>Month labels at top</li>
          <li>Hover/tap any day for exact date and attempt count</li>
          <li>Legend: Less → More</li>
          <li>Summary: total attempts recorded in the visible period</li>
        </ul>
        <Tip>
          The heatmap starts from your first recorded activity. Consistent daily
          practice creates a solid streak visualization.
        </Tip>
      </section>

      <section className={styles.section}>
        <h3>Exercise Type Breakdown</h3>
        <p>
          Compares the three core exercise types across attempts, accuracy, and
          practice share:
        </p>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Exercise</th>
              <th>Metric</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Vocabulary Recognition</td>
              <td>Answer Accuracy %</td>
              <td>Correct answers / total answers</td>
            </tr>
            <tr>
              <td>Guided Writing</td>
              <td>Stroke Accuracy %</td>
              <td>Correct strokes / total evaluated strokes</td>
            </tr>
            <tr>
              <td>Memory Writing</td>
              <td>Stroke Accuracy %</td>
              <td>Correct strokes / total evaluated strokes</td>
            </tr>
          </tbody>
        </table>
        <ul className={styles.featureList}>
          <li>
            <strong>Practice Share</strong> — % of all attempts belonging to
            this type (distribution, not performance)
          </li>
          <li>Progress bar visualizes share proportion</li>
          <li>Help tooltips explain each metric in detail</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>What Needs More Practice (Personal Practice Plan)</h3>
        <p>
          Rankings of your most challenging items,{" "}
          <strong>separately per exercise type</strong> (top 8 each):
        </p>
        <ul className={styles.featureList}>
          <li>
            <strong>Vocabulary Recognition</strong> — Lowest answer accuracy
          </li>
          <li>
            <strong>Guided Writing</strong> — Lowest stroke accuracy
          </li>
          <li>
            <strong>Memory Writing</strong> — Lowest stroke accuracy
          </li>
        </ul>
        <p>Each entry shows:</p>
        <ul className={styles.featureList}>
          <li>Character/word with pinyin &amp; meaning</li>
          <li>HSK level badge</li>
          <li>Attempt count &amp; accuracy percentage</li>
          <li>
            Difficulty bar (visual) &amp; label: "Needs attention" / "Worth
            practising" / "Making progress"
          </li>
          <li>Last attempt date</li>
          <li>
            Detailed breakdown (e.g., "8 correct · 2 incorrect" or "3 perfect ·
            45/52 strokes")
          </li>
        </ul>
        <KeyPoint>
          Rankings are independent per exercise type. An item may rank high in
          writing but low in recognition — this tells you exactly which skill to
          practice.
        </KeyPoint>
      </section>

      <section className={styles.section}>
        <h3>Flashcard Statistics</h3>
        <p>Dedicated FSRS analytics panel showing:</p>
        <ul className={styles.featureList}>
          <li>Retention rate &amp; average ease factor</li>
          <li>Review workload: today / this week / this month</li>
          <li>New cards learned vs. reviews completed</li>
          <li>Upcoming review forecast (next 7/30 days)</li>
          <li>Card state distribution: New, Learning, Review, Relearning</li>
          <li>
            Learning direction breakdown (Chinese→Meaning vs Meaning→Chinese)
          </li>
        </ul>
      </section>
    </>
  );
}

function SettingsSection() {
  return (
    <>
      <SectionTitle
        icon={Settings}
        title="Settings"
        description="Personalize your HanZi experience and manage account synchronization."
      />

      <section className={styles.section}>
        <h3>Account</h3>
        <p>Read-only view of your authenticated account:</p>
        <ul className={styles.featureList}>
          <li>Email address</li>
          <li>Authentication status</li>
          <li>Sign out button (in Sidebar profile area)</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3>Preferences</h3>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Setting</th>
              <th>Options</th>
              <th>Effect</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Default HSK Level</td>
              <td>All levels, HSK 1–6</td>
              <td>
                Pre-selects filter in Library (Learning &amp; Vocabulary tabs)
                and Course lists
              </td>
            </tr>
            <tr>
              <td>New Flashcards Per Day</td>
              <td>0–50 (default: 10)</td>
              <td>
                Maximum <strong>new</strong> cards introduced in a flashcard
                session. Due reviews are unlimited.
              </td>
            </tr>
          </tbody>
        </table>

        <Tip>
          Lower the daily limit if you feel overwhelmed; increase it if you want
          faster progress. Reviews are never capped.
        </Tip>
      </section>

      <section className={styles.section}>
        <h3>Data Synchronization</h3>
        <p>
          Your settings and learning data are stored in your Supabase account
          and sync automatically:
        </p>
        <ul className={styles.featureList}>
          <li>
            <strong>Status indicator</strong> — Shows "Settings synchronized"
            with last update timestamp
          </li>
          <li>
            <strong>Refresh button</strong> — Force a sync if you suspect stale
            data
          </li>
          <li>
            Learning records, flashcard schedules, and writing history all sync
            across devices
          </li>
        </ul>
        <KeyPoint>
          HanZi requires an internet connection for full functionality. Data is
          tied to your user account, not the browser.
        </KeyPoint>
      </section>
    </>
  );
}

function FAQSection() {
  const faqs = [
    {
      q: "How do I start learning Chinese with HanZi?",
      a: "Begin at the Library → Vocabulary tab. Search for HSK 1 words, click 'Add to learning list' on 10–20 items, then go to Flashcards and start a session. Alternatively, start with Courses → HSK 1 → Lesson 1 for structured guidance.",
    },
    {
      q: "What's the difference between the Learning tab and Vocabulary tab?",
      a: "Learning tab = your personal collection (only items you added). Vocabulary tab = the full dictionary (all HSK words). Use Vocabulary to discover, Learning to manage.",
    },
    {
      q: "Why aren't my flashcards showing new cards?",
      a: "Check: (1) You have items in your Learning List with 'Learning' status. (2) Daily new card limit in Settings → Flashcards isn't set to 0. (3) You don't have many due reviews — due reviews always come first.",
    },
    {
      q: "What do the Flashcard ratings mean?",
      a: "Again = forgot completely (resets interval). Hard = recalled with effort (shorter interval). Good = normal recall (standard interval). Easy = instant recall (longer interval). Be honest — the algorithm depends on accurate ratings.",
    },
    {
      q: "How does the writing practice evaluate my strokes?",
      a: "In guided mode, each stroke is compared to the reference in real-time. Correct direction, order, and position turn green; deviations turn red. Memory writing mode lets you write freely, then shows the reference for comparison.",
    },
    {
      q: "Can I use HanZi offline?",
      a: "HanZi requires an internet connection for authentication, data sync, and audio playback. Some cached content may work briefly offline, but full functionality needs connectivity.",
    },
    {
      q: "How is my progress saved?",
      a: "All learning records, flashcard schedules (FSRS parameters), writing history, and settings are saved to your Supabase account automatically. You can switch devices and continue seamlessly.",
    },
    {
      q: "What HSK levels are available?",
      a: "Currently HSK 1 is fully implemented with complete lessons. HSK 2–6 are visible in the course list but marked 'Coming soon' — content is being developed.",
    },
    {
      q: "How do I change my default HSK level filter?",
      a: "Settings → Preferences → Default HSK level. This changes the pre-selected filter in Library tabs and course views.",
    },
    {
      q: "Why does the heatmap not show all 52 weeks?",
      a: "The heatmap displays from your first recorded activity up to today (max 52 weeks). If you're new, it shows fewer weeks. It expands automatically as you continue learning.",
    },
    {
      q: "Can I reset my flashcard progress for an item?",
      a: "Not directly in the current UI. You can remove the item from your Learning List and re-add it, which creates fresh flashcards with default FSRS parameters.",
    },
  ];

  return (
    <>
      <SectionTitle
        icon={HelpCircle}
        title="Frequently Asked Questions"
        description="Quick answers to common questions about using HanZi."
      />

      <section className={styles.section}>
        <div className={styles.faqList}>
          {faqs.map((faq, index) => (
            <details key={index} className={styles.faqItem}>
              <summary className={styles.faqQuestion}>
                <span>{faq.q}</span>
                <ChevronDown size={16} className={styles.faqChevron} />
              </summary>
              <div className={styles.faqAnswer}>
                <p>{faq.a}</p>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h3>Still Have Questions?</h3>
        <p>
          HanZi is actively developed. If you encounter a bug, have a feature
          request, or need help not covered here, please reach out through the
          project's GitHub repository.
        </p>
        <Tip>
          Check the <strong>Statistics</strong> page — the help tooltips (ⓘ)
          next to each metric explain exactly how numbers are calculated.
        </Tip>
      </section>
    </>
  );
}
