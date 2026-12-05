import {
  ChartNoAxesCombined,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Library,
  Mic,
} from "lucide-react";

export const MAIN_NAVIGATION = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Statistics", path: "/statistics", icon: ChartNoAxesCombined },
  { label: "Courses", path: "/courses", icon: GraduationCap },
  { label: "Pronunciation", path: "/pronunciation", icon: Mic },
  { label: "Flashcards", path: "/flashcards", icon: Layers },
  { label: "Library", path: "/library", icon: Library },
] as const;
