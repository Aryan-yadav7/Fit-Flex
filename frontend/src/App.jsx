import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Dumbbell,
  FolderKanban,
  Moon,
  Sun,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { api } from "./api/client";
import { AuthModal } from "./components/AuthModal";
import { ProfileSetupModal } from "./components/ProfileSetupModal";
import { SessionInspectorModal } from "./components/SessionInspectorModal";
import { FriendsView } from "./views/FriendsView";
import { LibraryView } from "./views/LibraryView";
import { ProfileView } from "./views/ProfileView";
import { ProgressView } from "./views/ProgressView";
import { TrainView } from "./views/TrainView";

const DRAFT_KEY = "ironlog_active_draft_v2";
const THEME_KEY = "ironlog_theme_v2";

const TABS = [
  { id: "profile", label: "Profile", Icon: User },
  { id: "train", label: "Train", Icon: Dumbbell },
  { id: "progress", label: "Progress", Icon: TrendingUp },
  { id: "friends", label: "Friends", Icon: Users },
  { id: "library", label: "Library", Icon: FolderKanban },
];

function loadInitialDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [tab, setTab] = useState("profile");
  const [trainSubTab, setTrainSubTab] = useState("workout");
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || "light");

  const [auth, setAuth] = useState(null);
  const [overview, setOverview] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [routines, setRoutines] = useState([]);

  const [draft, setDraft] = useState(loadInitialDraft);
  const [toasts, setToasts] = useState([]);

  const [authModal, setAuthModal] = useState({ open: false, mode: "login", prefillEmail: "" });
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [inspectSession, setInspectSession] = useState(null);

  const toast = useCallback((message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (draft) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } else {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [draft]);

  const loadBaseData = useCallback(async () => {
    const [au, ov, ex, rt] = await Promise.all([
      api("/api/auth/me"),
      api("/api/overview"),
      api("/api/exercises"),
      api("/api/routines"),
    ]);
    setAuth(au);
    setOverview(ov);
    setExercises(ex);
    setRoutines(rt);
  }, []);

  useEffect(() => {
    loadBaseData().catch((err) => toast(err.message));
    const params = new URLSearchParams(window.location.search);
    if (params.get("verified") === "1") {
      toast("Email verified! Welcome to Fit&Flex.");
      window.history.replaceState({}, "", "/");
    }
  }, [loadBaseData, toast]);

  async function handleInspectSession(sessionId) {
    try {
      const detail = await api(`/api/sessions/${encodeURIComponent(sessionId)}`);
      setInspectSession(detail);
    } catch (err) {
      toast(err.message);
    }
  }

  const user = auth?.user;
  const authLabel = user && !user.is_local_default ? `@${user.username}` : "Sign In / Verify";
  const stats = overview?.stats;
  const bwLatest = overview?.bodyweight?.latest_kg;

  return (
    <div className="app-layout">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark">
              <Activity size={17} strokeWidth={1.8} />
            </span>
            <div>
              <div className="brand-name">Fit&amp;Flex</div>
              <div className="brand-sub">Training &amp; Analytics</div>
            </div>
          </div>

          <nav className="side-nav">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`side-link ${tab === id ? "active" : ""}`}
                onClick={() => setTab(id)}
              >
                <span className="nav-icon">
                  <Icon size={17} strokeWidth={1.6} />
                </span>
                <span>{label}</span>
                {id === "train" && draft && <span className="live-dot" title="Active workout" />}
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-metrics">
            <div className="sidebar-metric-row">
              <span className="muted-label">This week</span>
              <span className="num">{stats ? `${stats.sessions_this_week} sessions` : "—"}</span>
            </div>
            <div className="sidebar-metric-row">
              <span className="muted-label">Streak</span>
              <span className="num">{stats ? `${stats.weekly_streak} wk` : "—"}</span>
            </div>
            <div className="sidebar-metric-row">
              <span className="muted-label">Bodyweight</span>
              <span className="num">{bwLatest ? `${bwLatest} kg` : "—"}</span>
            </div>
          </div>

          <div className="sidebar-actions">
            <button
              type="button"
              className="side-link"
              onClick={() =>
                setAuthModal({
                  open: true,
                  mode: user && !user.is_local_default ? "account" : "login",
                  prefillEmail: "",
                })
              }
            >
              <span className="nav-icon">
                <User size={16} strokeWidth={1.6} />
              </span>
              <span>{authLabel}</span>
            </button>

            <button
              type="button"
              className="side-link"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            >
              <span className="nav-icon">
                {theme === "dark" ? (
                  <Sun size={16} strokeWidth={1.6} />
                ) : (
                  <Moon size={16} strokeWidth={1.6} />
                )}
              </span>
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </button>
          </div>
        </div>
      </aside>

      <header className="mobile-header">
        <div className="brand">
          <span className="brand-mark">
            <Activity size={17} strokeWidth={1.8} />
          </span>
          <span className="brand-name">Fit&amp;Flex</span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              setAuthModal({
                open: true,
                mode: user && !user.is_local_default ? "account" : "login",
                prefillEmail: "",
              })
            }
          >
            {authLabel}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      <main className="workspace">
        <div className="workspace-inner">
          {tab === "profile" && (
            <ProfileView
              overview={overview}
              onOpenSetup={() => setSetupModalOpen(true)}
              onStartWorkout={() => {
                setTrainSubTab("workout");
                setTab("train");
              }}
              onRefresh={loadBaseData}
              onInspectSession={handleInspectSession}
              toast={toast}
            />
          )}

          {tab === "train" && (
            <TrainView
              subTab={trainSubTab}
              setSubTab={setTrainSubTab}
              exercises={exercises}
              routines={routines}
              draft={draft}
              setDraft={setDraft}
              onDataChanged={loadBaseData}
              onGoToProfile={async () => {
                await loadBaseData();
                setTab("profile");
              }}
              toast={toast}
            />
          )}

          {tab === "progress" && <ProgressView exercises={exercises} toast={toast} />}

          {tab === "friends" && (
            <FriendsView
              auth={auth}
              overview={overview}
              onOpenAuth={(mode = "login") =>
                setAuthModal({ open: true, mode, prefillEmail: "" })
              }
              toast={toast}
            />
          )}

          {tab === "library" && (
            <LibraryView
              exercises={exercises}
              routines={routines}
              onDataChanged={loadBaseData}
              toast={toast}
            />
          )}
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-link ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            <span className="nav-icon">
              <Icon size={18} strokeWidth={1.6} />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <AuthModal
        open={authModal.open}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        auth={auth}
        initialMode={authModal.mode}
        prefillEmail={authModal.prefillEmail}
        onAuthChanged={loadBaseData}
        toast={toast}
      />

      <ProfileSetupModal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        profile={overview?.profile}
        bodyweightLatest={overview?.bodyweight?.latest_kg}
        onSaved={loadBaseData}
        toast={toast}
      />

      <SessionInspectorModal
        detail={inspectSession}
        onClose={() => setInspectSession(null)}
      />

      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
