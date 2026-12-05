import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";

import { AppRouter } from "../../../../app/router";
import { MAIN_NAVIGATION } from "../../../../components/layout/navigation";
import { Sidebar } from "../../../../components/layout/Sidebar";
import { Topbar } from "../../../../components/layout/Topbar";
import { AuthContext, type AuthContextValue } from "../../../auth/application/auth-context";
import { PronunciationPlayer } from "../../../speaking/components/PronunciationPlayer";
import { PronunciationLabPage } from "./PronunciationLabPage";

const AUTH_VALUE: AuthContextValue = {
  user: null,
  session: null,
  isLoading: false,
  signIn: vi.fn(async () => ({ error: null })),
  signOut: vi.fn(async () => ({ error: null })),
};

describe("Pronunciation Lab UI, audio player, and navigation integration", () => {
  it("preserves blob: URLs and reference audio paths in PronunciationPlayer", () => {
    const blobHtml = renderToStaticMarkup(
      <PronunciationPlayer
        audioUrl="blob:http://localhost:5173/user-recording"
        text="你好"
        label="User recording"
      />,
    );
    expect(blobHtml).toContain('src="blob:http://localhost:5173/user-recording"');

    const refHtml = renderToStaticMarkup(
      <PronunciationPlayer
        audioUrl="/audio/characters/ni.mp3"
        text="你"
        label="你"
      />,
    );
    expect(refHtml).toContain("Play 你");
    expect(refHtml).toContain("<audio");
  });

  it("exposes Pronunciation Lab in main navigation and renders active state in Sidebar and Topbar", () => {
    const navItem = MAIN_NAVIGATION.find(
      (item) => item.path === "/pronunciation",
    );
    expect(navItem).toBeDefined();
    expect(navItem?.label).toBe("Pronunciation");

    const layoutHtml = renderToStaticMarkup(
      <AuthContext.Provider value={AUTH_VALUE}>
        <MemoryRouter initialEntries={["/pronunciation"]}>
          <Sidebar isOpen={false} onNavigate={() => {}} />
          <Topbar onMenuClick={() => {}} />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(layoutHtml).toContain('href="/pronunciation"');
    expect(layoutHtml).toContain("Pronunciation");
    expect(layoutHtml).toContain("Pronunciation Lab");
  });

  it("renders PronunciationLabPage workflow, target material, recorder controls, and status states", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/pronunciation"]}>
        <PronunciationLabPage />
      </MemoryRouter>,
    );

    expect(html).toContain("Pronunciation Lab");
    expect(html).toContain("Select");
    expect(html).toContain("Listen");
    expect(html).toContain("Understand");
    expect(html).toContain("Record");
    expect(html).toContain("Compare");
    expect(html).toContain("Analyze");
    expect(html).toContain("Improve");
    expect(html).toContain("Progress");
    expect(html).toContain("Course lessons");
    expect(html).toContain("Learning list");
    expect(html).toContain("Analyze pronunciation");
  });

  it("mounts /pronunciation inside AppRouter for authenticated users", () => {
    const authedValue: AuthContextValue = {
      ...AUTH_VALUE,
      user: { id: "user-1", email: "learner@example.com" } as User,
    };

    const routerHtml = renderToStaticMarkup(
      <AuthContext.Provider value={authedValue}>
        <MemoryRouter initialEntries={["/pronunciation"]}>
          <AppRouter />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(routerHtml).toContain("Pronunciation Lab");
    expect(routerHtml).toContain('href="/pronunciation"');
  });
});
