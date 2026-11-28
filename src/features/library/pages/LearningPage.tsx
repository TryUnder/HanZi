import { useState } from "react";
import { BookOpen, RefreshCw, Search } from "lucide-react";

import { useLibrary } from "../hooks/useLibrary";
import { CharacterCard } from "../components/CharacterCard";
import { CharacterDetails } from "../components/CharacterDetails";
import { VocabularyCard } from "../components/VocabularyCard";
import { VocabularyDetails } from "../components/VocabularyDetails";
import { LibraryTabs } from "../components/LibraryTabs";

import type { HskLevel } from "../types/character";
import type { HskLevelFilter } from "../../../shared/domain/types/hsk";

import { useUserSettings } from "../../settings/presentation/hooks/useUserSettings";
import { getDefaultHskLevel } from "../../settings/domain/rules/userSettingsValidation";

import styles from "./LibraryPage.module.css";

export function LearningPage() {
  const { settings, isLoading } = useUserSettings();

  if (isLoading) {
    return (
      <div className={styles.page}>
        <p>Loading your preferences...</p>
      </div>
    );
  }

  return <LearningPageContent defaultLevel={getDefaultHskLevel(settings)} />;
}

interface LearningPageContentProps {
  readonly defaultLevel: HskLevelFilter;
}

function LearningPageContent({ defaultLevel }: LearningPageContentProps) {
  const {
    search,
    setSearch,
    selectedLevel,
    setSelectedLevel,
    learningItems,
    learningItemCount,
    toggleLearningItem,
    isLoading,
    error,
    refreshStatuses,
  } = useLibrary(defaultLevel);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const selectedItem =
    learningItems.find(
      (item) => `${item.kind}:${item.reference.id}` === selectedKey,
    ) ??
    learningItems[0] ??
    null;

  function handleLevelChange(value: string) {
    setSelectedLevel(value === "all" ? "all" : (Number(value) as HskLevel));
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>YOUR LEARNING COLLECTION</span>
          <h1>Learning</h1>
          <p>
            Characters, words and expressions you are currently learning or want
            to practise again.
          </p>
        </div>

        <div className={styles.libraryCount}>
          <BookOpen size={19} />
          <div>
            <strong>{isLoading ? "…" : learningItemCount}</strong>
            <span>items in your learning list</span>
          </div>
        </div>
      </header>

      <LibraryTabs />

      {error && (
        <div className={styles.errorMessage} role="alert">
          <p>{error}</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={() => void refreshStatuses()}
            disabled={isLoading}
          >
            <RefreshCw size={14} />
            Try again
          </button>
        </div>
      )}

      <section className={styles.toolbar} aria-label="Learning filters">
        <label className={styles.searchBox}>
          <Search size={18} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search Chinese, Pinyin or meaning..."
            aria-label="Search learning items"
          />
        </label>

        <label className={styles.levelFilter}>
          <span>HSK level</span>
          <select
            value={selectedLevel}
            onChange={(event) => handleLevelChange(event.target.value)}
          >
            <option value="all">All levels</option>
            {[1, 2, 3, 4, 5, 6].map((level) => (
              <option key={level} value={level}>
                HSK {level}
              </option>
            ))}
          </select>
        </label>
      </section>

      <div className={styles.libraryLayout}>
        <section className={styles.resultsSection}>
          <div className={styles.resultsHeader}>
            <h2>Your learning list</h2>
            <span>{learningItems.length} results</span>
          </div>

          {learningItems.length > 0 ? (
            <div className={styles.characterGrid}>
              {learningItems.map((item) => {
                const key = `${item.kind}:${item.reference.id}`;
                const isSelected =
                  selectedItem?.reference.id === item.reference.id &&
                  selectedItem.kind === item.kind;

                if (item.kind === "character") {
                  return (
                    <CharacterCard
                      key={key}
                      character={item.data}
                      isLearned
                      isSelected={isSelected}
                      onSelect={() => setSelectedKey(key)}
                    />
                  );
                }

                return (
                  <VocabularyCard
                    key={key}
                    vocabulary={item.data}
                    isSelected={isSelected}
                    onSelect={() => setSelectedKey(key)}
                  />
                );
              })}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <BookOpen size={25} />
              <h3>
                {isLoading
                  ? "Loading your learning list..."
                  : "Your learning list is empty"}
              </h3>
              <p>
                {isLoading
                  ? "Your learning items will appear here."
                  : "Add characters, words or expressions to your learning list from your lessons or other learning activities."}
              </p>
            </div>
          )}
        </section>

        {selectedItem?.kind === "character" && (
          <CharacterDetails
            character={selectedItem.data}
            isLearned
            isDisabled={isLoading}
            onToggleLearned={() =>
              void toggleLearningItem(selectedItem.reference)
            }
          />
        )}

        {selectedItem?.kind === "vocabulary" && (
          <VocabularyDetails
            vocabulary={selectedItem.data}
            isInLearningList
            isDisabled={isLoading}
            onToggleLearning={() =>
              void toggleLearningItem(selectedItem.reference)
            }
          />
        )}
      </div>
    </div>
  );
}
