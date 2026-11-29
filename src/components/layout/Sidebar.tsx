import { useEffect, useState } from "react";
import {
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Layers,
  Library,
  LogOut,
  Settings,
  ChartNoAxesCombined,
  Sparkles,
} from "lucide-react";
import { NavLink, useLocation } from "react-router";

import { useAuth } from "../../features/auth/hooks/useAuth";
import { flashcardSessionService } from "../../app/services/flashcardSessionService";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  isOpen: boolean;
  onNavigate: () => void;
}

const navigation = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Statistics", path: "/statistics", icon: ChartNoAxesCombined },
  { label: "Courses", path: "/courses", icon: GraduationCap },
  { label: "Flashcards", path: "/flashcards", icon: Layers },
  { label: "Library", path: "/library", icon: Library },
];

const FLASHCARD_AVAILABILITY_CHANGED_EVENT = "flashcards:availability-changed";

export function Sidebar({ isOpen, onNavigate }: SidebarProps) {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const [flashcardCount, setFlashcardCount] = useState<number | null>(null);

  const sidebarClassName = [styles.sidebar, isOpen ? styles.sidebarOpen : ""]
    .filter(Boolean)
    .join(" ");

  const getNavLinkClassName = ({ isActive }: { isActive: boolean }) =>
    [styles.navItem, isActive ? styles.active : ""].filter(Boolean).join(" ");

  const email = user?.email ?? "Signed in";
  const metadataName = user?.user_metadata?.display_name;
  const displayName =
    typeof metadataName === "string" && metadataName.trim()
      ? metadataName
      : email.split("@")[0];

  const avatarInitial = (displayName ?? "U").charAt(0).toUpperCase() || "U";

  useEffect(() => {
    let isMounted = true;

    async function refreshFlashcardCount() {
      if (!user) {
        setFlashcardCount(null);
        return;
      }

      try {
        const service = await flashcardSessionService;
        const availability = await service.getMyLearningAvailability();

        if (isMounted) {
          setFlashcardCount(availability.totalCount);
        }
      } catch {
        if (isMounted) {
          setFlashcardCount(null);
        }
      }
    }

    void refreshFlashcardCount();

    window.addEventListener(
      FLASHCARD_AVAILABILITY_CHANGED_EVENT,
      refreshFlashcardCount,
    );

    return () => {
      isMounted = false;
      window.removeEventListener(
        FLASHCARD_AVAILABILITY_CHANGED_EVENT,
        refreshFlashcardCount,
      );
    };
  }, [user, location.pathname]);

  function handleSignOut() {
    void signOut();
  }

  return (
    <aside className={sidebarClassName}>
      <div className={styles.brand}>
        <div className={styles.brandSymbol}>汉</div>
        <div>
          <div className={styles.brandName}>HanZi</div>
          <div className={styles.brandSubtitle}>CHINESE STUDIO</div>
        </div>
      </div>

      <div className={styles.sidebarLabel}>MENU</div>

      <nav className={styles.navigation} aria-label="Main navigation">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onNavigate}
            className={getNavLinkClassName}
          >
            <Icon size={19} strokeWidth={1.8} />
            <span>{label}</span>

            {label === "Flashcards" &&
              flashcardCount !== null &&
              flashcardCount > 0 && (
                <span
                  className={styles.navCount}
                  aria-label={`${flashcardCount} flashcards available`}
                  title={`${flashcardCount} flashcards available`}
                >
                  {flashcardCount}
                </span>
              )}
          </NavLink>
        ))}
      </nav>

      <div className={styles.sidebarBottom}>
        <div className={styles.sidebarLabel}>PREFERENCES</div>

        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={getNavLinkClassName}
        >
          <Settings size={19} strokeWidth={1.8} />
          <span>Settings</span>
        </NavLink>

        <NavLink
          to="/help"
          onClick={onNavigate}
          className={getNavLinkClassName}
        >
          <HelpCircle size={19} strokeWidth={1.8} />
          <span>Help center</span>
        </NavLink>

        <div className={styles.sidebarCard}>
          <div className={styles.sidebarCardIcon}>
            <Sparkles size={18} />
          </div>
          <strong>Keep learning!</strong>
          <p>Small steps every day lead to big progress.</p>
          <div className={styles.sidebarCardDecoration}>学习</div>
        </div>

        <div className={styles.profile}>
          <div className={styles.avatar}>{avatarInitial}</div>

          <div className={styles.profileInfo}>
            <strong>{displayName}</strong>
            <span title={email}>{email}</span>
          </div>

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
