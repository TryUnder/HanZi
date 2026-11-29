
import { BookOpen, Lock, Play } from "lucide-react";
import { Link } from "react-router";
import { getAllCourses } from "../repositories/courseRepository";
import styles from "./CoursesPage.module.css";

const levels = [
  {
    level: 1,
    name: "Beginner",
    description: "Essential vocabulary and everyday expressions.",
    vocabulary: "150 words",
  },
  {
    level: 2,
    name: "Elementary",
    description: "Simple conversations and everyday situations.",
    vocabulary: "300 words",
  },
  {
    level: 3,
    name: "Intermediate",
    description: "Developing communication skills for common situations.",
    vocabulary: "600 words",
  },
  {
    level: 4,
    name: "Upper Intermediate",
    description: "More fluent communication and a broader vocabulary.",
    vocabulary: "1,200 words",
  },
  {
    level: 5,
    name: "Advanced",
    description: "Understanding more complex texts.",
    vocabulary: "2,500 words",
  },
  {
    level: 6,
    name: "Mastery",
    description: "Advanced communication in Chinese.",
    vocabulary: "5,000 words",
  },
];

export function CoursesPage() {
  const courses = getAllCourses();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>YOUR LEARNING PATH</span>
          <h1>Chinese courses</h1>
          <p>
            Choose your HSK level and develop your Chinese skills step by step.
          </p>
        </div>

        <div className={styles.levelSummary}>
          <BookOpen size={20} />
          <span>6 HSK levels</span>
        </div>
      </header>

      <section className={styles.grid}>
        {levels.map((item) => {
          const course = courses.find((entry) => entry.level === item.level);

          const isAvailable = Boolean(course);

          return (
            <article
              key={item.level}
              className={`${styles.card} ${
                isAvailable ? styles.available : styles.locked
              }`}
            >
              <div className={styles.cardTop}>
                <span className={styles.levelLabel}>HSK LEVEL</span>
                <span className={styles.levelNumber}>{item.level}</span>
              </div>

              <div className={styles.cardContent}>
                <h2>{item.name}</h2>
                <p>{item.description}</p>
              </div>

              <div className={styles.cardFooter}>
                <span>{item.vocabulary}</span>

                {course ? (
                  <Link to={`/courses/${course.id}`} className={styles.action}>
                    <Play size={15} />
                    Start learning
                  </Link>
                ) : (
                  <span className={styles.lockedLabel}>
                    <Lock size={14} />
                    Coming soon
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
