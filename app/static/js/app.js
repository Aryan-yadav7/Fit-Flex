(() => {
  const ICONS = {
    profile: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    log: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>',
    progress: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    library: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    plates: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6 9 17l-5-5"/></svg>',
    play: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    award: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    swap: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>',
    running: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    friends: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    lock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    heart: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  };

  const MUSCLE_GROUPS = [
    "Chest", "Back", "Shoulders", "Quads", "Hamstrings",
    "Glutes", "Biceps", "Triceps", "Core", "Calves",
  ];
  const EQUIPMENT_LIST = ["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Other"];
  const RUN_TYPES = ["Easy", "Tempo", "Intervals", "Long Run", "Recovery", "Race"];
  const DRAFT_KEY = "ironlog_active_draft_v2";
  const THEME_KEY = "ironlog_theme_v2";

  const state = {
    tab: "profile",
    auth: null,
    overview: null,
    exercises: [],
    routines: [],
    // Profile & Train sub-views
    profileSubTab: "summary",
    trainSubTab: "workout",
    // Friends & social state
    friendsData: null,
    feedItems: [],
    friendsSubTab: "feed",
    leaderboardMode: "workouts",
    friendSearchQuery: "",
    friendSearchResults: null,
    // Progress state
    selectedExerciseId: null,
    progressMetric: "max_weight",
    progressRange: "ALL",
    leftSessionId: null,
    rightSessionId: null,
    progressData: null,
    // Library state
    librarySubTab: "routines",
    editingRoutine: null,
    routineFilterCategory: "ALL",
    exerciseFilterMuscle: "ALL",
    exerciseFilterEquip: "ALL",
    exerciseSearch: "",
    // Running state
    runsData: null,
    runFilterType: "ALL",
    runRange: "ALL",
    runChartMetric: "distance_km",
    // Plate calculator state
    plateTargetKg: 82.5,
    plateBarbellKg: 20,
    plateResult: null,
    // Active workout logger state
    draft: loadDraft(),
    elapsedSec: 0,
    restLeft: 0,
    restRunning: false,
    restMuted: false,
  };

  function esc(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function fmtShort(iso) {
    if (!iso) return "—";
    const d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function fmtFull(iso) {
    if (!iso) return "—";
    const d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function fmtTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function toast(msg) {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  function playRestChime() {
    if (state.restMuted) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // Ignore audio errors if blocked
    }
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveDraft() {
    try {
      if (state.draft) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(state.draft));
      } else {
        localStorage.removeItem(DRAFT_KEY);
      }
    } catch {
      // Ignore
    }
    const dot = document.getElementById("active-session-dot");
    if (dot) dot.classList.toggle("hidden", !state.draft);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Request failed (${res.status})`);
    }
    return data;
  }

  // Theme
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(saved);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const label = document.getElementById("theme-label");
    if (label) label.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
  }

  function toggleTheme() {
    const curr = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(curr === "dark" ? "light" : "dark");
  }

  // Timers
  setInterval(() => {
    if (state.draft) {
      state.elapsedSec = Math.max(0, Math.floor((Date.now() - state.draft.startedAt) / 1000));
      const el = document.getElementById("workout-elapsed");
      if (el) el.textContent = fmtTimer(state.elapsedSec);
    }
    if (state.restRunning) {
      if (state.restLeft <= 1) {
        state.restLeft = 0;
        state.restRunning = false;
        playRestChime();
        toast("Rest complete — next set ready");
      } else {
        state.restLeft -= 1;
      }
      const rel = document.getElementById("rest-timer-val");
      if (rel) rel.textContent = fmtTimer(state.restLeft);
    }
  }, 1000);

  // Data loading
  async function loadBaseData() {
    const [auth, overview, exercises, routines, friendsData] = await Promise.all([
      api("/api/auth/me"),
      api("/api/overview"),
      api("/api/exercises"),
      api("/api/routines"),
      api("/api/friends"),
    ]);
    state.auth = auth;
    state.overview = overview;
    state.exercises = exercises;
    state.routines = routines;
    state.friendsData = friendsData;
    if (!state.selectedExerciseId && exercises.length > 0) {
      state.selectedExerciseId = exercises[0].id;
    }
    updateSidebarMetrics();
  }

  async function loadFriendsData() {
    const [friendsData, feedResp] = await Promise.all([
      api("/api/friends"),
      api("/api/feed"),
    ]);
    state.friendsData = friendsData;
    state.feedItems = feedResp.items || [];
    updateSidebarMetrics();
  }

  function updateSidebarMetrics() {
    if (!state.overview) return;
    const sbAccount = document.getElementById("sb-account");
    const authBtn = document.getElementById("auth-open-btn");
    const reqBadge = document.getElementById("friend-req-badge");
    const sbPhase = document.getElementById("sb-phase");
    const sbStreak = document.getElementById("sb-streak");
    const sbBw = document.getElementById("sb-bw");

    if (sbAccount && state.auth?.user) {
      sbAccount.textContent = `@${state.auth.user.username}`;
    }
    if (authBtn && state.auth?.user) {
      authBtn.textContent = state.auth.user.is_local_default
        ? "Sign In / Register"
        : `Account (${state.auth.user.friend_code})`;
    }
    if (reqBadge) {
      const pending = state.friendsData?.incoming_requests?.length || 0;
      reqBadge.textContent = pending > 0 ? String(pending) : "";
      reqBadge.classList.toggle("hidden", pending === 0);
    }
    if (sbPhase) {
      const pr = state.overview.profile;
      sbPhase.textContent = pr?.is_configured ? pr.phase_goal : "Not set";
    }
    if (sbStreak) {
      const w = state.overview.stats.weekly_streak;
      sbStreak.textContent = `${w} ${w === 1 ? "week" : "weeks"}`;
    }
    if (sbBw) {
      const bw = state.overview.profile?.current_weight_kg ?? state.overview.bodyweight.latest_kg;
      sbBw.textContent = bw ? `${bw} kg` : "—";
    }
    const dot = document.getElementById("active-session-dot");
    if (dot) dot.classList.toggle("hidden", !state.draft);
  }

  async function loadProgressData() {
    if (!state.selectedExerciseId) return;
    const params = new URLSearchParams({ range: state.progressRange });
    if (state.leftSessionId) params.set("left_session_id", state.leftSessionId);
    if (state.rightSessionId) params.set("right_session_id", state.rightSessionId);
    state.progressData = await api(
      `/api/exercises/${encodeURIComponent(state.selectedExerciseId)}/progress?${params.toString()}`
    );
    if (state.progressData?.comparison) {
      state.leftSessionId = state.progressData.comparison.left_session.session_id;
      state.rightSessionId = state.progressData.comparison.right_session.session_id;
    }
  }

  async function loadPlateCalc() {
    state.plateResult = await api(
      `/api/tools/plate-calculator?target_kg=${state.plateTargetKg}&barbell_kg=${state.plateBarbellKg}`
    );
  }

  async function loadRunsData() {
    const params = new URLSearchParams({
      run_type: state.runFilterType,
      range: state.runRange,
    });
    state.runsData = await api(`/api/runs?${params.toString()}`);
  }

  // SVG Chart Builders
  function mountLineChart(el, { points, unit, height = 220, emptyText = "No data yet.", secondaryPoints = null, secondaryLabel = "7d Avg", formatValue = null }) {
    if (!el) return;
    if (!points || points.length === 0) {
      el.innerHTML = `<div style="height:${height}px;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:13px;border:1px dashed var(--border);border-radius:var(--radius-sm);">${esc(emptyText)}</div>`;
      return;
    }

    const width = 640;
    const padL = 50, padR = 18, padT = 20, padB = 30;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const allVals = points.map((p) => p.value).concat(secondaryPoints ? secondaryPoints.map((p) => p.value) : []);
    const rawMin = Math.min(...allVals);
    const rawMax = Math.max(...allVals);
    const spread = rawMax - rawMin;
    const yMin = spread === 0 ? Math.max(0, rawMin - 4) : Math.max(0, rawMin - spread * 0.18);
    const yMax = spread === 0 ? rawMax + 4 : rawMax + spread * 0.18;
    const yRange = yMax - yMin || 1;

    const mapCoords = (arr) =>
      arr.map((p, i) => ({
        x: arr.length === 1 ? padL + innerW / 2 : padL + (i / (arr.length - 1)) * innerW,
        y: padT + innerH - ((p.value - yMin) / yRange) * innerH,
        ...p,
      }));

    const coords = mapCoords(points);
    const secCoords = secondaryPoints ? mapCoords(secondaryPoints) : null;

    const poly = coords.map((c) => `${c.x},${c.y}`).join(" ");
    const area =
      coords.length > 1
        ? `${coords[0].x},${padT + innerH} ${poly} ${coords[coords.length - 1].x},${padT + innerH}`
        : "";
    const secPoly = secCoords && secCoords.length > 1 ? secCoords.map((c) => `${c.x},${c.y}`).join(" ") : "";

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      val: Math.round((yMin + t * yRange) * 10) / 10,
      y: padT + innerH - t * innerH,
    }));
    const step = Math.max(1, Math.ceil(coords.length / 6));

    el.innerHTML = `
      <div style="position:relative;width:100%;">
        <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;overflow:visible;">
          ${ticks
            .map(
              (t) => `
            <line x1="${padL}" y1="${t.y}" x2="${width - padR}" y2="${t.y}" stroke="var(--border)" stroke-width="1" />
            <text x="${padL - 8}" y="${t.y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11" style="font-variant-numeric:tabular-nums;">${
                t.val >= 1000 ? `${(t.val / 1000).toFixed(1)}k` : t.val
              }</text>`
            )
            .join("")}
          ${area && !secPoly ? `<polygon points="${area}" fill="var(--accent)" fill-opacity="0.08" />` : ""}
          ${
            coords.length > 1
              ? `<polyline fill="none" stroke="${secPoly ? "var(--border-strong)" : "var(--accent-line)"}" stroke-width="${secPoly ? "1.6" : "2.1"}" ${secPoly ? 'stroke-dasharray="4 3"' : ""} stroke-linecap="round" stroke-linejoin="round" points="${poly}" />`
              : ""
          }
          ${
            secPoly
              ? `<polyline fill="none" stroke="var(--accent-line)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" points="${secPoly}" />`
              : ""
          }
          ${coords
            .map((c, idx) =>
              idx === 0 || idx === coords.length - 1 || idx % step === 0
                ? `<text x="${c.x}" y="${height - 7}" text-anchor="middle" fill="var(--text-muted)" font-size="11">${esc(c.label)}</text>`
                : ""
            )
            .join("")}
          ${coords
            .map(
              (c, idx) => `
            <circle cx="${c.x}" cy="${c.y}" r="${c.isPR ? 4.8 : 3.5}" fill="${c.isPR ? "var(--positive)" : "var(--surface)"}" stroke="${c.isPR ? "var(--positive)" : "var(--accent-line)"}" stroke-width="2" />
            <circle class="chart-hit" data-idx="${idx}" cx="${c.x}" cy="${c.y}" r="14" fill="transparent" style="cursor:pointer;" />`
            )
            .join("")}
        </svg>
        <div class="chart-tooltip-box hidden" style="position:absolute;top:6px;right:12px;"></div>
      </div>
    `;

    const tip = el.querySelector(".chart-tooltip-box");
    el.querySelectorAll(".chart-hit").forEach((circle) => {
      circle.addEventListener("mouseenter", () => {
        const idx = Number(circle.dataset.idx);
        const pt = coords[idx];
        const secPt = secCoords ? secCoords[idx] : null;
        const valText = formatValue ? formatValue(pt) : `${pt.value} ${esc(unit)}`;
        tip.innerHTML = `
          <div class="num" style="font-weight:600;">${valText} ${pt.isPR ? "· PR" : ""}</div>
          ${secPt ? `<div class="num" style="font-size:11px;opacity:0.85;">${esc(secondaryLabel)}: ${secPt.value} ${esc(unit)}</div>` : ""}
          <div style="opacity:0.78;font-size:11px;">${esc(pt.label)}${pt.subLabel ? ` · ${esc(pt.subLabel)}` : ""}</div>
        `;
        tip.classList.remove("hidden");
      });
      circle.addEventListener("mouseleave", () => tip.classList.add("hidden"));
    });
  }

  function mountBarChart(el, { bars, height = 165, unit = "kg" }) {
    if (!el) return;
    const width = 560;
    const padL = 44, padR = 12, padT = 14, padB = 26;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const isKm = unit === "km";
    const maxVal = Math.max(isKm ? 5 : 1000, ...bars.map((b) => b.value));
    const slotW = innerW / Math.max(1, bars.length);
    const barW = Math.min(34, slotW * 0.56);

    el.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">
        ${[0, 0.5, 1]
          .map((t) => {
            const y = padT + innerH - t * innerH;
            const v = isKm ? Math.round(t * maxVal * 10) / 10 : Math.round((t * maxVal) / 100) / 10;
            return `<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--border)" />
              <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11">${v}${isKm ? "km" : "t"}</text>`;
          })
          .join("")}
        ${bars
          .map((b, i) => {
            const bh = (b.value / maxVal) * innerH;
            const x = padL + i * slotW + (slotW - barW) / 2;
            const y = padT + innerH - bh;
            return `
              <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(2, bh)}" rx="3" fill="${b.value > 0 ? "var(--accent)" : "var(--surface-subtle)"}">
                <title>${esc(b.label)}: ${b.value.toLocaleString()} ${esc(unit)} (${b.sessions} ${isKm ? "runs" : "sessions"})</title>
              </rect>
              <text x="${x + barW / 2}" y="${height - 6}" text-anchor="middle" fill="var(--text-muted)" font-size="10.5">${esc(b.label)}</text>
            `;
          })
          .join("")}
      </svg>
    `;
  }

  // Modal Helper
  function openModal(html) {
    const root = document.getElementById("modal-root");
    root.innerHTML = `<div class="modal-backdrop"><div class="modal-card">${html}</div></div>`;
    root.querySelector(".modal-backdrop").addEventListener("click", (e) => {
      if (e.target.classList.contains("modal-backdrop")) closeModal();
    });
  }

  function closeModal() {
    document.getElementById("modal-root").innerHTML = "";
  }

  // Navigation
  async function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".side-link, .mobile-link").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });
    if (tab === "profile") await loadBaseData();
    if (tab === "train") {
      if (state.trainSubTab === "running") await loadRunsData();
      if (state.trainSubTab === "plates") await loadPlateCalc();
    }
    if (tab === "friends") await loadFriendsData();
    if (tab === "progress") await loadProgressData();
    render();
  }

  // Render Switcher
  function render() {
    const root = document.getElementById("view-root");
    if (!root) return;
    if (state.tab === "profile") renderProfile(root);
    else if (state.tab === "train") renderTrain(root);
    else if (state.tab === "friends") renderFriends(root);
    else if (state.tab === "progress") renderProgress(root);
    else if (state.tab === "library") renderLibrary(root);
  }

  function renderTrain(root) {
    root.innerHTML = `
      <div class="stack-lg">
        <div class="row-between" style="flex-wrap:wrap;gap:10px;">
          <div class="segmented" role="tablist" aria-label="Training tools">
            <button class="train-subtab ${state.trainSubTab === "workout" ? "active" : ""}" data-sub="workout">Workout</button>
            <button class="train-subtab ${state.trainSubTab === "running" ? "active" : ""}" data-sub="running">Running</button>
            <button class="train-subtab ${state.trainSubTab === "plates" ? "active" : ""}" data-sub="plates">Plate Calc</button>
          </div>
        </div>
        <div id="train-subroot"></div>
      </div>
    `;

    root.querySelectorAll(".train-subtab").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.trainSubTab = btn.dataset.sub;
        if (state.trainSubTab === "running") await loadRunsData();
        if (state.trainSubTab === "plates") await loadPlateCalc();
        render();
      });
    });

    const subroot = document.getElementById("train-subroot");
    if (!subroot) return;
    if (state.trainSubTab === "workout") renderLog(subroot);
    else if (state.trainSubTab === "running") renderRunning(subroot);
    else if (state.trainSubTab === "plates") renderPlatesView(subroot);
  }

  // ------------------------------------------------------------------
  // AUTH MODAL (EMAIL + PASSWORD + EMAIL VERIFICATION)
  // ------------------------------------------------------------------
  function openAuthModal(initialMode = "login", prefillEmail = "") {
    const u = state.auth?.user;
    let mode = initialMode;
    let pendingEmail = prefillEmail;
    let sentViaSmtp = state.auth?.smtp_configured !== false;

    const renderAuthBody = () => {
      if (u && !u.is_local_default && mode === "account") {
        openModal(`
          <div class="stack-md">
            <div class="row-between">
              <h2 style="margin:0;font-size:17px;font-weight:600;">Account Settings</h2>
              <button type="button" class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
            </div>
            <div class="card stack-xs" style="background:var(--surface-subtle);">
              <div class="row-between">
                <span style="font-weight:600;">@${esc(u.username)}</span>
                <span class="badge ${u.email_verified ? "badge-positive" : "badge-warning"}">${u.email_verified ? "Verified" : "Unverified"}</span>
              </div>
              <div class="card-meta">${esc(u.email)}</div>
              <div class="row-between" style="margin-top:6px;">
                <span class="card-meta">Friend Code</span>
                <span class="badge badge-accent num">${esc(u.friend_code)}</span>
              </div>
            </div>
            <div class="row-between">
              <button type="button" class="btn btn-sm" id="auth-switch-login">Switch Account</button>
              <button type="button" class="btn btn-sm" id="auth-logout-btn" style="color:var(--negative);">Sign Out</button>
            </div>
          </div>
        `);
        document.getElementById("modal-close")?.addEventListener("click", closeModal);
        document.getElementById("auth-switch-login")?.addEventListener("click", () => {
          mode = "login";
          renderAuthBody();
        });
        document.getElementById("auth-logout-btn")?.addEventListener("click", async () => {
          await api("/api/auth/logout", { method: "POST" });
          closeModal();
          toast("Signed out");
          await loadBaseData();
          if (state.tab === "friends") await loadFriendsData();
          render();
        });
        return;
      }

      openModal(`
        <div class="stack-md">
          <div class="row-between">
            <div>
              <h2 style="margin:0;font-size:17px;font-weight:600;">Account &amp; Email Verification</h2>
              <div class="card-meta">Sign in or create a verified account to connect with friends.</div>
            </div>
            <button type="button" class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
          </div>

          <div class="segmented" style="width:100%;">
            <button type="button" class="auth-tab ${mode === "login" ? "active" : ""}" data-m="login" style="flex:1;">Sign In</button>
            <button type="button" class="auth-tab ${mode === "register" ? "active" : ""}" data-m="register" style="flex:1;">Create Account</button>
            <button type="button" class="auth-tab ${mode === "verify" ? "active" : ""}" data-m="verify" style="flex:1;">Verify Email</button>
          </div>

          <div id="auth-error-box" class="callout callout-warning hidden" style="font-size:12.5px;"></div>

          ${
            mode === "login"
              ? `<form id="auth-login-form" class="stack-sm">
                  <div class="stack-xs">
                    <label class="card-meta" for="lg-email">Email or Username</label>
                    <input type="text" id="lg-email" class="input" value="${esc(pendingEmail)}" placeholder="you@example.com or @username" required />
                  </div>
                  <div class="stack-xs">
                    <label class="card-meta" for="lg-pass">Password</label>
                    <input type="password" id="lg-pass" class="input" placeholder="Password" required />
                  </div>
                  <button type="submit" class="btn btn-primary" style="margin-top:4px;">Sign In</button>
                </form>`
              : mode === "register"
              ? `<form id="auth-reg-form" class="stack-sm">
                  <div class="grid-2">
                    <div class="stack-xs">
                      <label class="card-meta" for="rg-email">Email</label>
                      <input type="email" id="rg-email" class="input" placeholder="you@example.com" required />
                    </div>
                    <div class="stack-xs">
                      <label class="card-meta" for="rg-user">Username</label>
                      <input type="text" id="rg-user" class="input" pattern="[a-zA-Z0-9_]{3,30}" placeholder="aryan_fit" required />
                    </div>
                  </div>
                  <div class="grid-2">
                    <div class="stack-xs">
                      <label class="card-meta" for="rg-name">Display Name</label>
                      <input type="text" id="rg-name" class="input" placeholder="Aryan" />
                    </div>
                    <div class="stack-xs">
                      <label class="card-meta" for="rg-pass">Password (min 6 chars)</label>
                      <input type="password" id="rg-pass" class="input" minlength="6" placeholder="••••••" required />
                    </div>
                  </div>
                  ${
                    state.auth?.can_claim_local
                      ? `<label class="row" style="font-size:12.5px;color:var(--text-secondary);cursor:pointer;">
                          <input type="checkbox" id="rg-claim" checked />
                          <span>Move my existing local workouts &amp; profile into this account</span>
                        </label>`
                      : ""
                  }
                  <button type="submit" class="btn btn-primary" style="margin-top:4px;">Register &amp; Send Verification Email</button>
                </form>`
              : `<form id="auth-verify-form" class="stack-sm">
                  ${
                    sentViaSmtp
                      ? `<div class="callout callout-positive" style="font-size:12.5px;">
                          <span>A 6-digit verification code was sent to <strong>${esc(pendingEmail || "your email")}</strong>. Your profile is created once verified.</span>
                        </div>`
                      : `<div class="callout callout-warning" style="font-size:12.5px;">
                          <span>SMTP is not configured in <code>.env</code> yet. Configure <code>SMTP_HOST</code>, <code>SMTP_USER</code>, and <code>SMTP_PASSWORD</code>, then click Resend Code to receive the code in your email.</span>
                        </div>`
                  }
                  <div class="stack-xs">
                    <label class="card-meta" for="vf-email">Email</label>
                    <input type="email" id="vf-email" class="input" value="${esc(pendingEmail)}" placeholder="you@example.com" required />
                  </div>
                  <div class="stack-xs">
                    <label class="card-meta" for="vf-code">6-Digit Code</label>
                    <input type="text" id="vf-code" class="input num" value="" placeholder="Enter 6-digit code from email" required />
                  </div>
                  <div class="row-between" style="margin-top:4px;">
                    <button type="button" class="btn btn-ghost btn-sm" id="vf-resend">Resend Code</button>
                    <button type="submit" class="btn btn-primary">Verify &amp; Activate Account</button>
                  </div>
                </form>`
          }
        </div>
      `);

      const showAuthError = (msg) => {
        const box = document.getElementById("auth-error-box");
        if (box) {
          box.textContent = msg;
          box.classList.remove("hidden");
        }
        toast(msg);
      };

      document.getElementById("modal-close")?.addEventListener("click", closeModal);
      document.querySelectorAll(".auth-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          mode = btn.dataset.m;
          renderAuthBody();
        });
      });

      document.getElementById("auth-login-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("lg-email").value.trim();
        const password = document.getElementById("lg-pass").value;
        try {
          await api("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password }),
          });
          closeModal();
          toast("Signed in");
          await loadBaseData();
          if (state.tab === "friends") await loadFriendsData();
          render();
        } catch (err) {
          if (err.message.toLowerCase().includes("not verified")) {
            pendingEmail = email;
            mode = "verify";
            renderAuthBody();
          }
          showAuthError(err.message);
        }
      });

      document.getElementById("auth-reg-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const email = document.getElementById("rg-email").value.trim();
        const username = document.getElementById("rg-user").value.trim();
        const name = document.getElementById("rg-name").value.trim();
        const password = document.getElementById("rg-pass").value;
        const claim = Boolean(document.getElementById("rg-claim")?.checked);
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Sending…";
        }
        try {
          const res = await api("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({
              email,
              username,
              name: name || null,
              password,
              claim_local_data: claim,
            }),
          });
          pendingEmail = res.email;
          sentViaSmtp = Boolean(res.sent_via_smtp);
          mode = "verify";
          toast(
            res.sent_via_smtp
              ? `Verification email sent to ${res.email}`
              : "SMTP not configured — check .env setup"
          );
          renderAuthBody();
        } catch (err) {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Register & Send Verification Email";
          }
          showAuthError(err.message);
        }
      });

      document.getElementById("auth-verify-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("vf-email").value.trim();
        const code = document.getElementById("vf-code").value.trim();
        try {
          const acc = await api("/api/auth/verify-email", {
            method: "POST",
            body: JSON.stringify({ email, code }),
          });
          closeModal();
          toast(`Email verified! Signed in as @${acc.username}`);
          await loadBaseData();
          if (state.tab === "friends") await loadFriendsData();
          render();
        } catch (err) {
          toast(err.message);
        }
      });

      document.getElementById("vf-resend")?.addEventListener("click", async () => {
        const email = document.getElementById("vf-email")?.value.trim();
        if (!email) {
          toast("Enter your email first");
          return;
        }
        try {
          const res = await api("/api/auth/resend-verification", {
            method: "POST",
            body: JSON.stringify({ email }),
          });
          sentViaSmtp = Boolean(res.sent_via_smtp);
          toast(
            res.sent_via_smtp
              ? "Verification code resent to your email"
              : "SMTP not configured — check .env setup"
          );
          renderAuthBody();
        } catch (err) {
          toast(err.message);
        }
      });
    };

    if (u && !u.is_local_default && initialMode === "login") {
      mode = "account";
    }
    renderAuthBody();
  }

  // ------------------------------------------------------------------
  // VIEW: PROFILE & OVERVIEW
  // ------------------------------------------------------------------
  function openProfileSetupModal() {
    const pr = state.overview?.profile || {};
    const bwFallback = state.overview?.bodyweight?.latest_kg ?? "";
    const currW = pr.current_weight_kg ?? bwFallback;
    const startW = pr.starting_weight_kg ?? currW;

    openModal(`
      <form id="profile-setup-form" class="stack-md">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-size:17px;font-weight:600;">${pr.is_configured ? "Edit Athlete Profile" : "Profile Setup"}</h2>
            <div class="card-meta">Configure your body stats, Bulk/Cut phase, activity status, and weekly goals.</div>
          </div>
          <button type="button" class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
        </div>

        <div class="grid-2">
          <div class="stack-xs">
            <label class="card-meta" for="pf-name">Name</label>
            <input type="text" id="pf-name" class="input" value="${esc(pr.name && pr.name !== "Athlete" ? pr.name : "")}" placeholder="Your name" required />
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-phase">Phase Goal (Bulk / Cut)</label>
            <select id="pf-phase" class="select">
              ${["Bulk", "Cut", "Maintain", "Recomp"]
                .map((g) => `<option value="${g}" ${(pr.phase_goal || "Maintain") === g ? "selected" : ""}>${g}</option>`)
                .join("")}
            </select>
          </div>
        </div>

        <div class="grid-3">
          <div class="stack-xs">
            <label class="card-meta" for="pf-age">Age</label>
            <input type="number" min="13" max="100" id="pf-age" class="input num" value="${pr.age ?? ""}" placeholder="21" />
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-gender">Gender</label>
            <select id="pf-gender" class="select">
              ${["Prefer not to say", "Male", "Female", "Other"]
                .map((g) => `<option value="${g}" ${(pr.gender || "Prefer not to say") === g ? "selected" : ""}>${g}</option>`)
                .join("")}
            </select>
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-height">Height (cm)</label>
            <input type="number" step="0.5" min="100" max="250" id="pf-height" class="input num" value="${pr.height_cm ?? ""}" placeholder="175" />
          </div>
        </div>

        <div class="grid-3">
          <div class="stack-xs">
            <label class="card-meta" for="pf-start-w">Start Weight (kg)</label>
            <input type="number" step="0.1" min="25" max="350" id="pf-start-w" class="input num" value="${startW}" placeholder="73.5" />
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-curr-w">Current Weight (kg)</label>
            <input type="number" step="0.1" min="25" max="350" id="pf-curr-w" class="input num" value="${currW}" placeholder="72.0" />
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-target-w">Target Weight (kg)</label>
            <input type="number" step="0.1" min="25" max="350" id="pf-target-w" class="input num" value="${pr.target_weight_kg ?? ""}" placeholder="76.0" />
          </div>
        </div>

        <div class="grid-3">
          <div class="stack-xs">
            <label class="card-meta" for="pf-activity">Activity Status</label>
            <select id="pf-activity" class="select">
              ${["Sedentary", "Lightly Active", "Moderately Active", "Very Active", "Athlete"]
                .map((a) => `<option value="${a}" ${(pr.activity_status || "Moderately Active") === a ? "selected" : ""}>${a}</option>`)
                .join("")}
            </select>
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-exp">Experience</label>
            <select id="pf-exp" class="select">
              ${["Beginner", "Intermediate", "Advanced"]
                .map((x) => `<option value="${x}" ${(pr.experience_level || "Intermediate") === x ? "selected" : ""}>${x}</option>`)
                .join("")}
            </select>
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-env">Training Setup</label>
            <select id="pf-env" class="select">
              ${["Gym", "Home", "Hybrid"]
                .map((env) => `<option value="${env}" ${(pr.training_environment || "Hybrid") === env ? "selected" : ""}>${env}</option>`)
                .join("")}
            </select>
          </div>
        </div>

        <div class="grid-3">
          <div class="stack-xs">
            <label class="card-meta" for="pf-focus">Primary Focus</label>
            <input type="text" id="pf-focus" class="input" value="${esc(pr.primary_focus || "Strength & Hypertrophy")}" placeholder="Strength & Hypertrophy" />
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-wk-workouts">Workouts / Week</label>
            <input type="number" min="1" max="14" id="pf-wk-workouts" class="input num" value="${pr.weekly_workout_target ?? 4}" />
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-wk-run">Run Goal (km/wk)</label>
            <input type="number" step="0.5" min="0" max="250" id="pf-wk-run" class="input num" value="${pr.weekly_run_km_target ?? 15}" />
          </div>
        </div>

        <div class="grid-2">
          <div class="stack-xs">
            <label class="card-meta" for="pf-cal">Daily Calories (optional, blank = auto TDEE)</label>
            <input type="number" min="800" max="8000" id="pf-cal" class="input num" value="${pr.daily_calorie_target ?? ""}" placeholder="Auto-calculated" />
          </div>
          <div class="stack-xs">
            <label class="card-meta" for="pf-prot">Protein Target g/day (optional)</label>
            <input type="number" min="20" max="500" id="pf-prot" class="input num" value="${pr.protein_target_g ?? ""}" placeholder="Auto ~2g/kg" />
          </div>
        </div>

        <div class="stack-xs">
          <label class="card-meta" for="pf-bio">Personal Goal Notes</label>
          <input type="text" id="pf-bio" class="input" value="${esc(pr.bio_notes || "")}" placeholder="e.g., Lean bulk to 76kg, hit 100kg bench & sub-23m 5K" />
        </div>

        <div style="border-top:1px solid var(--border);padding-top:12px;" class="stack-xs">
          <div class="row" style="gap:6px;font-weight:600;font-size:13px;">
            ${ICONS.lock} <span>Privacy &amp; Friend Sharing</span>
          </div>
          <div class="grid-2" style="gap:8px;font-size:12.5px;color:var(--text-secondary);">
            <label class="row" style="gap:6px;cursor:pointer;">
              <input type="checkbox" id="pf-share-workouts" ${pr.share_workouts_with_friends !== false ? "checked" : ""} />
              <span>Share strength &amp; home workouts</span>
            </label>
            <label class="row" style="gap:6px;cursor:pointer;">
              <input type="checkbox" id="pf-share-runs" ${pr.share_runs_with_friends !== false ? "checked" : ""} />
              <span>Share running logs &amp; pace</span>
            </label>
            <label class="row" style="gap:6px;cursor:pointer;">
              <input type="checkbox" id="pf-share-prs" ${pr.share_prs_with_friends !== false ? "checked" : ""} />
              <span>Share PRs &amp; muscle volume</span>
            </label>
            <label class="row" style="gap:6px;cursor:pointer;">
              <input type="checkbox" id="pf-share-bw" ${pr.share_bodyweight ? "checked" : ""} />
              <span>Share bodyweight &amp; BMI</span>
            </label>
            <label class="row" style="gap:6px;cursor:pointer;">
              <input type="checkbox" id="pf-share-cal" ${pr.share_calories ? "checked" : ""} />
              <span>Share calorie &amp; protein targets</span>
            </label>
            <label class="row" style="gap:6px;cursor:pointer;">
              <input type="checkbox" id="pf-discoverable" ${pr.discoverable_by_search !== false ? "checked" : ""} />
              <span>Allow finding me by email / @username</span>
            </label>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-ghost" id="pf-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Profile</button>
        </div>
      </form>
    `);

    document.getElementById("modal-close")?.addEventListener("click", closeModal);
    document.getElementById("pf-cancel")?.addEventListener("click", closeModal);
    document.getElementById("profile-setup-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const numOrNull = (id, isFloat = true) => {
        const v = document.getElementById(id)?.value;
        if (v === "" || v === null || v === undefined) return null;
        return isFloat ? parseFloat(v) : parseInt(v, 10);
      };
      const payload = {
        name: document.getElementById("pf-name").value.trim() || "Athlete",
        phase_goal: document.getElementById("pf-phase").value,
        age: numOrNull("pf-age", false),
        gender: document.getElementById("pf-gender").value,
        height_cm: numOrNull("pf-height", true),
        starting_weight_kg: numOrNull("pf-start-w", true),
        current_weight_kg: numOrNull("pf-curr-w", true),
        target_weight_kg: numOrNull("pf-target-w", true),
        activity_status: document.getElementById("pf-activity").value,
        experience_level: document.getElementById("pf-exp").value,
        training_environment: document.getElementById("pf-env").value,
        primary_focus: document.getElementById("pf-focus").value.trim() || "Strength & Hypertrophy",
        weekly_workout_target: numOrNull("pf-wk-workouts", false) || 4,
        weekly_run_km_target: numOrNull("pf-wk-run", true) ?? 15,
        daily_calorie_target: numOrNull("pf-cal", false),
        protein_target_g: numOrNull("pf-prot", false),
        bio_notes: document.getElementById("pf-bio").value.trim() || null,
        share_workouts_with_friends: document.getElementById("pf-share-workouts").checked,
        share_runs_with_friends: document.getElementById("pf-share-runs").checked,
        share_prs_with_friends: document.getElementById("pf-share-prs").checked,
        share_bodyweight: document.getElementById("pf-share-bw").checked,
        share_calories: document.getElementById("pf-share-cal").checked,
        discoverable_by_search: document.getElementById("pf-discoverable").checked,
      };
      try {
        await api("/api/profile", {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        closeModal();
        toast("Profile updated");
        await loadBaseData();
        render();
      } catch (err) {
        toast(err.message);
      }
    });
  }

  function renderProfile(root) {
    const ov = state.overview;
    if (!ov) return;
    const { profile, stats, week_strip, heatmap_weeks, muscle_volume, weekly_volume_trend, pr_timeline, recent_sessions, bodyweight } = ov;
    const maxSets = Math.max(12, ...muscle_volume.map((m) => m.sets));

    const phaseBadgeClass =
      profile.phase_goal === "Bulk"
        ? "badge-accent"
        : profile.phase_goal === "Cut"
        ? "badge-warning"
        : "badge-positive";

    const workoutPct = Math.min(
      100,
      Math.round((stats.sessions_this_week / Math.max(1, profile.weekly_workout_target || 4)) * 100)
    );
    const runPct =
      profile.weekly_run_km_target > 0
        ? Math.min(100, Math.round(((stats.weekly_run_km || 0) / profile.weekly_run_km_target) * 100))
        : 0;

    root.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">${profile.is_configured ? esc(profile.name) : "Profile"}</h1>
            <p class="page-subtitle">
              ${
                profile.is_configured
                  ? `${esc(profile.phase_goal)} Phase · ${esc(profile.experience_level)} · ${esc(profile.activity_status)} · ${esc(profile.training_environment)}`
                  : "Personal athlete profile, goals, consistency, muscle volume, and bodyweight trend."
              }
            </p>
          </div>
          <div class="row" style="gap:8px;">
            <button class="btn" id="pf-setup-btn">${ICONS.edit} ${profile.is_configured ? "Edit Profile" : "Set Up Profile"}</button>
            <button class="btn btn-primary" id="ov-start-btn">${ICONS.plus} Log Workout</button>
          </div>
        </div>

        <!-- Profile Setup / Summary Card -->
        ${
          !profile.is_configured
            ? `<div class="callout">
                <div>
                  <strong>Complete your Athlete Profile</strong>
                  <div class="card-meta" style="margin-top:2px;">Set your Bulk/Cut phase, target weight, height, activity status, and weekly workout &amp; running targets.</div>
                </div>
                <button class="btn btn-primary btn-sm" id="pf-banner-btn">Set Up Now</button>
              </div>`
            : `<div class="card stack-md">
                <div class="row-between" style="flex-wrap:wrap;gap:8px;">
                  <div class="row" style="flex-wrap:wrap;gap:8px;">
                    <span class="badge ${phaseBadgeClass}">${esc(profile.phase_goal)} Phase</span>
                    <span class="badge">${esc(profile.primary_focus)}</span>
                    <span class="badge">${esc(profile.activity_status)}</span>
                    <span class="badge">${esc(profile.training_environment)}</span>
                    ${profile.age ? `<span class="badge num">${profile.age} yrs</span>` : ""}
                    ${profile.height_cm ? `<span class="badge num">${profile.height_cm} cm</span>` : ""}
                    ${profile.bmi ? `<span class="badge num">BMI ${profile.bmi}</span>` : ""}
                  </div>
                  ${
                    profile.recommended_calories_kcal || profile.recommended_protein_g
                      ? `<div class="row" style="gap:10px;font-size:12.5px;">
                          ${
                            profile.recommended_calories_kcal
                              ? `<span class="num">Target: <strong>${profile.recommended_calories_kcal} kcal</strong>${profile.estimated_tdee_kcal ? ` <span class="card-meta">(TDEE ~${profile.estimated_tdee_kcal})</span>` : ""}</span>`
                              : ""
                          }
                          ${
                            profile.recommended_protein_g
                              ? `<span class="num">Protein: <strong>${profile.recommended_protein_g} g/d</strong></span>`
                              : ""
                          }
                        </div>`
                      : ""
                  }
                </div>

                ${profile.bio_notes ? `<div style="font-size:13px;color:var(--text-secondary);">${esc(profile.bio_notes)}</div>` : ""}

                <div class="grid-3">
                  <div style="background:var(--surface-subtle);padding:12px 14px;border-radius:var(--radius-sm);" class="stack-xs">
                    <div class="row-between">
                      <span class="stat-label" style="margin:0;">Weight Goal</span>
                      <span class="num card-meta">${profile.weight_goal_progress_pct !== null ? `${profile.weight_goal_progress_pct}%` : "—"}</span>
                    </div>
                    <div class="num" style="font-weight:600;font-size:14.5px;">
                      ${profile.starting_weight_kg ?? "—"} → ${profile.current_weight_kg ?? "—"} → ${profile.target_weight_kg ?? "—"} kg
                    </div>
                    ${
                      profile.weight_goal_progress_pct !== null
                        ? `<div class="muscle-bar-track"><div class="muscle-bar-fill optimal" style="width:${profile.weight_goal_progress_pct}%;"></div></div>`
                        : ""
                    }
                    <div class="card-meta num">
                      ${
                        profile.weight_remaining_kg !== null
                          ? `${profile.weight_remaining_kg > 0 ? `+${profile.weight_remaining_kg}` : profile.weight_remaining_kg} kg to target`
                          : "Add target weight to track progress"
                      }
                    </div>
                  </div>

                  <div style="background:var(--surface-subtle);padding:12px 14px;border-radius:var(--radius-sm);" class="stack-xs">
                    <div class="row-between">
                      <span class="stat-label" style="margin:0;">Weekly Workouts</span>
                      <span class="num card-meta">${workoutPct}%</span>
                    </div>
                    <div class="num" style="font-weight:600;font-size:14.5px;">
                      ${stats.sessions_this_week} / ${profile.weekly_workout_target} sessions
                    </div>
                    <div class="muscle-bar-track"><div class="muscle-bar-fill ${workoutPct >= 100 ? "optimal" : ""}" style="width:${workoutPct}%;"></div></div>
                    <div class="card-meta">${Math.max(0, profile.weekly_workout_target - stats.sessions_this_week)} remaining this week</div>
                  </div>

                  <div style="background:var(--surface-subtle);padding:12px 14px;border-radius:var(--radius-sm);" class="stack-xs">
                    <div class="row-between">
                      <span class="stat-label" style="margin:0;">Weekly Run Goal</span>
                      <span class="num card-meta">${runPct}%</span>
                    </div>
                    <div class="num" style="font-weight:600;font-size:14.5px;">
                      ${stats.weekly_run_km || 0} / ${profile.weekly_run_km_target} km
                    </div>
                    <div class="muscle-bar-track"><div class="muscle-bar-fill ${runPct >= 100 ? "optimal" : ""}" style="width:${runPct}%;"></div></div>
                    <div class="card-meta">${Math.max(0, Math.round((profile.weekly_run_km_target - (stats.weekly_run_km || 0)) * 10) / 10)} km remaining</div>
                  </div>
                </div>
              </div>`
        }

        <div class="grid-4">
          <div class="stat-card">
            <div class="stat-label">This Week</div>
            <div class="stat-value num">${stats.sessions_this_week}</div>
            <div class="stat-sub">${stats.sessions_this_month} this month · ${stats.weekly_run_km || 0} km run</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Weekly Streak</div>
            <div class="stat-value num">${stats.weekly_streak} <span style="font-size:13px;font-weight:500;color:var(--text-secondary);">${stats.weekly_streak === 1 ? "week" : "weeks"}</span></div>
            <div class="stat-sub">avg ${stats.avg_duration_minutes} min / session</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Total Tonnage</div>
            <div class="stat-value num">${stats.total_volume_kg >= 1000 ? `${(stats.total_volume_kg / 1000).toFixed(1)}t` : `${stats.total_volume_kg} kg`}</div>
            <div class="stat-sub">${stats.total_sessions} logged sessions</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">PR Milestones</div>
            <div class="stat-value num">${stats.total_prs}</div>
            <div class="stat-sub">Weight &amp; Est. 1RM PRs</div>
          </div>
        </div>

        <!-- Sub-view Switcher -->
        <div class="row-between" style="flex-wrap:wrap;gap:10px;">
          <div class="segmented" role="tablist" aria-label="Profile sections">
            <button class="pf-subtab ${state.profileSubTab === "summary" ? "active" : ""}" data-sub="summary">Summary</button>
            <button class="pf-subtab ${state.profileSubTab === "volume" ? "active" : ""}" data-sub="volume">Volume &amp; Body</button>
            <button class="pf-subtab ${state.profileSubTab === "history" ? "active" : ""}" data-sub="history">PRs &amp; History</button>
          </div>
        </div>

        ${
          state.profileSubTab === "summary"
            ? `<!-- Consistency: 16-week Heatmap + This Week Strip -->
        <div class="grid-2">
          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">16-Week Consistency</h2>
              <span class="card-meta">Hover square for details</span>
            </div>
            <div class="heatmap-wrap">
              ${heatmap_weeks
                .map(
                  (col) => `
                <div class="heatmap-col">
                  ${col
                    .map(
                      (day) => `
                    <div
                      class="heatmap-cell ${day.level ? `lvl-${day.level}` : ""} ${day.is_future ? "future" : ""}"
                      title="${esc(day.date)}${day.count ? ` · ${day.routines.join(", ")} (${day.working_sets} sets${day.run_km ? `, ${day.run_km} km` : ""})` : " · Rest day"}"
                    ></div>`
                    )
                    .join("")}
                </div>`
                )
                .join("")}
            </div>
            <div class="row" style="gap:6px;font-size:11.5px;color:var(--text-muted);justify-content:flex-end;">
              <span>Rest</span>
              <span class="heatmap-cell" title="0 sets"></span>
              <span class="heatmap-cell lvl-1" title="1–7 sets"></span>
              <span class="heatmap-cell lvl-2" title="8–14 sets"></span>
              <span class="heatmap-cell lvl-3" title="15+ sets"></span>
              <span>15+ sets</span>
            </div>
          </div>

          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">This Week (Mon–Sun)</h2>
              <span class="card-meta">${week_strip.filter((d) => d.trained).length} / 7 days active</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;">
              ${week_strip
                .map(
                  (day) => `
                <div style="padding:10px 4px;border-radius:var(--radius-sm);border:1px solid ${day.is_today ? "var(--accent)" : "var(--border)"};background:${day.trained ? "var(--accent-soft)" : "var(--surface-subtle)"};text-align:center;" title="${day.routines.length ? esc(day.routines.join(", ")) : "No workout"}">
                  <div style="font-size:11px;font-weight:600;color:${day.trained ? "var(--accent)" : "var(--text-secondary)"};">${day.label}</div>
                  <div class="num" style="margin-top:4px;font-size:11px;color:${day.trained ? "var(--accent)" : "var(--text-muted)"};">${day.trained ? "Done" : "—"}</div>
                </div>`
                )
                .join("")}
            </div>
            <div id="ov-load-chart"></div>
          </div>
        </div>` : ""}

        ${
          state.profileSubTab === "volume"
            ? `<!-- Weekly Muscle Group Volume + Bodyweight Log -->
        <div class="grid-2">
          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">Weekly Muscle Volume</h2>
              <span class="card-meta">Sets vs. target range</span>
            </div>
            <div class="stack-sm">
              ${muscle_volume
                .map((m) => {
                  const pct = m.sets > 0 ? Math.max(5, Math.min(100, (m.sets / maxSets) * 100)) : 0;
                  const deltaStr = m.delta_sets > 0 ? `+${m.delta_sets}` : m.delta_sets < 0 ? `${m.delta_sets}` : "0";
                  const badgeCls =
                    m.status === "optimal"
                      ? "badge-positive"
                      : m.status === "under"
                      ? "badge-warning"
                      : "";
                  return `
                  <div class="muscle-bar-row">
                    <span style="color:${m.sets > 0 ? "var(--text)" : "var(--text-muted)"};">${esc(m.muscle_group)}</span>
                    <div class="muscle-bar-track" title="Target: ${m.target_min}–${m.target_max} sets · Last week: ${m.last_week_sets}">
                      <div class="muscle-bar-fill ${m.status}" style="width:${pct}%;"></div>
                    </div>
                    <div class="row" style="justify-content:flex-end;gap:6px;">
                      <span class="num" style="font-weight:500;">${m.sets}</span>
                      <span class="badge num ${badgeCls}" title="vs last week (${m.last_week_sets} sets)">${deltaStr}</span>
                    </div>
                  </div>`;
                })
                .join("")}
            </div>
          </div>

          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">Bodyweight Log</h2>
              ${
                bodyweight.latest_kg
                  ? `<div class="row" style="gap:6px;">
                      <span class="num" style="font-weight:600;">${bodyweight.latest_kg} kg</span>
                      ${
                        bodyweight.delta_kg !== null && bodyweight.delta_kg !== 0
                          ? `<span class="badge num ${bodyweight.delta_kg < 0 ? "badge-positive" : "badge-accent"}">${bodyweight.delta_kg > 0 ? `+${bodyweight.delta_kg}` : bodyweight.delta_kg} kg</span>`
                          : ""
                      }
                    </div>`
                  : ""
              }
            </div>

            <form id="bw-form" class="row" style="flex-wrap:wrap;">
              <input type="date" id="bw-date" class="input" value="${todayISO()}" style="flex:1 1 125px;" required />
              <input type="number" id="bw-kg" step="0.1" min="20" max="350" class="input num" placeholder="kg" style="width:88px;" required />
              <input type="text" id="bw-note" class="input" placeholder="Note (optional)" style="flex:1 1 110px;" />
              <button type="submit" class="btn btn-primary btn-sm">Log</button>
            </form>

            <div id="bw-chart"></div>

            ${
              bodyweight.entries.length > 0
                ? `<div style="border-top:1px solid var(--border);padding-top:10px;max-height:118px;overflow-y:auto;" class="stack-xs">
                    ${[...bodyweight.entries]
                      .reverse()
                      .slice(0, 5)
                      .map(
                        (e) => `
                      <div class="row-between" style="font-size:12.5px;color:var(--text-secondary);">
                        <span>${fmtShort(e.date)}${e.note ? ` · ${esc(e.note)}` : ""}</span>
                        <div class="row" style="gap:8px;">
                          <span class="num" style="color:var(--text);font-weight:500;">${e.weight_kg} kg</span>
                          <button class="btn btn-ghost btn-icon bw-del" data-id="${esc(e.id)}" title="Delete">${ICONS.trash}</button>
                        </div>
                      </div>`
                      )
                      .join("")}
                  </div>`
                : ""
            }
          </div>
        </div>` : ""}

        ${
          state.profileSubTab === "history"
            ? `<!-- PR Trophy Timeline + Recent Sessions -->
        <div class="grid-2">
          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">Recent PR Milestones</h2>
              <span class="card-meta">Chronological</span>
            </div>
            ${
              pr_timeline.length === 0
                ? `<p class="card-meta" style="margin:0;">Log at least 2 sessions for an exercise to unlock PR tracking.</p>`
                : `<div class="stack-sm">
                    ${pr_timeline
                      .map(
                        (pr) => `
                      <div class="row-between" style="font-size:12.5px;padding-bottom:7px;border-bottom:1px solid var(--border);">
                        <div>
                          <div style="font-weight:500;">${esc(pr.exercise_name)}</div>
                          <div style="font-size:11.5px;color:var(--text-muted);">${fmtShort(pr.date)} · ${esc(pr.pr_type)}</div>
                        </div>
                        <span class="badge badge-positive num">${pr.previous_value} → ${pr.value} kg</span>
                      </div>`
                      )
                      .join("")}
                  </div>`
            }
          </div>

          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">Recent Sessions</h2>
              <span class="card-meta">Click row to inspect</span>
            </div>
            ${
              recent_sessions.length === 0
                ? `<p class="card-meta" style="margin:0;">No sessions logged yet.</p>`
                : `<div class="table-wrap">
                    <table class="clean-table">
                      <thead>
                        <tr><th>Date</th><th>Routine</th><th>Sets</th><th>Volume</th><th></th></tr>
                      </thead>
                      <tbody>
                        ${recent_sessions
                          .map(
                            (s) => `
                          <tr class="clickable-row session-inspect" data-id="${esc(s.id)}">
                            <td class="num">${fmtShort(s.date)}</td>
                            <td style="font-weight:500;">${esc(s.routine_name)}</td>
                            <td class="num">${s.working_sets}</td>
                            <td class="num">${s.total_volume_kg.toLocaleString()} kg</td>
                            <td style="text-align:right;">
                              <button class="btn btn-ghost btn-icon sess-del" data-id="${esc(s.id)}" title="Delete">${ICONS.trash}</button>
                            </td>
                          </tr>`
                          )
                          .join("")}
                      </tbody>
                    </table>
                  </div>`
            }
          </div>
        </div>` : ""}
      </div>
    `;

    document.getElementById("ov-start-btn")?.addEventListener("click", () => {
      state.trainSubTab = "workout";
      switchTab("train");
    });
    document.getElementById("pf-setup-btn")?.addEventListener("click", openProfileSetupModal);
    document.getElementById("pf-banner-btn")?.addEventListener("click", openProfileSetupModal);
    root.querySelectorAll(".pf-subtab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.profileSubTab = btn.dataset.sub;
        render();
      });
    });

    const ovLoadEl = document.getElementById("ov-load-chart");
    if (ovLoadEl) {
      mountBarChart(ovLoadEl, {
        bars: weekly_volume_trend.map((w) => ({
          label: w.label,
          value: w.volume_kg,
          sessions: w.sessions,
        })),
        height: 150,
      });
    }

    const bwChartEl = document.getElementById("bw-chart");
    if (bwChartEl) {
      mountLineChart(bwChartEl, {
        points: bodyweight.entries.map((b) => ({
          label: fmtShort(b.date),
          value: b.weight_kg,
          subLabel: b.note || undefined,
        })),
        secondaryPoints: bodyweight.entries.map((b) => ({
          label: fmtShort(b.date),
          value: b.moving_avg_7d,
        })),
        secondaryLabel: "7d Avg",
        unit: "kg",
        height: 165,
        emptyText: "Log bodyweight entries to plot daily + 7-day trend.",
      });
    }

    document.getElementById("bw-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const dateVal = document.getElementById("bw-date").value;
      const kgVal = parseFloat(document.getElementById("bw-kg").value);
      const noteVal = document.getElementById("bw-note").value;
      if (!dateVal || !Number.isFinite(kgVal)) return;
      try {
        await api("/api/bodyweight", {
          method: "POST",
          body: JSON.stringify({ date: dateVal, weight_kg: kgVal, note: noteVal || null }),
        });
        toast("Bodyweight logged");
        await loadBaseData();
        render();
      } catch (err) {
        toast(err.message);
      }
    });

    root.querySelectorAll(".bw-del").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await api(`/api/bodyweight/${encodeURIComponent(btn.dataset.id)}`, { method: "DELETE" });
        await loadBaseData();
        render();
      });
    });

    root.querySelectorAll(".sess-del").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await api(`/api/sessions/${encodeURIComponent(btn.dataset.id)}`, { method: "DELETE" });
        toast("Session removed");
        await loadBaseData();
        render();
      });
    });

    root.querySelectorAll(".session-inspect").forEach((row) => {
      row.addEventListener("click", async () => {
        const detail = await api(`/api/sessions/${encodeURIComponent(row.dataset.id)}`);
        showSessionInspector(detail);
      });
    });
  }

  function showSessionInspector(detail) {
    openModal(`
      <div class="stack-md">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-size:17px;font-weight:600;">${esc(detail.routine_name)}</h2>
            <div style="font-size:12.5px;color:var(--text-secondary);">${fmtFull(detail.date)} · ${detail.duration_minutes} min · ${detail.total_volume_kg.toLocaleString()} kg</div>
          </div>
          <button class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
        </div>
        ${detail.notes ? `<div class="callout">${esc(detail.notes)}</div>` : ""}
        <div class="stack-sm">
          ${detail.exercises
            .map(
              (ex) => `
            <div style="border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;">
              <div class="row-between" style="margin-bottom:6px;">
                <span style="font-weight:600;font-size:13.5px;">${esc(ex.exercise_name)}</span>
                <span class="card-meta num">${ex.volume_kg.toLocaleString()} kg · e1RM ${ex.best_e1rm} kg</span>
              </div>
              <div class="row" style="flex-wrap:wrap;gap:6px;">
                ${ex.sets
                  .map(
                    (s) => `
                  <span class="badge num ${s.is_warmup ? "" : "badge-accent"}">
                    ${s.is_warmup ? "W " : ""}${s.weight}×${s.reps}${s.rpe ? ` @${s.rpe}` : ""}
                  </span>`
                  )
                  .join("")}
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>
    `);
    document.getElementById("modal-close")?.addEventListener("click", closeModal);
  }

  // ------------------------------------------------------------------
  // VIEW: LOG SESSION
  // ------------------------------------------------------------------
  async function startFromRoutine(routine) {
    const prevResults = await Promise.all(
      routine.exercises.map((re) => api(`/api/exercises/${encodeURIComponent(re.exercise_id)}/previous`))
    );
    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    const exercises = routine.exercises.map((re, idx) => {
      const prev = prevResults[idx];
      const exMeta = exMap.get(re.exercise_id);
      const fallbackWeight = exMeta?.equipment === "Bodyweight" ? 0 : 20;
      const sets = Array.from({ length: re.default_sets }).map((_, sIdx) => {
        const ps = prev.sets[sIdx] || prev.sets[prev.sets.length - 1];
        return {
          weight: ps ? ps.weight : fallbackWeight,
          reps: ps ? ps.reps : (exMeta?.equipment === "Bodyweight" ? 12 : 8),
          rpe: ps ? ps.rpe : null,
          is_warmup: false,
          completed: false,
        };
      });
      return {
        exercise_id: re.exercise_id,
        rest_seconds: re.rest_seconds || 90,
        prev_date: prev.date,
        prev_sets: prev.sets,
        cues: prev.cues,
        sets,
      };
    });

    state.draft = {
      routine_id: routine.id,
      routine_name: routine.name,
      date: todayISO(),
      notes: "",
      startedAt: Date.now(),
      exercises,
    };
    state.elapsedSec = 0;
    saveDraft();
    render();
  }

  function startBlankSession() {
    state.draft = {
      routine_id: null,
      routine_name: "Custom Session",
      date: todayISO(),
      notes: "",
      startedAt: Date.now(),
      exercises: [],
    };
    state.elapsedSec = 0;
    saveDraft();
    render();
  }

  async function addExerciseToDraft(exerciseId) {
    if (!state.draft || !exerciseId) return;
    const prev = await api(`/api/exercises/${encodeURIComponent(exerciseId)}/previous`);
    const exMeta = state.exercises.find((e) => e.id === exerciseId);
    const fallbackWeight = exMeta?.equipment === "Bodyweight" ? 0 : 20;
    const fallbackReps = exMeta?.equipment === "Bodyweight" ? 12 : 8;
    const count = prev.sets.length > 0 ? prev.sets.length : 3;
    const sets = Array.from({ length: count }).map((_, idx) => ({
      weight: prev.sets[idx]?.weight ?? fallbackWeight,
      reps: prev.sets[idx]?.reps ?? fallbackReps,
      rpe: prev.sets[idx]?.rpe ?? null,
      is_warmup: false,
      completed: false,
    }));
    state.draft.exercises.push({
      exercise_id: exerciseId,
      rest_seconds: 90,
      prev_date: prev.date,
      prev_sets: prev.sets,
      cues: prev.cues,
      sets,
    });
    saveDraft();
    render();
  }

  async function swapDraftExercise(exIdx, newExerciseId) {
    if (!state.draft) return;
    const current = state.draft.exercises[exIdx];
    if (!current || current.exercise_id === newExerciseId) return;

    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    const oldEx = exMap.get(current.exercise_id);
    const newEx = exMap.get(newExerciseId);
    if (!newEx) return;

    const prev = await api(`/api/exercises/${encodeURIComponent(newExerciseId)}/previous`);
    const fallbackWeight = newEx.equipment === "Bodyweight" ? 0 : 20;
    const fallbackReps = newEx.equipment === "Bodyweight" ? 12 : 8;
    const targetSetCount = Math.max(1, current.sets.length || 3);
    const sets = Array.from({ length: targetSetCount }).map((_, idx) => {
      const ps = prev.sets[idx] || prev.sets[prev.sets.length - 1];
      return {
        weight: ps ? ps.weight : fallbackWeight,
        reps: ps ? ps.reps : fallbackReps,
        rpe: ps ? ps.rpe : null,
        is_warmup: false,
        completed: false,
      };
    });

    const originalName = current.original_name || oldEx?.name || null;
    state.draft.exercises[exIdx] = {
      exercise_id: newExerciseId,
      rest_seconds: current.rest_seconds || 90,
      prev_date: prev.date,
      prev_sets: prev.sets,
      cues: prev.cues,
      original_name: newEx.name === originalName ? null : originalName,
      sets,
    };

    saveDraft();
    closeModal();
    render();
    toast(`Swapped to ${newEx.name}`);
  }

  function openSwapModal(exIdx) {
    if (!state.draft) return;
    const current = state.draft.exercises[exIdx];
    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    const currEx = exMap.get(current.exercise_id);
    const targetMuscle = currEx?.muscle_group;

    const renderList = (query = "") => {
      const q = query.trim().toLowerCase();
      const candidates = state.exercises.filter(
        (e) =>
          e.id !== current.exercise_id &&
          (!q ||
            e.name.toLowerCase().includes(q) ||
            e.muscle_group.toLowerCase().includes(q) ||
            e.equipment.toLowerCase().includes(q))
      );
      const sameMuscle = candidates.filter((e) => e.muscle_group === targetMuscle);
      const others = candidates.filter((e) => e.muscle_group !== targetMuscle);

      const renderGroup = (title, items) => {
        if (items.length === 0) return "";
        return `
          <div class="stack-xs">
            <div class="card-meta" style="font-weight:600;text-transform:uppercase;letter-spacing:0.03em;font-size:11px;margin-top:4px;">${esc(title)}</div>
            <div class="stack-xs">
              ${items
                .map(
                  (e) => `
                <button type="button" class="btn pick-swap-ex" data-id="${esc(e.id)}" style="justify-content:space-between;width:100%;padding:9px 12px;text-align:left;">
                  <div>
                    <div style="font-weight:500;">${esc(e.name)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);">${esc(e.muscle_group)} · ${esc(e.equipment)}</div>
                  </div>
                  <span class="badge num">${e.log_count} ${e.log_count === 1 ? "log" : "logs"}</span>
                </button>`
                )
                .join("")}
            </div>
          </div>
        `;
      };

      const container = document.getElementById("swap-list-container");
      if (!container) return;
      if (candidates.length === 0) {
        container.innerHTML = `<p class="card-meta" style="margin:8px 0;">No matching exercises found.</p>`;
      } else {
        container.innerHTML =
          renderGroup(`Recommended (${targetMuscle || "Same Muscle"})`, sameMuscle) +
          renderGroup("Other Exercises", others);
      }

      container.querySelectorAll(".pick-swap-ex").forEach((btn) => {
        btn.addEventListener("click", () => swapDraftExercise(exIdx, btn.dataset.id));
      });
    };

    openModal(`
      <div class="stack-md">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-size:17px;font-weight:600;">Alternate Exercise</h2>
            <div class="card-meta" style="margin-top:2px;">Replacing <strong>${esc(currEx?.name || "Exercise")}</strong> for this session only</div>
          </div>
          <button class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
        </div>

        <input type="text" id="swap-search" class="input" placeholder="Search by name, muscle, or equipment…" />

        <div id="swap-list-container" style="max-height:360px;overflow-y:auto;" class="stack-sm"></div>
      </div>
    `);

    renderList("");
    document.getElementById("modal-close")?.addEventListener("click", closeModal);
    const searchInp = document.getElementById("swap-search");
    searchInp?.focus();
    searchInp?.addEventListener("input", (e) => renderList(e.target.value));
  }

  function renderLog(root) {
    if (!state.draft) {
      const filteredRoutines = state.routines.filter(
        (r) => state.routineFilterCategory === "ALL" || (r.category || "Gym") === state.routineFilterCategory
      );
      root.innerHTML = `
        <div class="stack-lg">
          <div class="page-header">
            <div>
              <h1 class="page-title">Log Session</h1>
              <p class="page-subtitle">Pick a Gym split or a Home / Bodyweight template, or start blank.</p>
            </div>
            <div class="row" style="flex-wrap:wrap;gap:8px;">
              <div class="segmented">
                <button class="log-cat-filter ${state.routineFilterCategory === "ALL" ? "active" : ""}" data-cat="ALL">All</button>
                <button class="log-cat-filter ${state.routineFilterCategory === "Gym" ? "active" : ""}" data-cat="Gym">Gym</button>
                <button class="log-cat-filter ${state.routineFilterCategory === "Home" ? "active" : ""}" data-cat="Home">Home / Bodyweight</button>
              </div>
              <button class="btn btn-primary" id="start-blank-btn">${ICONS.plus} Empty Session</button>
            </div>
          </div>

          <div class="grid-3">
            ${filteredRoutines
              .map(
                (r) => `
              <div class="card stack-sm" style="justify-content:space-between;">
                <div class="stack-sm">
                  <div class="row-between">
                    <span style="font-weight:600;font-size:15px;">${esc(r.name)}</span>
                    <div class="row" style="gap:5px;">
                      <span class="badge ${(r.category || "Gym") === "Home" ? "badge-accent" : ""}">${esc(r.category || "Gym")}</span>
                      <span class="badge num">${r.exercises.length} lifts</span>
                    </div>
                  </div>
                  ${r.notes ? `<div style="font-size:12.5px;color:var(--text-secondary);">${esc(r.notes)}</div>` : ""}
                  <div style="font-size:12px;color:var(--text-muted);line-height:1.5;">
                    ${r.exercises.map((e) => esc(e.exercise_name)).join(" · ")}
                  </div>
                </div>
                <button class="btn btn-primary btn-sm start-rt-btn" data-id="${esc(r.id)}" style="width:100%;margin-top:8px;">
                  ${ICONS.play} Start ${esc(r.name)}
                </button>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;

      root.querySelectorAll(".log-cat-filter").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.routineFilterCategory = btn.dataset.cat;
          render();
        });
      });
      document.getElementById("start-blank-btn")?.addEventListener("click", startBlankSession);
      root.querySelectorAll(".start-rt-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rt = state.routines.find((r) => r.id === btn.dataset.id);
          if (rt) startFromRoutine(rt);
        });
      });
      return;
    }

    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    const d = state.draft;

    root.innerHTML = `
      <div class="stack-lg">
        <div class="card stack-sm">
          <div class="row-between" style="flex-wrap:wrap;gap:10px;">
            <div class="row" style="flex-wrap:wrap;gap:8px;">
              <input type="text" id="draft-name" class="input" value="${esc(d.routine_name)}" style="font-weight:600;width:190px;" />
              <input type="date" id="draft-date" class="input" value="${esc(d.date)}" />
              <span class="badge num" id="workout-elapsed">${fmtTimer(state.elapsedSec)}</span>
            </div>

            <div class="row" style="flex-wrap:wrap;gap:8px;">
              <div class="row" style="background:var(--surface-subtle);padding:4px 8px;border-radius:var(--radius-sm);border:1px solid var(--border);gap:5px;">
                <span style="font-size:11.5px;color:var(--text-secondary);">Rest</span>
                <span class="num" id="rest-timer-val" style="font-weight:600;min-width:42px;color:${state.restLeft > 0 ? "var(--accent)" : "var(--text-muted)"};">${fmtTimer(state.restLeft)}</span>
                ${[60, 90, 120, 180]
                  .map((sec) => `<button class="btn btn-ghost btn-sm rest-preset" data-sec="${sec}" style="padding:2px 6px;font-size:11.5px;">${sec}s</button>`)
                  .join("")}
                <button class="btn btn-ghost btn-sm" id="rest-mute-btn" style="padding:2px 6px;font-size:11.5px;">${state.restMuted ? "Muted" : "Sound"}</button>
              </div>
              <button class="btn btn-ghost btn-sm" id="draft-cancel-btn">Discard</button>
              <button class="btn btn-primary btn-sm" id="draft-finish-btn">${ICONS.check} Finish Workout</button>
            </div>
          </div>

          <input type="text" id="draft-notes" class="input" value="${esc(d.notes)}" placeholder="Session notes (energy, sleep, gym cues…)" />
        </div>

        ${
          d.exercises.length === 0
            ? `<div class="card" style="text-align:center;padding:30px;color:var(--text-secondary);">No exercises added yet. Use the picker below to add lifts.</div>`
            : `<div class="stack-md">
                ${d.exercises
                  .map((exLog, exIdx) => {
                    const ex = exMap.get(exLog.exercise_id);
                    const topWeight = Math.max(...exLog.sets.map((s) => s.weight), 20);
                    return `
                  <div class="card stack-sm">
                    <div class="row-between" style="flex-wrap:wrap;gap:8px;">
                      <div>
                        <div class="row" style="gap:8px;flex-wrap:wrap;">
                          <span style="font-weight:600;font-size:15px;">${esc(ex?.name || "Exercise")}</span>
                          ${ex ? `<span class="badge">${esc(ex.muscle_group)}</span>` : ""}
                          ${exLog.original_name ? `<span class="badge badge-accent">Alt for ${esc(exLog.original_name)}</span>` : ""}
                        </div>
                        ${
                          exLog.cues || ex?.cues
                            ? `<div style="font-size:12px;color:var(--accent);margin-top:2px;">Cue: ${esc(exLog.cues || ex.cues)}</div>`
                            : ""
                        }
                        ${
                          exLog.prev_sets?.length
                            ? `<div class="num" style="font-size:12px;color:var(--text-muted);margin-top:2px;">Last (${fmtShort(exLog.prev_date)}): ${exLog.prev_sets.map((s) => `${s.weight === 0 ? "BW" : `${s.weight}kg`}×${s.reps}`).join(", ")}</div>`
                            : ""
                        }
                      </div>
                      <div class="row" style="gap:4px;">
                        <button class="btn btn-ghost btn-sm swap-ex-btn" data-ex="${exIdx}" title="Swap to an alternate exercise">${ICONS.swap} Swap</button>
                        ${
                          ex?.equipment === "Barbell"
                            ? `<button class="btn btn-ghost btn-sm open-plates-modal" data-weight="${topWeight}">${ICONS.plates} Plates</button>`
                            : ""
                        }
                        <button class="btn btn-ghost btn-icon rem-ex-btn" data-ex="${exIdx}" title="Remove exercise">${ICONS.close}</button>
                      </div>
                    </div>

                    <div class="table-wrap">
                      <table class="clean-table">
                        <thead>
                          <tr>
                            <th style="width:46px;">Set</th>
                            <th>Prev</th>
                            <th>Weight (kg)</th>
                            <th>Reps</th>
                            <th>RPE</th>
                            <th style="text-align:right;">Done</th>
                            <th style="width:32px;"></th>
                          </tr>
                        </thead>
                        <tbody>
                          ${exLog.sets
                            .map((s, sIdx) => {
                              const prevSet = exLog.prev_sets?.[sIdx];
                              return `
                            <tr style="${s.completed ? "background:var(--positive-bg);" : ""}">
                              <td>
                                <button class="btn btn-ghost btn-sm num toggle-warmup" data-ex="${exIdx}" data-set="${sIdx}" style="padding:2px 7px;font-weight:600;color:${s.is_warmup ? "var(--text-muted)" : "var(--text)"};" title="Toggle Warmup / Working">${s.is_warmup ? "W" : sIdx + 1}</button>
                              </td>
                              <td class="num" style="font-size:12px;color:var(--text-muted);">${prevSet ? `${prevSet.weight}×${prevSet.reps}` : "—"}</td>
                              <td>
                                <div class="row" style="gap:4px;">
                                  <button class="btn btn-ghost btn-sm nudge-w" data-ex="${exIdx}" data-set="${sIdx}" data-delta="-2.5" style="padding:4px 6px;">-</button>
                                  <input type="number" step="0.5" min="0" class="input input-compact set-w" data-ex="${exIdx}" data-set="${sIdx}" value="${s.weight}" />
                                  <button class="btn btn-ghost btn-sm nudge-w" data-ex="${exIdx}" data-set="${sIdx}" data-delta="2.5" style="padding:4px 6px;">+</button>
                                </div>
                              </td>
                              <td>
                                <input type="number" min="1" class="input input-compact set-r" data-ex="${exIdx}" data-set="${sIdx}" value="${s.reps}" />
                              </td>
                              <td>
                                <select class="select set-rpe" data-ex="${exIdx}" data-set="${sIdx}" style="padding:5px 6px;font-size:12px;">
                                  <option value="">—</option>
                                  ${[7, 7.5, 8, 8.5, 9, 9.5, 10]
                                    .map((v) => `<option value="${v}" ${s.rpe === v ? "selected" : ""}>${v}</option>`)
                                    .join("")}
                                </select>
                              </td>
                              <td style="text-align:right;">
                                <button class="btn btn-sm toggle-done ${s.completed ? "btn-primary" : ""}" data-ex="${exIdx}" data-set="${sIdx}">${ICONS.check}</button>
                              </td>
                              <td>
                                <button class="btn btn-ghost btn-icon rem-set" data-ex="${exIdx}" data-set="${sIdx}">${ICONS.trash}</button>
                              </td>
                            </tr>`;
                            })
                            .join("")}
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <button class="btn btn-ghost btn-sm add-set-btn" data-ex="${exIdx}">${ICONS.plus} Add Set</button>
                    </div>
                  </div>`;
                  })
                  .join("")}
              </div>`
        }

        <div class="card row" style="flex-wrap:wrap;">
          <select id="add-ex-select" class="select" style="flex:1 1 240px;">
            <option value="">Select an exercise to add…</option>
            ${state.exercises.map((e) => `<option value="${esc(e.id)}">${esc(e.name)} (${esc(e.muscle_group)})</option>`).join("")}
          </select>
          <button class="btn" id="add-ex-btn">${ICONS.plus} Add Exercise</button>
        </div>
      </div>
    `;

    document.getElementById("draft-name")?.addEventListener("input", (e) => {
      state.draft.routine_name = e.target.value;
      saveDraft();
    });
    document.getElementById("draft-date")?.addEventListener("change", (e) => {
      state.draft.date = e.target.value;
      saveDraft();
    });
    document.getElementById("draft-notes")?.addEventListener("input", (e) => {
      state.draft.notes = e.target.value;
      saveDraft();
    });

    root.querySelectorAll(".rest-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.restLeft = Number(btn.dataset.sec);
        state.restRunning = true;
        render();
      });
    });

    document.getElementById("rest-mute-btn")?.addEventListener("click", () => {
      state.restMuted = !state.restMuted;
      render();
    });

    document.getElementById("draft-cancel-btn")?.addEventListener("click", () => {
      state.draft = null;
      state.restRunning = false;
      state.restLeft = 0;
      saveDraft();
      render();
    });

    document.getElementById("add-ex-btn")?.addEventListener("click", () => {
      const sel = document.getElementById("add-ex-select");
      if (sel?.value) addExerciseToDraft(sel.value);
    });

    root.querySelectorAll(".swap-ex-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        openSwapModal(Number(btn.dataset.ex));
      });
    });

    root.querySelectorAll(".rem-ex-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.draft.exercises.splice(Number(btn.dataset.ex), 1);
        saveDraft();
        render();
      });
    });

    root.querySelectorAll(".add-set-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = state.draft.exercises[Number(btn.dataset.ex)];
        const last = ex.sets[ex.sets.length - 1];
        ex.sets.push({
          weight: last ? last.weight : 20,
          reps: last ? last.reps : 8,
          rpe: last ? last.rpe : null,
          is_warmup: false,
          completed: false,
        });
        saveDraft();
        render();
      });
    });

    root.querySelectorAll(".rem-set").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = state.draft.exercises[Number(btn.dataset.ex)];
        ex.sets.splice(Number(btn.dataset.set), 1);
        saveDraft();
        render();
      });
    });

    root.querySelectorAll(".toggle-warmup").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = state.draft.exercises[Number(btn.dataset.ex)].sets[Number(btn.dataset.set)];
        s.is_warmup = !s.is_warmup;
        saveDraft();
        render();
      });
    });

    root.querySelectorAll(".nudge-w").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = state.draft.exercises[Number(btn.dataset.ex)].sets[Number(btn.dataset.set)];
        s.weight = Math.max(0, Math.round((s.weight + Number(btn.dataset.delta)) * 10) / 10);
        saveDraft();
        render();
      });
    });

    root.querySelectorAll(".set-w").forEach((inp) => {
      inp.addEventListener("change", () => {
        const s = state.draft.exercises[Number(inp.dataset.ex)].sets[Number(inp.dataset.set)];
        s.weight = Math.max(0, parseFloat(inp.value) || 0);
        saveDraft();
      });
    });

    root.querySelectorAll(".set-r").forEach((inp) => {
      inp.addEventListener("change", () => {
        const s = state.draft.exercises[Number(inp.dataset.ex)].sets[Number(inp.dataset.set)];
        s.reps = Math.max(1, parseInt(inp.value, 10) || 1);
        saveDraft();
      });
    });

    root.querySelectorAll(".set-rpe").forEach((sel) => {
      sel.addEventListener("change", () => {
        const s = state.draft.exercises[Number(sel.dataset.ex)].sets[Number(sel.dataset.set)];
        s.rpe = sel.value ? parseFloat(sel.value) : null;
        saveDraft();
      });
    });

    root.querySelectorAll(".toggle-done").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = state.draft.exercises[Number(btn.dataset.ex)];
        const s = ex.sets[Number(btn.dataset.set)];
        s.completed = !s.completed;
        if (s.completed) {
          state.restLeft = ex.rest_seconds || 90;
          state.restRunning = true;
        }
        saveDraft();
        render();
      });
    });

    root.querySelectorAll(".open-plates-modal").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const w = parseFloat(btn.dataset.weight) || 60;
        const res = await api(`/api/tools/plate-calculator?target_kg=${w}&barbell_kg=20`);
        openModal(`
          <div class="stack-md">
            <div class="row-between">
              <h2 style="margin:0;font-size:17px;">Barbell Plate Breakdown</h2>
              <button class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
            </div>
            ${renderPlateVisualHTML(res)}
          </div>
        `);
        document.getElementById("modal-close")?.addEventListener("click", closeModal);
      });
    });

    document.getElementById("draft-finish-btn")?.addEventListener("click", async () => {
      const cleaned = state.draft.exercises
        .map((ex) => ({
          exercise_id: ex.exercise_id,
          sets: ex.sets.filter((s) => s.reps > 0),
        }))
        .filter((ex) => ex.sets.length > 0);

      if (cleaned.length === 0) {
        toast("Add at least one set before finishing");
        return;
      }

      const payload = {
        date: state.draft.date,
        started_at: new Date(state.draft.startedAt).toISOString(),
        ended_at: new Date().toISOString(),
        duration_minutes: Math.max(1, Math.round(state.elapsedSec / 60) || 45),
        routine_id: state.draft.routine_id,
        routine_name: state.draft.routine_name.trim() || "Workout",
        notes: state.draft.notes.trim() || null,
        exercises: cleaned,
      };

      try {
        const resp = await api("/api/sessions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        state.draft = null;
        state.restRunning = false;
        state.restLeft = 0;
        saveDraft();
        await loadBaseData();
        showPostWorkoutSummary(resp);
      } catch (err) {
        toast(err.message);
      }
    });
  }

  function showPostWorkoutSummary({ session, prs }) {
    openModal(`
      <div class="stack-md">
        <div class="row-between">
          <div class="row" style="gap:8px;">
            <span style="color:var(--positive);">${ICONS.check}</span>
            <h2 style="margin:0;font-size:17px;font-weight:600;">Session Complete</h2>
          </div>
          <button class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
        </div>

        <div style="font-size:13px;color:var(--text-secondary);">
          <strong style="color:var(--text);">${esc(session.routine_name)}</strong> · ${fmtFull(session.date)}
        </div>

        <div class="grid-3">
          <div style="background:var(--surface-subtle);padding:12px;border-radius:var(--radius-sm);">
            <div class="stat-label">Duration</div>
            <div class="num" style="font-size:18px;font-weight:600;">${session.duration_minutes} min</div>
          </div>
          <div style="background:var(--surface-subtle);padding:12px;border-radius:var(--radius-sm);">
            <div class="stat-label">Volume</div>
            <div class="num" style="font-size:18px;font-weight:600;">${session.total_volume_kg.toLocaleString()} kg</div>
          </div>
          <div style="background:var(--surface-subtle);padding:12px;border-radius:var(--radius-sm);">
            <div class="stat-label">Sets / Avg RPE</div>
            <div class="num" style="font-size:18px;font-weight:600;">${session.working_sets}${session.avg_rpe ? ` · @${session.avg_rpe}` : ""}</div>
          </div>
        </div>

        ${
          prs.length > 0
            ? `<div style="border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px 14px;" class="stack-sm">
                <div class="row" style="gap:6px;font-weight:600;font-size:13px;color:var(--positive);">
                  ${ICONS.award} <span>New Personal Records (${prs.length})</span>
                </div>
                ${prs
                  .map(
                    (pr) => `
                  <div class="row-between" style="font-size:12.5px;">
                    <span>${esc(pr.exercise_name)}</span>
                    <span class="badge badge-positive num">${esc(pr.pr_type)}: ${pr.previous_value} → ${pr.value} kg</span>
                  </div>`
                  )
                  .join("")}
              </div>`
            : `<div class="callout">Session saved to SQLite history. Keep stacking workouts.</div>`
        }

        <div style="display:flex;justify-content:flex-end;">
          <button class="btn btn-primary" id="summary-done-btn">View Profile</button>
        </div>
      </div>
    `);
    document.getElementById("modal-close")?.addEventListener("click", closeModal);
    document.getElementById("summary-done-btn")?.addEventListener("click", () => {
      closeModal();
      switchTab("profile");
    });
  }

  // ------------------------------------------------------------------
  // VIEW: RUNNING LOGGER
  // ------------------------------------------------------------------
  function fmtPaceFromSec(secPerKm) {
    if (!Number.isFinite(secPerKm) || secPerKm <= 0) return "—";
    const total = Math.round(secPerKm);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")} /km`;
  }

  function renderRunning(root) {
    const rd = state.runsData;
    if (!rd) return;
    const { summary, weekly_mileage_trend, race_predictions, prediction_source, shoes, chart_series, runs } = rd;

    root.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Running Log</h1>
            <p class="page-subtitle">Track mileage, pace progression, shoe wear, and predicted race times.</p>
          </div>
          <a href="/api/runs/export-csv" class="btn btn-sm" style="text-decoration:none;">Export Runs CSV</a>
        </div>

        <div class="grid-4">
          <div class="stat-card">
            <div class="stat-label">This Week</div>
            <div class="stat-value num">${summary.weekly_distance_km} km</div>
            <div class="stat-sub">${summary.running_streak_weeks} wk streak</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">This Month</div>
            <div class="stat-value num">${summary.monthly_distance_km} km</div>
            <div class="stat-sub">${summary.total_runs} total runs (${summary.total_distance_km} km)</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Avg / Best Pace</div>
            <div class="stat-value num" style="font-size:19px;">${esc(summary.avg_pace_formatted)}</div>
            <div class="stat-sub">Best: ${esc(summary.best_pace_formatted)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Longest Run</div>
            <div class="stat-value num">${summary.longest_run_km} km</div>
            <div class="stat-sub">${summary.total_elevation_m} m total elevation</div>
          </div>
        </div>

        <!-- Log Run Form -->
        <form id="run-form" class="card stack-md">
          <div class="row-between" style="flex-wrap:wrap;gap:8px;">
            <h2 class="card-title">Log a Run</h2>
            <span class="badge badge-accent num" id="run-live-pace">Pace preview: —</span>
          </div>

          <div class="row" style="flex-wrap:wrap;gap:10px;">
            <div class="stack-xs" style="flex:1 1 130px;">
              <label class="card-meta" for="run-date">Date</label>
              <input type="date" id="run-date" class="input" value="${todayISO()}" required />
            </div>
            <div class="stack-xs" style="flex:1 1 120px;">
              <label class="card-meta" for="run-type">Run Type</label>
              <select id="run-type" class="select">
                ${RUN_TYPES.map((t) => `<option value="${t}">${t}</option>`).join("")}
              </select>
            </div>
            <div class="stack-xs" style="width:110px;">
              <label class="card-meta" for="run-dist">Distance (km)</label>
              <input type="number" step="0.01" min="0.1" max="300" id="run-dist" class="input num" placeholder="5.00" required />
            </div>
            <div class="stack-xs">
              <label class="card-meta">Duration (min : sec)</label>
              <div class="row" style="gap:4px;">
                <input type="number" min="0" max="1440" id="run-min" class="input input-compact" placeholder="25" required />
                <span style="color:var(--text-muted);">:</span>
                <input type="number" min="0" max="59" id="run-sec" class="input input-compact" placeholder="30" value="0" />
              </div>
            </div>
            <div class="stack-xs" style="width:92px;">
              <label class="card-meta" for="run-elev">Elev (m)</label>
              <input type="number" min="0" max="10000" id="run-elev" class="input num" placeholder="35" />
            </div>
            <div class="stack-xs" style="width:92px;">
              <label class="card-meta" for="run-hr">Avg HR</label>
              <input type="number" min="40" max="240" id="run-hr" class="input num" placeholder="152" />
            </div>
            <div class="stack-xs" style="width:80px;">
              <label class="card-meta" for="run-rpe">RPE</label>
              <select id="run-rpe" class="select">
                <option value="">—</option>
                ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => `<option value="${v}">${v}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="row" style="flex-wrap:wrap;gap:10px;">
            <input type="text" id="run-shoe" class="input" placeholder="Shoe (e.g., Pegasus 41)" style="flex:1 1 180px;" />
            <input type="text" id="run-notes" class="input" placeholder="Notes (splits, weather, leg feel…)" style="flex:2 1 240px;" />
            <button type="submit" class="btn btn-primary btn-sm">${ICONS.plus} Save Run</button>
          </div>
        </form>

        <!-- Charts -->
        <div class="grid-2">
          <div class="card stack-md">
            <div class="row-between" style="flex-wrap:wrap;gap:8px;">
              <h2 class="card-title">Pace &amp; Distance Trend</h2>
              <div class="row" style="flex-wrap:wrap;gap:6px;">
                <div class="segmented">
                  <button class="run-metric ${state.runChartMetric === "distance_km" ? "active" : ""}" data-m="distance_km">Distance</button>
                  <button class="run-metric ${state.runChartMetric === "pace_sec_per_km" ? "active" : ""}" data-m="pace_sec_per_km">Pace</button>
                </div>
                <select id="run-filter-type" class="select" style="padding:4px 8px;font-size:12px;">
                  <option value="ALL">All Types</option>
                  ${RUN_TYPES.map((t) => `<option value="${t}" ${state.runFilterType === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
                <div class="segmented">
                  ${["1M", "3M", "6M", "ALL"]
                    .map((r) => `<button class="run-range ${state.runRange === r ? "active" : ""}" data-r="${r}">${r}</button>`)
                    .join("")}
                </div>
              </div>
            </div>
            <div id="run-trend-chart"></div>
          </div>

          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">8-Week Mileage</h2>
              <span class="card-meta">Kilometers per week</span>
            </div>
            <div id="run-weekly-chart"></div>
          </div>
        </div>

        <!-- Race Predictor + Shoe Mileage -->
        <div class="grid-2">
          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">Race Time Predictor</h2>
              <span class="card-meta">${prediction_source ? `Based on ${prediction_source.distance_km} km @ ${prediction_source.pace_formatted}` : "Log >=3 km run"}</span>
            </div>
            ${
              race_predictions.length === 0
                ? `<p class="card-meta" style="margin:0;">Log at least one run of 3 km or longer to estimate 5K–Marathon times.</p>`
                : `<div class="grid-2">
                    ${race_predictions
                      .map(
                        (rp) => `
                      <div style="background:var(--surface-subtle);padding:10px 12px;border-radius:var(--radius-sm);">
                        <div class="stat-label">${esc(rp.distance_label)}</div>
                        <div class="row-between">
                          <span class="num" style="font-size:16px;font-weight:600;">${esc(rp.predicted_time)}</span>
                          <span class="card-meta num">${esc(rp.predicted_pace)}</span>
                        </div>
                      </div>`
                      )
                      .join("")}
                  </div>`
            }
          </div>

          <div class="card stack-md">
            <div class="row-between">
              <h2 class="card-title">Shoe Mileage</h2>
              <span class="card-meta">Cumulative distance</span>
            </div>
            ${
              shoes.length === 0
                ? `<p class="card-meta" style="margin:0;">Add a shoe name when logging runs to track shoe wear.</p>`
                : `<div class="stack-sm">
                    ${shoes
                      .map(
                        (sh) => `
                      <div class="row-between" style="font-size:13px;padding-bottom:6px;border-bottom:1px solid var(--border);">
                        <span style="font-weight:500;">${esc(sh.shoe)}</span>
                        <span class="num card-meta"><strong style="color:var(--text);">${sh.distance_km} km</strong> · ${sh.runs} ${sh.runs === 1 ? "run" : "runs"}</span>
                      </div>`
                      )
                      .join("")}
                  </div>`
            }
          </div>
        </div>

        <!-- Run History Table -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Run History</h2>
            <span class="card-meta">${runs.length} logged</span>
          </div>
          ${
            runs.length === 0
              ? `<p class="card-meta" style="margin:0;">No runs matching the current filter.</p>`
              : `<div class="table-wrap">
                  <table class="clean-table">
                    <thead>
                      <tr><th>Date</th><th>Type</th><th>Distance</th><th>Duration</th><th>Pace</th><th>HR / Elev</th><th>Shoe</th><th></th></tr>
                    </thead>
                    <tbody>
                      ${runs
                        .map(
                          (r) => `
                        <tr>
                          <td class="num">${fmtShort(r.date)}</td>
                          <td><span class="badge ${r.run_type === "Race" || r.run_type === "Tempo" || r.run_type === "Intervals" ? "badge-accent" : ""}">${esc(r.run_type)}</span></td>
                          <td class="num" style="font-weight:500;">${r.distance_km} km</td>
                          <td class="num">${esc(r.duration_formatted)}</td>
                          <td class="num" style="font-weight:500;">${esc(r.pace_formatted)}</td>
                          <td class="num" style="color:var(--text-secondary);font-size:12px;">${r.avg_hr ? `${r.avg_hr} bpm` : "—"}${r.elevation_m !== null ? ` · +${r.elevation_m}m` : ""}</td>
                          <td style="color:var(--text-secondary);font-size:12.5px;">${esc(r.shoe || "—")}</td>
                          <td style="text-align:right;">
                            <button class="btn btn-ghost btn-icon run-del" data-id="${esc(r.id)}" title="Delete run">${ICONS.trash}</button>
                          </td>
                        </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>`
          }
        </div>
      </div>
    `;

    // Live pace preview
    const updatePacePreview = () => {
      const dist = parseFloat(document.getElementById("run-dist")?.value);
      const mins = parseInt(document.getElementById("run-min")?.value, 10) || 0;
      const secs = parseInt(document.getElementById("run-sec")?.value, 10) || 0;
      const totalSec = mins * 60 + secs;
      const badge = document.getElementById("run-live-pace");
      if (!badge) return;
      if (dist > 0 && totalSec > 0) {
        const pace = totalSec / dist;
        const speed = (dist / (totalSec / 3600)).toFixed(1);
        badge.textContent = `Pace: ${fmtPaceFromSec(pace)} · ${speed} km/h`;
      } else {
        badge.textContent = "Pace preview: —";
      }
    };
    ["run-dist", "run-min", "run-sec"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", updatePacePreview);
    });

    // Trend chart
    const isPace = state.runChartMetric === "pace_sec_per_km";
    mountLineChart(document.getElementById("run-trend-chart"), {
      points: chart_series.map((r) => ({
        label: fmtShort(r.date),
        subLabel: `${r.run_type} · ${r.distance_km} km`,
        value: isPace ? Math.round((r.pace_sec_per_km / 60) * 100) / 100 : r.distance_km,
        paceText: r.pace_formatted,
      })),
      unit: isPace ? "min/km" : "km",
      height: 205,
      emptyText: "Log runs to visualize pace and distance trends.",
      formatValue: isPace ? (pt) => esc(pt.paceText) : null,
    });

    mountBarChart(document.getElementById("run-weekly-chart"), {
      bars: weekly_mileage_trend.map((w) => ({
        label: w.label,
        value: w.distance_km,
        sessions: w.runs,
      })),
      height: 205,
      unit: "km",
    });

    document.getElementById("run-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const dist = parseFloat(document.getElementById("run-dist").value);
      const mins = parseInt(document.getElementById("run-min").value, 10) || 0;
      const secs = parseInt(document.getElementById("run-sec").value, 10) || 0;
      const totalSec = mins * 60 + secs;
      if (!Number.isFinite(dist) || dist <= 0 || totalSec < 10) {
        toast("Enter a valid distance and duration");
        return;
      }
      const elevVal = document.getElementById("run-elev").value;
      const hrVal = document.getElementById("run-hr").value;
      const rpeVal = document.getElementById("run-rpe").value;

      try {
        const res = await api("/api/runs", {
          method: "POST",
          body: JSON.stringify({
            date: document.getElementById("run-date").value,
            run_type: document.getElementById("run-type").value,
            distance_km: dist,
            duration_seconds: totalSec,
            elevation_m: elevVal ? parseInt(elevVal, 10) : null,
            avg_hr: hrVal ? parseInt(hrVal, 10) : null,
            perceived_effort: rpeVal ? parseInt(rpeVal, 10) : null,
            shoe: document.getElementById("run-shoe").value || null,
            notes: document.getElementById("run-notes").value || null,
          }),
        });
        await Promise.all([loadRunsData(), loadBaseData()]);
        render();
        if (res.prs && res.prs.length > 0) {
          openModal(`
            <div class="stack-md">
              <div class="row-between">
                <div class="row" style="gap:8px;color:var(--positive);">${ICONS.award} <h2 style="margin:0;font-size:17px;">New Running PR!</h2></div>
                <button class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
              </div>
              <div class="stack-sm">
                ${res.prs
                  .map(
                    (pr) => `
                  <div class="row-between" style="font-size:13px;">
                    <span>${esc(pr.pr_type)}</span>
                    <span class="badge badge-positive num">${esc(pr.previous_value)} → ${esc(pr.value)}</span>
                  </div>`
                  )
                  .join("")}
              </div>
            </div>
          `);
          document.getElementById("modal-close")?.addEventListener("click", closeModal);
        } else {
          toast(`Logged ${res.run.distance_km} km (${res.run.pace_formatted})`);
        }
      } catch (err) {
        toast(err.message);
      }
    });

    root.querySelectorAll(".run-metric").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.runChartMetric = btn.dataset.m;
        render();
      });
    });

    document.getElementById("run-filter-type")?.addEventListener("change", async (e) => {
      state.runFilterType = e.target.value;
      await loadRunsData();
      render();
    });

    root.querySelectorAll(".run-range").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.runRange = btn.dataset.r;
        await loadRunsData();
        render();
      });
    });

    root.querySelectorAll(".run-del").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api(`/api/runs/${encodeURIComponent(btn.dataset.id)}`, { method: "DELETE" });
        toast("Run removed");
        await Promise.all([loadRunsData(), loadBaseData()]);
        render();
      });
    });
  }

  // ------------------------------------------------------------------
  // VIEW: FRIENDS & SOCIAL FEED
  // ------------------------------------------------------------------
  async function openFriendProfileModal(userId) {
    try {
      const fp = await api(`/api/friends/${encodeURIComponent(userId)}/profile`);
      const { profile, stats, pr_timeline, recent_sessions, recent_runs, relationship } = fp;
      const priv = profile.privacy || {};
      const relStatus = relationship?.status || "none";
      const relFrId = relationship?.friendship_id;

      openModal(`
        <div class="stack-md">
          <div class="row-between">
            <div>
              <div class="row" style="gap:8px;flex-wrap:wrap;">
                <h2 style="margin:0;font-size:18px;font-weight:600;">${esc(profile.name)}</h2>
                <span class="badge">@${esc(profile.username)}</span>
                <span class="badge badge-accent">${esc(profile.phase_goal)}</span>
                ${relStatus === "accepted" ? '<span class="badge badge-positive">Friends</span>' : ""}
                ${relStatus === "pending_incoming" ? '<span class="badge badge-warning">Requested you</span>' : ""}
                ${relStatus === "pending_outgoing" ? '<span class="badge">Request sent</span>' : ""}
              </div>
              <div class="card-meta" style="margin-top:3px;">
                ${esc(profile.experience_level)} · ${esc(profile.activity_status)} · ${esc(profile.training_environment)} · ${esc(profile.primary_focus)}
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-icon" id="modal-close">${ICONS.close}</button>
          </div>

          ${
            relStatus === "pending_incoming"
              ? `<div class="callout" style="font-size:12.5px;">
                  <span><strong>@${esc(profile.username)}</strong> sent you a friend request.</span>
                  <div class="row" style="gap:6px;">
                    <button type="button" class="btn btn-primary btn-sm modal-fr-respond" data-id="${esc(relFrId)}" data-action="accept">Accept</button>
                    <button type="button" class="btn btn-ghost btn-sm modal-fr-respond" data-id="${esc(relFrId)}" data-action="decline">Decline</button>
                  </div>
                </div>`
              : relStatus === "none"
              ? `<div class="callout" style="font-size:12.5px;">
                  <span>Viewing public profile (filtered by their privacy settings).</span>
                  <button type="button" class="btn btn-primary btn-sm modal-fr-add" data-ident="${esc(profile.friend_code)}">${ICONS.plus} Add Friend</button>
                </div>`
              : ""
          }

          ${profile.bio_notes ? `<div class="callout" style="font-size:12.5px;">${esc(profile.bio_notes)}</div>` : ""}

          <div class="grid-4">
            <div style="background:var(--surface-subtle);padding:10px;border-radius:var(--radius-sm);">
              <div class="stat-label">Streak</div>
              <div class="num" style="font-weight:600;font-size:16px;">${stats.weekly_streak} wk</div>
            </div>
            <div style="background:var(--surface-subtle);padding:10px;border-radius:var(--radius-sm);">
              <div class="stat-label">Workouts</div>
              <div class="num" style="font-weight:600;font-size:16px;">${stats.total_sessions !== null ? stats.total_sessions : "Private"}</div>
            </div>
            <div style="background:var(--surface-subtle);padding:10px;border-radius:var(--radius-sm);">
              <div class="stat-label">Run Distance</div>
              <div class="num" style="font-weight:600;font-size:16px;">${stats.weekly_run_km !== null ? `${stats.weekly_run_km} km/wk` : "Private"}</div>
            </div>
            <div style="background:var(--surface-subtle);padding:10px;border-radius:var(--radius-sm);">
              <div class="stat-label">Bodyweight</div>
              <div class="num" style="font-weight:600;font-size:16px;">${profile.current_weight_kg !== null ? `${profile.current_weight_kg} kg` : "Hidden"}</div>
            </div>
          </div>

          ${
            priv.share_calories && (profile.recommended_calories_kcal || profile.recommended_protein_g)
              ? `<div class="row" style="gap:10px;font-size:12.5px;color:var(--text-secondary);">
                  ${profile.recommended_calories_kcal ? `<span>Target: <strong>${profile.recommended_calories_kcal} kcal</strong></span>` : ""}
                  ${profile.recommended_protein_g ? `<span>Protein: <strong>${profile.recommended_protein_g} g/day</strong></span>` : ""}
                </div>`
              : ""
          }

          ${
            priv.share_prs_with_friends && pr_timeline.length > 0
              ? `<div class="stack-xs">
                  <div class="card-title">Recent PRs</div>
                  <div class="row" style="flex-wrap:wrap;gap:6px;">
                    ${pr_timeline
                      .slice(0, 4)
                      .map((pr) => `<span class="badge badge-positive num">${esc(pr.exercise_name)}: ${pr.value} kg</span>`)
                      .join("")}
                  </div>
                </div>`
              : ""
          }

          <div class="stack-xs">
            <div class="card-title">Recent Strength Sessions</div>
            ${
              !priv.share_workouts_with_friends
                ? `<div class="card-meta">${ICONS.lock} Hidden by user's privacy settings.</div>`
                : recent_sessions.length === 0
                ? `<div class="card-meta">No strength sessions logged yet.</div>`
                : `<div class="stack-xs" style="max-height:210px;overflow-y:auto;">
                    ${recent_sessions
                      .map(
                        (s) => `
                      <div style="border:1px solid var(--border);border-radius:var(--radius-sm);padding:8px 10px;">
                        <div class="row-between" style="font-size:12.5px;">
                          <strong>${esc(s.routine_name)}</strong>
                          <span class="num card-meta">${fmtShort(s.date)} · ${s.working_sets} sets · ${s.total_volume_kg.toLocaleString()} kg</span>
                        </div>
                        <div style="font-size:11.5px;color:var(--text-secondary);margin-top:3px;">
                          ${s.exercises.map((e) => `${esc(e.exercise_name)} (${e.sets.filter((st) => !st.is_warmup).map((st) => `${st.weight === 0 ? "BW" : `${st.weight}kg`}×${st.reps}`).join(", ")})`).join(" · ")}
                        </div>
                      </div>`
                      )
                      .join("")}
                  </div>`
            }
          </div>

          <div class="stack-xs">
            <div class="card-title">Recent Runs</div>
            ${
              !priv.share_runs_with_friends
                ? `<div class="card-meta">${ICONS.lock} Hidden by user's privacy settings.</div>`
                : recent_runs.length === 0
                ? `<div class="card-meta">No runs logged yet.</div>`
                : `<div class="stack-xs">
                    ${recent_runs
                      .slice(0, 4)
                      .map(
                        (r) => `
                      <div class="row-between" style="font-size:12.5px;border:1px solid var(--border);border-radius:var(--radius-sm);padding:7px 10px;">
                        <span><strong>${r.distance_km} km</strong> ${esc(r.run_type)}</span>
                        <span class="num card-meta">${fmtShort(r.date)} · ${esc(r.duration_formatted)} · ${esc(r.pace_formatted)}</span>
                      </div>`
                      )
                      .join("")}
                  </div>`
            }
          </div>
        </div>
      `);
      document.getElementById("modal-close")?.addEventListener("click", closeModal);
      document.querySelectorAll(".modal-fr-respond").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await api(`/api/friends/${encodeURIComponent(btn.dataset.id)}/respond`, {
            method: "POST",
            body: JSON.stringify({ action: btn.dataset.action }),
          });
          toast(btn.dataset.action === "accept" ? "Friend request accepted" : "Request declined");
          closeModal();
          await loadFriendsData();
          render();
        });
      });
      document.querySelectorAll(".modal-fr-add").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            const res = await api("/api/friends/request", {
              method: "POST",
              body: JSON.stringify({ identifier: btn.dataset.ident }),
            });
            toast(res.status === "accepted" ? `Connected with @${res.username}` : `Request sent to @${res.username}`);
            closeModal();
            await loadFriendsData();
            render();
          } catch (err) {
            toast(err.message);
          }
        });
      });
    } catch (err) {
      toast(err.message);
    }
  }

  function renderFriends(root) {
    const fd = state.friendsData;
    if (!fd) return;
    const { my_account, accepted, incoming_requests, outgoing_requests } = fd;
    const feed = state.feedItems || [];

    // Build 3 Separate Weekly Leaderboards (Workouts / Runners / Combined)
    const myOv = state.overview;
    const rawRoster = [
      {
        user_id: my_account.id,
        display_name: `${my_account.display_name} (You)`,
        username: my_account.username,
        workouts: myOv?.stats?.sessions_this_week ?? 0,
        working_sets: myOv?.stats?.weekly_working_sets ?? 0,
        total_sessions: myOv?.stats?.total_sessions ?? 0,
        run_km: myOv?.stats?.weekly_run_km ?? 0,
        runs_count: myOv?.stats?.weekly_runs_count ?? 0,
        total_runs: myOv?.stats?.total_runs ?? 0,
        streak: myOv?.stats?.weekly_streak ?? 0,
        is_self: true,
      },
      ...accepted.map((f) => ({
        user_id: f.user_id,
        display_name: f.display_name,
        username: f.username,
        workouts: f.sessions_this_week,
        working_sets: f.weekly_working_sets,
        total_sessions: f.total_sessions,
        run_km: f.weekly_run_km,
        runs_count: f.weekly_runs_count,
        total_runs: f.total_runs,
        streak: f.weekly_streak,
        is_self: false,
      })),
    ].map((r) => ({
      ...r,
      hybrid_score:
        r.workouts === null && r.run_km === null
          ? null
          : (r.workouts ?? 0) * 10 + (r.working_sets ?? 0) + Math.round((r.run_km ?? 0) * 4),
    }));

    const lbMode = state.leaderboardMode || "workouts";
    const leaderboard =
      lbMode === "workouts"
        ? rawRoster
            .filter((r) => r.is_self || r.total_sessions === null || r.total_sessions > 0 || (r.workouts ?? 0) > 0)
            .sort((a, b) => (b.workouts ?? -1) - (a.workouts ?? -1) || (b.working_sets ?? -1) - (a.working_sets ?? -1) || b.streak - a.streak)
        : lbMode === "runners"
        ? rawRoster
            .filter((r) => r.is_self || r.total_runs === null || r.total_runs > 0 || (r.run_km ?? 0) > 0)
            .sort((a, b) => (b.run_km ?? -1) - (a.run_km ?? -1) || (b.runs_count ?? -1) - (a.runs_count ?? -1) || b.streak - a.streak)
        : [...rawRoster].sort(
            (a, b) => (b.hybrid_score ?? -1) - (a.hybrid_score ?? -1) || b.streak - a.streak
          );

    root.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Friends &amp; Community</h1>
            <p class="page-subtitle">Add training partners, compare weekly consistency, and cheer recent workouts &amp; runs.</p>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm" id="fr-privacy-btn">${ICONS.lock} Privacy Settings</button>
            <button class="btn btn-primary btn-sm" id="fr-account-btn">${my_account.is_local_default ? "Create Verified Account" : `@${esc(my_account.username)}`}</button>
          </div>
        </div>

        <!-- My Handle + Search / Add Friend Bar -->
        <div class="grid-2">
          <div class="card row-between" style="flex-wrap:wrap;gap:10px;">
            <div>
              <div class="stat-label" style="margin-bottom:2px;">Your Athlete Handle &amp; Friend Code</div>
              <div class="row" style="gap:8px;">
                <span style="font-weight:600;font-size:15px;">@${esc(my_account.username)}</span>
                <span class="badge badge-accent num">${esc(my_account.friend_code)}</span>
                <span class="badge ${my_account.email_verified ? "badge-positive" : "badge-warning"}">${my_account.is_local_default ? "Local" : my_account.email_verified ? "Verified" : "Unverified"}</span>
              </div>
            </div>
            <button class="btn btn-sm" id="copy-friend-code" data-code="${esc(my_account.friend_code)}">Copy Code</button>
          </div>

          <form id="search-friend-form" class="card row" style="flex-wrap:wrap;gap:8px;">
            <input type="text" id="friend-search-input" class="input" value="${esc(state.friendSearchQuery)}" placeholder="Search name, @username, or IRON-XXXX…" style="flex:1 1 190px;" required />
            <button type="submit" class="btn btn-sm">Search</button>
            <button type="button" class="btn btn-primary btn-sm" id="direct-add-btn">${ICONS.plus} Add</button>
          </form>
        </div>

        <!-- Athlete Search Results -->
        ${
          state.friendSearchResults !== null
            ? `<div class="card stack-sm">
                <div class="row-between">
                  <h2 class="card-title">Search Results (${state.friendSearchResults.length})</h2>
                  <button type="button" class="btn btn-ghost btn-sm" id="clear-friend-search">Clear</button>
                </div>
                ${
                  state.friendSearchResults.length === 0
                    ? `<div class="card-meta">No matching athletes found (users with search discovery disabled can only be found via Friend Code).</div>`
                    : `<div class="stack-xs">
                        ${state.friendSearchResults
                          .map(
                            (r) => `
                          <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap;gap:8px;">
                            <div>
                              <div class="row" style="gap:6px;">
                                <strong>${esc(r.display_name)}</strong>
                                <span class="card-meta">@${esc(r.username)}</span>
                                <span class="badge badge-accent">${esc(r.phase_goal)}</span>
                              </div>
                              <div class="card-meta">${esc(r.primary_focus)}</div>
                            </div>
                            <div class="row" style="gap:6px;">
                              <button type="button" class="btn btn-sm fr-open-profile" data-uid="${esc(r.user_id)}">View Profile</button>
                              ${
                                r.friendship_status === "accepted"
                                  ? `<span class="badge badge-positive">Friends</span>`
                                  : r.friendship_status === "pending_outgoing"
                                  ? `<span class="badge">Request Sent</span>`
                                  : r.friendship_status === "pending_incoming"
                                  ? `<button type="button" class="btn btn-primary btn-sm fr-respond" data-id="${esc(r.friendship_id)}" data-action="accept">Accept</button>`
                                  : `<button type="button" class="btn btn-primary btn-sm search-add-btn" data-ident="${esc(r.friend_code)}">${ICONS.plus} Add Friend</button>`
                              }
                            </div>
                          </div>`
                          )
                          .join("")}
                      </div>`
                }
              </div>`
            : ""
        }

        <!-- Pending Requests -->
        ${
          incoming_requests.length > 0 || outgoing_requests.length > 0
            ? `<div class="card stack-sm">
                <h2 class="card-title">Friend Requests</h2>
                ${incoming_requests
                  .map(
                    (req) => `
                  <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap;gap:8px;">
                    <div>
                      <strong>${esc(req.display_name)}</strong> <span class="card-meta">@${esc(req.username)} · ${esc(req.phase_goal)}</span>
                    </div>
                    <div class="row" style="gap:6px;">
                      <button class="btn btn-sm fr-open-profile" data-uid="${esc(req.user_id)}">View Profile</button>
                      <button class="btn btn-primary btn-sm fr-respond" data-id="${esc(req.friendship_id)}" data-action="accept">Accept</button>
                      <button class="btn btn-ghost btn-sm fr-respond" data-id="${esc(req.friendship_id)}" data-action="decline">Decline</button>
                    </div>
                  </div>`
                  )
                  .join("")}
                ${outgoing_requests
                  .map(
                    (req) => `
                  <div class="row-between" style="padding:6px 0;font-size:12.5px;color:var(--text-secondary);">
                    <span>Sent to <strong>@${esc(req.username)}</strong> (${esc(req.friend_code)})</span>
                    <div class="row" style="gap:6px;">
                      <button class="btn btn-ghost btn-sm fr-open-profile" data-uid="${esc(req.user_id)}">View Profile</button>
                      <button class="btn btn-ghost btn-sm fr-remove" data-id="${esc(req.friendship_id)}">Cancel</button>
                    </div>
                  </div>`
                  )
                  .join("")}
              </div>`
            : ""
        }

        <!-- Sub-tabs -->
        <div class="segmented">
          <button class="fr-subtab ${state.friendsSubTab === "feed" ? "active" : ""}" data-st="feed">Activity Feed (${feed.length})</button>
          <button class="fr-subtab ${state.friendsSubTab === "friends" ? "active" : ""}" data-st="friends">Friends (${accepted.length})</button>
          <button class="fr-subtab ${state.friendsSubTab === "board" ? "active" : ""}" data-st="board">Weekly Leaderboard</button>
        </div>

        ${
          state.friendsSubTab === "feed"
            ? `<div class="stack-md">
                ${
                  feed.length === 0
                    ? `<div class="card card-meta">No activity in your feed yet. Add friends or log a workout!</div>`
                    : feed
                        .map(
                          (item) => `
                      <div class="card stack-sm">
                        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
                          <div class="row" style="gap:8px;flex-wrap:wrap;">
                            <strong style="font-size:14px;">${esc(item.display_name)}</strong>
                            <span class="card-meta">@${esc(item.username)}</span>
                            <span class="badge ${item.item_type === "run" ? "badge-accent" : ""}">${item.item_type === "run" ? "Run" : "Strength"}</span>
                            ${item.is_self ? '<span class="badge">You</span>' : ""}
                          </div>
                          <span class="card-meta num">${fmtFull(item.date)}</span>
                        </div>

                        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
                          <div>
                            <div style="font-weight:600;font-size:15px;">${esc(item.title)}</div>
                            ${
                              item.item_type === "session"
                                ? `<div class="num" style="font-size:12.5px;color:var(--text-secondary);margin-top:2px;">
                                    ${item.working_sets} working sets · ${item.total_volume_kg.toLocaleString()} kg · ${item.duration_minutes} min
                                  </div>
                                  <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">
                                    ${item.exercise_names.map((n) => esc(n)).join(" · ")}${item.exercise_count > 4 ? ` +${item.exercise_count - 4} more` : ""}
                                  </div>`
                                : `<div class="num" style="font-size:12.5px;color:var(--text-secondary);margin-top:2px;">
                                    ${item.distance_km} km · ${esc(item.duration_formatted)} · <strong>${esc(item.pace_formatted)}</strong>
                                  </div>`
                            }
                            ${item.notes ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">"${esc(item.notes)}"</div>` : ""}
                          </div>

                          <div class="row" style="gap:6px;">
                            ${
                              !item.is_self
                                ? `<button class="btn btn-sm fr-open-profile" data-uid="${esc(item.user_id)}">View Friend</button>`
                                : ""
                            }
                            <button class="btn btn-sm fr-kudo ${item.user_kudoed ? "btn-primary" : ""}" data-type="${esc(item.item_type)}" data-id="${esc(item.id)}">
                              ${ICONS.heart} <span class="num">${item.kudos_count || 0}</span>
                            </button>
                          </div>
                        </div>
                      </div>`
                        )
                        .join("")
                }
              </div>`
            : state.friendsSubTab === "friends"
            ? `<div class="grid-2">
                ${
                  accepted.length === 0
                    ? `<div class="card card-meta">No friends added yet. Try adding @maya_runs or @kabir_lifts!</div>`
                    : accepted
                        .map(
                          (f) => `
                      <div class="card stack-sm">
                        <div class="row-between">
                          <div>
                            <div class="row" style="gap:6px;">
                              <strong style="font-size:15px;">${esc(f.display_name)}</strong>
                              <span class="badge badge-accent">${esc(f.phase_goal)}</span>
                            </div>
                            <div class="card-meta">@${esc(f.username)} · ${esc(f.friend_code)} · ${esc(f.primary_focus)}</div>
                          </div>
                          <button class="btn btn-ghost btn-icon fr-remove" data-id="${esc(f.friendship_id)}" title="Remove friend">${ICONS.trash}</button>
                        </div>

                        <div class="grid-3">
                          <div style="background:var(--surface-subtle);padding:8px 10px;border-radius:var(--radius-sm);">
                            <div class="stat-label">Streak</div>
                            <div class="num" style="font-weight:600;">${f.weekly_streak} wk</div>
                          </div>
                          <div style="background:var(--surface-subtle);padding:8px 10px;border-radius:var(--radius-sm);">
                            <div class="stat-label">Workouts/wk</div>
                            <div class="num" style="font-weight:600;">${f.sessions_this_week !== null ? f.sessions_this_week : "Private"}</div>
                          </div>
                          <div style="background:var(--surface-subtle);padding:8px 10px;border-radius:var(--radius-sm);">
                            <div class="stat-label">Runs/wk</div>
                            <div class="num" style="font-weight:600;">${f.weekly_run_km !== null ? `${f.weekly_run_km} km` : "Private"}</div>
                          </div>
                        </div>

                        <button class="btn btn-sm fr-open-profile" data-uid="${esc(f.user_id)}" style="width:100%;">View Stats &amp; Recent Sessions</button>
                      </div>`
                        )
                        .join("")
                }
              </div>`
            : `<div class="card stack-md">
                <div class="row-between" style="flex-wrap:wrap;gap:10px;">
                  <div>
                    <h2 class="card-title">This Week&apos;s Leaderboard</h2>
                    <span class="card-meta">
                      ${
                        lbMode === "workouts"
                          ? "Gym & strength ranks by weekly workouts and working sets"
                          : lbMode === "runners"
                          ? "Runner ranks by weekly distance and run count"
                          : "Combined hybrid score (10/workout + 1/set + 4/km)"
                      }
                    </span>
                  </div>
                  <div class="segmented">
                    <button type="button" class="lb-mode-btn ${lbMode === "workouts" ? "active" : ""}" data-lb="workouts">Workouts (Gym)</button>
                    <button type="button" class="lb-mode-btn ${lbMode === "runners" ? "active" : ""}" data-lb="runners">Runners</button>
                    <button type="button" class="lb-mode-btn ${lbMode === "combined" ? "active" : ""}" data-lb="combined">Combined</button>
                  </div>
                </div>
                <div class="table-wrap">
                  <table class="clean-table">
                    <thead>
                      ${
                        lbMode === "workouts"
                          ? `<tr><th style="width:44px;">Rank</th><th>Athlete</th><th>Workouts (Wk)</th><th>Working Sets</th><th>Streak</th><th></th></tr>`
                          : lbMode === "runners"
                          ? `<tr><th style="width:44px;">Rank</th><th>Athlete</th><th>Distance (Wk)</th><th>Runs (Wk)</th><th>Streak</th><th></th></tr>`
                          : `<tr><th style="width:44px;">Rank</th><th>Athlete</th><th>Workouts (Wk)</th><th>Run (Wk)</th><th>Hybrid Score</th><th>Streak</th><th></th></tr>`
                      }
                    </thead>
                    <tbody>
                      ${leaderboard
                        .map(
                          (row, idx) => `
                        <tr>
                          <td class="num" style="font-weight:600;color:${idx === 0 ? "var(--accent)" : "var(--text-muted)"};">#${idx + 1}</td>
                          <td><strong>${esc(row.display_name)}</strong> <span class="card-meta">@${esc(row.username)}</span></td>
                          ${
                            lbMode === "workouts"
                              ? `<td class="num" style="font-weight:500;">${row.workouts !== null ? row.workouts : "Private"}</td>
                                 <td class="num">${row.working_sets !== null ? row.working_sets : "Private"}</td>`
                              : lbMode === "runners"
                              ? `<td class="num" style="font-weight:500;">${row.run_km !== null ? `${row.run_km} km` : "Private"}</td>
                                 <td class="num">${row.runs_count !== null ? row.runs_count : "Private"}</td>`
                              : `<td class="num">${row.workouts !== null ? `${row.workouts} (${row.working_sets} sets)` : "Private"}</td>
                                 <td class="num">${row.run_km !== null ? `${row.run_km} km` : "Private"}</td>
                                 <td class="num" style="font-weight:600;">${row.hybrid_score !== null ? `${row.hybrid_score} pts` : "Private"}</td>`
                          }
                          <td class="num">${row.streak} wk</td>
                          <td style="text-align:right;">
                            ${
                              !row.is_self
                                ? `<button class="btn btn-ghost btn-sm fr-open-profile" data-uid="${esc(row.user_id)}">Inspect</button>`
                                : ""
                            }
                          </td>
                        </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>
              </div>`
        }
      </div>
    `;

    document.getElementById("fr-privacy-btn")?.addEventListener("click", openProfileSetupModal);
    document.getElementById("fr-account-btn")?.addEventListener("click", () =>
      openAuthModal(my_account.is_local_default ? "register" : "account")
    );
    document.getElementById("copy-friend-code")?.addEventListener("click", async (e) => {
      const code = e.currentTarget.dataset.code;
      try {
        await navigator.clipboard.writeText(code);
        toast(`Copied ${code}`);
      } catch {
        toast(`Friend Code: ${code}`);
      }
    });

    const runSearch = async () => {
      const q = document.getElementById("friend-search-input")?.value.trim();
      if (!q) return;
      state.friendSearchQuery = q;
      const res = await api(`/api/friends/search?q=${encodeURIComponent(q)}`);
      state.friendSearchResults = res.results || [];
      render();
    };

    document.getElementById("search-friend-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await runSearch();
    });

    document.getElementById("direct-add-btn")?.addEventListener("click", async () => {
      const ident = document.getElementById("friend-search-input")?.value.trim();
      if (!ident) return;
      try {
        const res = await api("/api/friends/request", {
          method: "POST",
          body: JSON.stringify({ identifier: ident }),
        });
        toast(res.status === "accepted" ? `Connected with @${res.username}` : `Request sent to @${res.username}`);
        await loadFriendsData();
        if (state.friendSearchQuery) {
          const sr = await api(`/api/friends/search?q=${encodeURIComponent(state.friendSearchQuery)}`);
          state.friendSearchResults = sr.results || [];
        }
        render();
      } catch (err) {
        toast(err.message);
      }
    });

    document.getElementById("clear-friend-search")?.addEventListener("click", () => {
      state.friendSearchQuery = "";
      state.friendSearchResults = null;
      render();
    });

    root.querySelectorAll(".search-add-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          const res = await api("/api/friends/request", {
            method: "POST",
            body: JSON.stringify({ identifier: btn.dataset.ident }),
          });
          toast(res.status === "accepted" ? `Connected with @${res.username}` : `Request sent to @${res.username}`);
          await loadFriendsData();
          if (state.friendSearchQuery) {
            const sr = await api(`/api/friends/search?q=${encodeURIComponent(state.friendSearchQuery)}`);
            state.friendSearchResults = sr.results || [];
          }
          render();
        } catch (err) {
          toast(err.message);
        }
      });
    });

    root.querySelectorAll(".fr-respond").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api(`/api/friends/${encodeURIComponent(btn.dataset.id)}/respond`, {
          method: "POST",
          body: JSON.stringify({ action: btn.dataset.action }),
        });
        toast(btn.dataset.action === "accept" ? "Friend request accepted" : "Request declined");
        await loadFriendsData();
        render();
      });
    });

    root.querySelectorAll(".fr-remove").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api(`/api/friends/${encodeURIComponent(btn.dataset.id)}`, { method: "DELETE" });
        toast("Removed");
        await loadFriendsData();
        render();
      });
    });

    root.querySelectorAll(".fr-subtab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.friendsSubTab = btn.dataset.st;
        render();
      });
    });

    root.querySelectorAll(".lb-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.leaderboardMode = btn.dataset.lb;
        render();
      });
    });

    root.querySelectorAll(".fr-open-profile").forEach((btn) => {
      btn.addEventListener("click", () => openFriendProfileModal(btn.dataset.uid));
    });

    root.querySelectorAll(".fr-kudo").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api("/api/feed/kudos", {
          method: "POST",
          body: JSON.stringify({ target_type: btn.dataset.type, target_id: btn.dataset.id }),
        });
        await loadFriendsData();
        render();
      });
    });
  }

  // ------------------------------------------------------------------
  // VIEW: PROGRESS & COMPARE
  // ------------------------------------------------------------------
  function deltaBadge(delta, unit) {
    if (delta === 0 || delta === null || delta === undefined) {
      return `<span class="badge num">0 ${esc(unit)}</span>`;
    }
    const pos = delta > 0;
    return `<span class="badge num ${pos ? "badge-positive" : "badge-negative"}">${pos ? `+${delta}` : delta} ${esc(unit)}</span>`;
  }

  function renderProgress(root) {
    const pd = state.progressData;
    if (!pd) return;

    const { exercise, summary, plateau, chart_series, full_history, comparison } = pd;
    const metricUnit = state.progressMetric === "relative_strength" ? "×BW" : "kg";
    const chronoSessions = [...full_history].reverse();

    root.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Exercise Progress &amp; Compare</h1>
            <p class="page-subtitle">Isolate any lift to inspect trends, plateau alerts, relative strength, and session diffs.</p>
          </div>
          <select id="prog-ex-select" class="select" style="min-width:250px;">
            ${state.exercises
              .map(
                (ex) => `<option value="${esc(ex.id)}" ${ex.id === state.selectedExerciseId ? "selected" : ""}>${esc(ex.name)} (${ex.log_count} logs)</option>`
              )
              .join("")}
          </select>
        </div>

        <div class="callout ${plateau.detected ? "callout-warning" : "callout-positive"}">
          <span>${esc(plateau.message)}</span>
          ${exercise.cues ? `<span class="card-meta" style="color:inherit;opacity:0.85;">Cue: ${esc(exercise.cues)}</span>` : ""}
        </div>

        <div class="grid-4">
          <div class="stat-card">
            <div class="stat-label">Best Weight</div>
            <div class="stat-value num">${summary.best_weight} kg</div>
            <div class="stat-sub">${esc(exercise.equipment)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Best Est. 1RM</div>
            <div class="stat-value num">${summary.best_e1rm} kg</div>
            <div class="stat-sub">Epley formula</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Relative Strength</div>
            <div class="stat-value num">${summary.best_relative_strength !== null ? `${summary.best_relative_strength}×` : "—"}</div>
            <div class="stat-sub">e1RM ÷ bodyweight</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Overall Gain</div>
            <div class="stat-value num">${summary.overall_weight_gain !== null ? `${summary.overall_weight_gain > 0 ? "+" : ""}${summary.overall_weight_gain} kg` : "—"}</div>
            <div class="stat-sub">${summary.sessions_logged} logged sessions</div>
          </div>
        </div>

        <!-- Over-Time Graph -->
        <div class="card stack-md">
          <div class="row-between" style="flex-wrap:wrap;gap:10px;">
            <h2 class="card-title">Over-Time Graph</h2>
            <div class="row" style="flex-wrap:wrap;gap:8px;">
              <div class="segmented">
                <button class="prog-metric ${state.progressMetric === "max_weight" ? "active" : ""}" data-m="max_weight">Max Weight</button>
                <button class="prog-metric ${state.progressMetric === "e1rm" ? "active" : ""}" data-m="e1rm">Est. 1RM</button>
                <button class="prog-metric ${state.progressMetric === "total_volume" ? "active" : ""}" data-m="total_volume">Volume</button>
                <button class="prog-metric ${state.progressMetric === "relative_strength" ? "active" : ""}" data-m="relative_strength">Rel. Strength</button>
              </div>
              <div class="segmented">
                ${["1M", "3M", "6M", "ALL"]
                  .map((r) => `<button class="prog-range ${state.progressRange === r ? "active" : ""}" data-r="${r}">${r}</button>`)
                  .join("")}
              </div>
            </div>
          </div>

          <div id="prog-chart"></div>
        </div>

        <!-- Side-by-Side Comparison -->
        <div class="card stack-md">
          <div class="row-between" style="flex-wrap:wrap;gap:10px;">
            <h2 class="card-title">Side-by-Side Session Comparison</h2>
            ${
              chronoSessions.length >= 2
                ? `<div class="row" style="flex-wrap:wrap;gap:8px;">
                    <select id="cmp-left" class="select">
                      ${chronoSessions
                        .map(
                          (h) => `<option value="${esc(h.session_id)}" ${h.session_id === state.leftSessionId ? "selected" : ""}>${fmtShort(h.date)} · ${h.max_weight} kg max</option>`
                        )
                        .join("")}
                    </select>
                    <span style="color:var(--text-muted);">→</span>
                    <select id="cmp-right" class="select">
                      ${chronoSessions
                        .map(
                          (h) => `<option value="${esc(h.session_id)}" ${h.session_id === state.rightSessionId ? "selected" : ""}>${fmtShort(h.date)} · ${h.max_weight} kg max</option>`
                        )
                        .join("")}
                    </select>
                  </div>`
                : ""
            }
          </div>

          ${
            !comparison
              ? `<p class="card-meta" style="margin:0;">Log this exercise at least once to compare sets.</p>`
              : `
              <div class="grid-3">
                <div style="background:var(--surface-subtle);padding:10px 12px;border-radius:var(--radius-sm);">
                  <div class="stat-label">Max Weight</div>
                  <div class="row-between">
                    <span class="num" style="font-weight:600;">${comparison.left_session.max_weight} → ${comparison.right_session.max_weight} kg</span>
                    ${deltaBadge(comparison.max_weight_diff, "kg")}
                  </div>
                </div>
                <div style="background:var(--surface-subtle);padding:10px 12px;border-radius:var(--radius-sm);">
                  <div class="stat-label">Est. 1RM</div>
                  <div class="row-between">
                    <span class="num" style="font-weight:600;">${comparison.left_session.e1rm} → ${comparison.right_session.e1rm} kg</span>
                    ${deltaBadge(comparison.e1rm_diff, "kg")}
                  </div>
                </div>
                <div style="background:var(--surface-subtle);padding:10px 12px;border-radius:var(--radius-sm);">
                  <div class="stat-label">Total Volume</div>
                  <div class="row-between">
                    <span class="num" style="font-weight:600;">${comparison.left_session.total_volume} → ${comparison.right_session.total_volume} kg</span>
                    ${deltaBadge(comparison.volume_diff, "kg")}
                  </div>
                </div>
              </div>

              <div class="table-wrap">
                <table class="clean-table">
                  <thead>
                    <tr>
                      <th style="width:55px;">Set</th>
                      <th>${fmtShort(comparison.left_session.date)}</th>
                      <th>${fmtShort(comparison.right_session.date)}</th>
                      <th>Weight Diff</th>
                      <th>Reps Diff</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${comparison.set_diffs
                      .map(
                        (sd) => `
                      <tr>
                        <td class="num" style="color:var(--text-muted);">#${sd.set_number}</td>
                        <td class="num">${sd.left ? `${sd.left.weight} kg × ${sd.left.reps}${sd.left.rpe ? ` @${sd.left.rpe}` : ""}` : "—"}</td>
                        <td class="num" style="font-weight:500;">${sd.right ? `${sd.right.weight} kg × ${sd.right.reps}${sd.right.rpe ? ` @${sd.right.rpe}` : ""}` : "—"}</td>
                        <td>${sd.weight_diff !== null ? deltaBadge(sd.weight_diff, "kg") : "—"}</td>
                        <td>${sd.reps_diff !== null ? deltaBadge(sd.reps_diff, "reps") : "—"}</td>
                      </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>

        <!-- Isolated History Table -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${esc(exercise.name)} — Isolated History</h2>
            <span class="card-meta">${full_history.length} sessions</span>
          </div>
          ${
            full_history.length === 0
              ? `<p class="card-meta" style="margin:0;">No sessions recorded for this lift yet.</p>`
              : `<div class="table-wrap">
                  <table class="clean-table">
                    <thead>
                      <tr><th>Date</th><th>Routine</th><th>Working Sets</th><th>Max Weight</th><th>Est. 1RM</th><th>Volume</th></tr>
                    </thead>
                    <tbody>
                      ${full_history
                        .map(
                          (h) => `
                        <tr>
                          <td class="num">${fmtFull(h.date)} ${h.is_pr ? '<span class="badge badge-positive">PR</span>' : ""}</td>
                          <td style="color:var(--text-secondary);">${esc(h.routine_name)}</td>
                          <td class="num" style="font-size:12.5px;">${h.sets.filter((s) => !s.is_warmup).map((s) => `${s.weight}×${s.reps}`).join(", ")}</td>
                          <td class="num" style="font-weight:500;">${h.max_weight} kg</td>
                          <td class="num">${h.e1rm} kg</td>
                          <td class="num">${h.total_volume.toLocaleString()} kg</td>
                        </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>`
          }
        </div>
      </div>
    `;

    const chartPoints = chart_series
      .filter((pt) => pt[state.progressMetric] !== null && pt[state.progressMetric] !== undefined)
      .map((pt) => ({
        label: fmtShort(pt.date),
        subLabel: pt.routine_name,
        value: pt[state.progressMetric],
        isPR: pt.is_pr,
      }));

    mountLineChart(document.getElementById("prog-chart"), {
      points: chartPoints,
      unit: metricUnit,
      height: 240,
      emptyText: "No data points available for this metric/timeframe.",
    });

    document.getElementById("prog-ex-select")?.addEventListener("change", async (e) => {
      state.selectedExerciseId = e.target.value;
      state.leftSessionId = null;
      state.rightSessionId = null;
      await loadProgressData();
      render();
    });

    root.querySelectorAll(".prog-metric").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.progressMetric = btn.dataset.m;
        render();
      });
    });

    root.querySelectorAll(".prog-range").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.progressRange = btn.dataset.r;
        await loadProgressData();
        render();
      });
    });

    document.getElementById("cmp-left")?.addEventListener("change", async (e) => {
      state.leftSessionId = e.target.value;
      await loadProgressData();
      render();
    });
    document.getElementById("cmp-right")?.addEventListener("change", async (e) => {
      state.rightSessionId = e.target.value;
      await loadProgressData();
      render();
    });
  }

  // ------------------------------------------------------------------
  // VIEW: ROUTINES & LIBRARY
  // ------------------------------------------------------------------
  function renderLibrary(root) {
    const filteredEx = state.exercises.filter((ex) => {
      if (state.exerciseFilterMuscle !== "ALL" && ex.muscle_group !== state.exerciseFilterMuscle) {
        return false;
      }
      if (state.exerciseFilterEquip !== "ALL" && ex.equipment !== state.exerciseFilterEquip) {
        return false;
      }
      if (state.exerciseSearch.trim() && !ex.name.toLowerCase().includes(state.exerciseSearch.toLowerCase())) {
        return false;
      }
      return true;
    });

    root.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Routines &amp; Library</h1>
            <p class="page-subtitle">Manage reusable splits, custom exercises, form cues, and SQLite backups.</p>
          </div>
          <div class="segmented">
            <button class="lib-tab ${state.librarySubTab === "routines" ? "active" : ""}" data-st="routines">Routines (${state.routines.length})</button>
            <button class="lib-tab ${state.librarySubTab === "exercises" ? "active" : ""}" data-st="exercises">Exercises (${state.exercises.length})</button>
            <button class="lib-tab ${state.librarySubTab === "backup" ? "active" : ""}" data-st="backup">Export &amp; Data</button>
          </div>
        </div>

        ${
          state.librarySubTab === "routines"
            ? renderRoutinesSection()
            : state.librarySubTab === "exercises"
            ? renderExercisesSection(filteredEx)
            : renderBackupSection()
        }
      </div>
    `;

    root.querySelectorAll(".lib-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.librarySubTab = btn.dataset.st;
        render();
      });
    });

    if (state.librarySubTab === "routines") bindRoutineEvents(root);
    else if (state.librarySubTab === "exercises") bindExerciseEvents(root);
    else bindBackupEvents(root);
  }

  function renderRoutinesSection() {
    if (state.editingRoutine) {
      const er = state.editingRoutine;
      const exMap = new Map(state.exercises.map((e) => [e.id, e]));
      return `
        <form id="rt-form" class="card stack-md">
          <div class="row-between">
            <h2 class="card-title">${er.id ? "Edit Routine" : "Create Routine"}</h2>
            <button type="button" class="btn btn-ghost btn-sm" id="rt-cancel">Cancel</button>
          </div>
          <div class="grid-3">
            <input type="text" id="rt-name" class="input" value="${esc(er.name)}" placeholder="Routine name (e.g., Home Core Circuit)" required />
            <select id="rt-category" class="select">
              <option value="Gym" ${(er.category || "Gym") === "Gym" ? "selected" : ""}>Gym</option>
              <option value="Home" ${er.category === "Home" ? "selected" : ""}>Home / Bodyweight</option>
            </select>
            <input type="text" id="rt-notes" class="input" value="${esc(er.notes || "")}" placeholder="Optional focus notes" />
          </div>
          <div class="row" style="flex-wrap:wrap;">
            <select id="rt-ex-pick" class="select" style="flex:1 1 240px;">
              <option value="">Add exercise to routine…</option>
              ${state.exercises.map((e) => `<option value="${esc(e.id)}">${esc(e.name)} (${esc(e.muscle_group)})</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm" id="rt-add-ex">${ICONS.plus} Add</button>
          </div>
          ${
            er.exercises.length > 0
              ? `<div class="table-wrap">
                  <table class="clean-table">
                    <thead><tr><th>Exercise</th><th style="width:100px;">Sets</th><th style="width:110px;">Rest (sec)</th><th style="width:40px;"></th></tr></thead>
                    <tbody>
                      ${er.exercises
                        .map(
                          (item, idx) => `
                        <tr>
                          <td style="font-weight:500;">${esc(exMap.get(item.exercise_id)?.name || "Exercise")}</td>
                          <td><input type="number" min="1" max="12" class="input input-compact rt-sets" data-idx="${idx}" value="${item.default_sets}" /></td>
                          <td><input type="number" min="15" max="600" step="15" class="input input-compact rt-rest" data-idx="${idx}" value="${item.rest_seconds}" /></td>
                          <td><button type="button" class="btn btn-ghost btn-icon rt-rem" data-idx="${idx}">${ICONS.trash}</button></td>
                        </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>`
              : ""
          }
          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary btn-sm">Save Routine</button>
          </div>
        </form>
      `;
    }

    const filteredRoutines = state.routines.filter(
      (r) => state.routineFilterCategory === "ALL" || (r.category || "Gym") === state.routineFilterCategory
    );

    return `
      <div class="stack-md">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <div class="segmented">
            <button class="rt-cat-filter ${state.routineFilterCategory === "ALL" ? "active" : ""}" data-cat="ALL">All (${state.routines.length})</button>
            <button class="rt-cat-filter ${state.routineFilterCategory === "Gym" ? "active" : ""}" data-cat="Gym">Gym</button>
            <button class="rt-cat-filter ${state.routineFilterCategory === "Home" ? "active" : ""}" data-cat="Home">Home / Bodyweight</button>
          </div>
          <button class="btn btn-primary btn-sm" id="rt-new-btn">${ICONS.plus} New Routine</button>
        </div>
        <div class="grid-2">
          ${filteredRoutines
            .map(
              (r) => `
            <div class="card stack-sm">
              <div class="row-between">
                <div>
                  <div class="row" style="gap:6px;">
                    <span style="font-weight:600;font-size:15px;">${esc(r.name)}</span>
                    <span class="badge ${(r.category || "Gym") === "Home" ? "badge-accent" : ""}">${esc(r.category || "Gym")}</span>
                  </div>
                  ${r.notes ? `<div class="card-meta">${esc(r.notes)}</div>` : ""}
                </div>
                <div class="row" style="gap:4px;">
                  <button class="btn btn-ghost btn-sm rt-edit" data-id="${esc(r.id)}">Edit</button>
                  <button class="btn btn-ghost btn-icon rt-del" data-id="${esc(r.id)}">${ICONS.trash}</button>
                </div>
              </div>
              <div style="border-top:1px solid var(--border);padding-top:10px;" class="stack-xs">
                ${r.exercises
                  .map(
                    (item) => `
                  <div class="row-between" style="font-size:12.5px;">
                    <span>${esc(item.exercise_name)}</span>
                    <span class="num card-meta">${item.default_sets} sets · ${item.rest_seconds}s rest</span>
                  </div>`
                  )
                  .join("")}
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function bindRoutineEvents(root) {
    root.querySelectorAll(".rt-cat-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.routineFilterCategory = btn.dataset.cat;
        render();
      });
    });
    document.getElementById("rt-new-btn")?.addEventListener("click", () => {
      state.editingRoutine = { id: null, name: "", category: "Gym", notes: "", exercises: [] };
      render();
    });
    root.querySelectorAll(".rt-edit").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = state.routines.find((x) => x.id === btn.dataset.id);
        if (!r) return;
        state.editingRoutine = {
          id: r.id,
          name: r.name,
          category: r.category || "Gym",
          notes: r.notes || "",
          exercises: r.exercises.map((e) => ({
            exercise_id: e.exercise_id,
            default_sets: e.default_sets,
            rest_seconds: e.rest_seconds,
          })),
        };
        render();
      });
    });
    root.querySelectorAll(".rt-del").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api(`/api/routines/${encodeURIComponent(btn.dataset.id)}`, { method: "DELETE" });
        toast("Routine deleted");
        await loadBaseData();
        render();
      });
    });

    document.getElementById("rt-cancel")?.addEventListener("click", () => {
      state.editingRoutine = null;
      render();
    });
    document.getElementById("rt-add-ex")?.addEventListener("click", () => {
      const sel = document.getElementById("rt-ex-pick");
      if (!sel?.value) return;
      state.editingRoutine.name = document.getElementById("rt-name")?.value || "";
      state.editingRoutine.category = document.getElementById("rt-category")?.value || "Gym";
      state.editingRoutine.notes = document.getElementById("rt-notes")?.value || "";
      state.editingRoutine.exercises.push({
        exercise_id: sel.value,
        default_sets: 3,
        rest_seconds: 90,
      });
      render();
    });
    root.querySelectorAll(".rt-sets").forEach((inp) => {
      inp.addEventListener("change", () => {
        state.editingRoutine.exercises[Number(inp.dataset.idx)].default_sets = Math.max(1, parseInt(inp.value, 10) || 1);
      });
    });
    root.querySelectorAll(".rt-rest").forEach((inp) => {
      inp.addEventListener("change", () => {
        state.editingRoutine.exercises[Number(inp.dataset.idx)].rest_seconds = Math.max(15, parseInt(inp.value, 10) || 90);
      });
    });
    root.querySelectorAll(".rt-rem").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.editingRoutine.exercises.splice(Number(btn.dataset.idx), 1);
        render();
      });
    });
    document.getElementById("rt-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("rt-name").value.trim();
      const category = document.getElementById("rt-category").value;
      const notes = document.getElementById("rt-notes").value.trim();
      if (!name || state.editingRoutine.exercises.length === 0) {
        toast("Add a routine name and at least one exercise");
        return;
      }
      const method = state.editingRoutine.id ? "PUT" : "POST";
      const url = state.editingRoutine.id
        ? `/api/routines/${encodeURIComponent(state.editingRoutine.id)}`
        : "/api/routines";
      await api(url, {
        method,
        body: JSON.stringify({
          name,
          category,
          notes: notes || null,
          exercises: state.editingRoutine.exercises,
        }),
      });
      state.editingRoutine = null;
      toast("Routine saved");
      await loadBaseData();
      render();
    });
  }

  function renderExercisesSection(filteredEx) {
    return `
      <div class="stack-md">
        <form id="ex-create-form" class="card stack-sm">
          <div class="card-title">Add Custom Exercise</div>
          <div class="row" style="flex-wrap:wrap;">
            <input type="text" id="new-ex-name" class="input" placeholder="Exercise name (e.g., Bulgarian Split Squat)" style="flex:1 1 200px;" required />
            <select id="new-ex-muscle" class="select">
              ${MUSCLE_GROUPS.map((m) => `<option value="${m}">${m}</option>`).join("")}
            </select>
            <select id="new-ex-equip" class="select">
              ${EQUIPMENT_LIST.map((eq) => `<option value="${eq}">${eq}</option>`).join("")}
            </select>
            <input type="text" id="new-ex-cues" class="input" placeholder="Form / seat cue (optional)" style="flex:1 1 180px;" />
            <button type="submit" class="btn btn-primary btn-sm">${ICONS.plus} Add</button>
          </div>
        </form>

        <div class="card stack-md">
          <div class="row" style="flex-wrap:wrap;">
            <input type="text" id="ex-search" class="input" value="${esc(state.exerciseSearch)}" placeholder="Search exercises…" style="flex:1 1 220px;" />
            <select id="ex-filter-muscle" class="select">
              <option value="ALL">All Muscle Groups</option>
              ${MUSCLE_GROUPS.map((m) => `<option value="${m}" ${state.exerciseFilterMuscle === m ? "selected" : ""}>${m}</option>`).join("")}
            </select>
            <select id="ex-filter-equip" class="select">
              <option value="ALL">All Equipment</option>
              ${EQUIPMENT_LIST.map((eq) => `<option value="${eq}" ${state.exerciseFilterEquip === eq ? "selected" : ""}>${eq === "Bodyweight" ? "Bodyweight / Home" : eq}</option>`).join("")}
            </select>
          </div>

          <div class="table-wrap">
            <table class="clean-table">
              <thead>
                <tr><th>Exercise</th><th>Muscle</th><th>Equipment</th><th>Setup Cue</th><th>Logs</th><th style="width:40px;"></th></tr>
              </thead>
              <tbody>
                ${filteredEx
                  .map(
                    (ex) => `
                  <tr>
                    <td style="font-weight:500;">${esc(ex.name)} ${ex.is_custom ? '<span class="badge">Custom</span>' : ""}</td>
                    <td>${esc(ex.muscle_group)}</td>
                    <td style="color:var(--text-secondary);">${esc(ex.equipment)}</td>
                    <td>
                      <input type="text" class="input ex-cue-edit" data-id="${esc(ex.id)}" value="${esc(ex.cues || "")}" placeholder="Add cue…" style="padding:4px 8px;font-size:12px;width:100%;min-width:150px;" />
                    </td>
                    <td class="num">${ex.log_count}</td>
                    <td>
                      ${
                        ex.is_custom
                          ? `<button class="btn btn-ghost btn-icon ex-del" data-id="${esc(ex.id)}">${ICONS.trash}</button>`
                          : ""
                      }
                    </td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function bindExerciseEvents(root) {
    document.getElementById("ex-create-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/exercises", {
          method: "POST",
          body: JSON.stringify({
            name: document.getElementById("new-ex-name").value,
            muscle_group: document.getElementById("new-ex-muscle").value,
            equipment: document.getElementById("new-ex-equip").value,
            cues: document.getElementById("new-ex-cues").value || null,
          }),
        });
        toast("Exercise added");
        await loadBaseData();
        render();
      } catch (err) {
        toast(err.message);
      }
    });

    document.getElementById("ex-search")?.addEventListener("input", (e) => {
      state.exerciseSearch = e.target.value;
      render();
      const inp = document.getElementById("ex-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    document.getElementById("ex-filter-muscle")?.addEventListener("change", (e) => {
      state.exerciseFilterMuscle = e.target.value;
      render();
    });

    document.getElementById("ex-filter-equip")?.addEventListener("change", (e) => {
      state.exerciseFilterEquip = e.target.value;
      render();
    });

    root.querySelectorAll(".ex-cue-edit").forEach((inp) => {
      inp.addEventListener("change", async () => {
        await api(`/api/exercises/${encodeURIComponent(inp.dataset.id)}`, {
          method: "PATCH",
          body: JSON.stringify({ cues: inp.value }),
        });
        toast("Setup cue saved");
        await loadBaseData();
      });
    });

    root.querySelectorAll(".ex-del").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await api(`/api/exercises/${encodeURIComponent(btn.dataset.id)}`, { method: "DELETE" });
        toast("Custom exercise deleted");
        await loadBaseData();
        render();
      });
    });
  }

  function renderBackupSection() {
    return `
      <div class="card stack-md">
        <div>
          <h2 class="card-title">SQLite Backup &amp; Portability</h2>
          <p class="page-subtitle">Your data lives in a local SQLite database (<code>ironlog.db</code>). Export JSON backups or spreadsheet-ready CSV anytime.</p>
        </div>
        <div class="row" style="flex-wrap:wrap;gap:10px;">
          <a href="/api/backup/export" class="btn" style="text-decoration:none;">Export JSON Backup</a>
          <a href="/api/backup/export-csv" class="btn" style="text-decoration:none;">Export CSV (Spreadsheet)</a>
          <label class="btn" style="cursor:pointer;">
            Import JSON Backup
            <input type="file" id="import-json-input" accept="application/json" style="display:none;" />
          </label>
          <button class="btn" id="reset-sample-btn">Reset Sample History</button>
          <button class="btn" id="clear-logs-btn" style="color:var(--negative);">Clear Logs (Keep Routines)</button>
          <a href="/docs" target="_blank" rel="noopener" class="btn btn-ghost" style="text-decoration:none;">API Docs ↗</a>
        </div>
      </div>
    `;
  }

  function bindBackupEvents() {
    document.getElementById("import-json-input")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          await api("/api/backup/import", {
            method: "POST",
            body: JSON.stringify(parsed),
          });
          toast("Backup restored to database");
          await loadBaseData();
          render();
        } catch (err) {
          toast(err.message || "Invalid JSON backup");
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("reset-sample-btn")?.addEventListener("click", async () => {
      await api("/api/backup/reset-sample", { method: "POST" });
      toast("Sample training history restored");
      await loadBaseData();
      render();
    });

    document.getElementById("clear-logs-btn")?.addEventListener("click", async () => {
      await api("/api/backup/clear-logs", { method: "POST" });
      toast("Workout & bodyweight logs cleared");
      await loadBaseData();
      render();
    });
  }

  // ------------------------------------------------------------------
  // VIEW: BARBELL PLATE CALCULATOR
  // ------------------------------------------------------------------
  function plateColor(kg) {
    if (kg === 25) return "#9f3c34";
    if (kg === 20) return "#365c7d";
    if (kg === 15) return "#a68536";
    if (kg === 10) return "#366e52";
    if (kg === 5) return "#4a4a46";
    if (kg === 2.5) return "#6b6a64";
    return "#8a8981";
  }

  function plateHeight(kg) {
    if (kg >= 20) return 84;
    if (kg === 15) return 72;
    if (kg === 10) return 60;
    if (kg === 5) return 46;
    if (kg === 2.5) return 38;
    return 32;
  }

  function renderPlateVisualHTML(res) {
    if (!res) return "";
    const leftPlates = [...res.plates_per_side].reverse();
    const rightPlates = res.plates_per_side;
    const renderStack = (arr) =>
      arr
        .map(
          (p) => `
        <div class="plate-disc num" style="width:${p >= 10 ? 22 : 16}px;height:${plateHeight(p)}px;background:${plateColor(p)};">
          ${p}
        </div>`
        )
        .join("");

    return `
      <div class="stack-md">
        <div class="grid-3">
          <div style="background:var(--surface-subtle);padding:10px 12px;border-radius:var(--radius-sm);">
            <div class="stat-label">Per Side</div>
            <div class="num" style="font-size:18px;font-weight:600;">${res.per_side_kg} kg</div>
          </div>
          <div style="background:var(--surface-subtle);padding:10px 12px;border-radius:var(--radius-sm);">
            <div class="stat-label">Loaded Total</div>
            <div class="num" style="font-size:18px;font-weight:600;">${res.achievable_weight_kg} kg</div>
          </div>
          <div style="background:var(--surface-subtle);padding:10px 12px;border-radius:var(--radius-sm);">
            <div class="stat-label">Plates / Side</div>
            <div class="num" style="font-size:14px;font-weight:600;margin-top:3px;">${res.plates_per_side.length ? res.plates_per_side.join(" + ") : "Bar only"}</div>
          </div>
        </div>

        <div class="barbell-visual">
          <div class="plate-stack">${renderStack(leftPlates)}</div>
          <div class="barbell-collar"></div>
          <div class="barbell-shaft"></div>
          <div class="barbell-collar"></div>
          <div class="plate-stack">${renderStack(rightPlates)}</div>
        </div>

        ${
          res.remainder_kg !== 0
            ? `<div class="callout callout-warning">Closest standard plate match is ${res.achievable_weight_kg} kg (difference: ${res.remainder_kg} kg).</div>`
            : ""
        }
      </div>
    `;
  }

  function renderPlatesView(root) {
    root.innerHTML = `
      <div class="stack-lg">
        <div class="page-header">
          <div>
            <h1 class="page-title">Barbell Plate Calculator</h1>
            <p class="page-subtitle">Compute exact metric plates per side using standard 25–1.25 kg discs.</p>
          </div>
        </div>

        <div class="card stack-md">
          <div class="row" style="flex-wrap:wrap;gap:12px;">
            <div class="stack-xs">
              <label class="card-meta" for="pc-target">Target Weight (kg)</label>
              <input type="number" step="0.5" min="10" max="400" id="pc-target" class="input num" value="${state.plateTargetKg}" style="width:140px;" />
            </div>
            <div class="stack-xs">
              <label class="card-meta" for="pc-bar">Barbell Weight</label>
              <select id="pc-bar" class="select">
                <option value="20" ${state.plateBarbellKg === 20 ? "selected" : ""}>20 kg (Standard Olympic)</option>
                <option value="15" ${state.plateBarbellKg === 15 ? "selected" : ""}>15 kg (Women's / Tech)</option>
                <option value="10" ${state.plateBarbellKg === 10 ? "selected" : ""}>10 kg (EZ-Curl / Light)</option>
              </select>
            </div>
            <div class="row" style="align-self:flex-end;gap:6px;">
              ${[60, 75, 82.5, 100, 120]
                .map((w) => `<button class="btn btn-sm pc-preset" data-w="${w}">${w} kg</button>`)
                .join("")}
            </div>
          </div>

          ${renderPlateVisualHTML(state.plateResult)}
        </div>
      </div>
    `;

    const recalc = async () => {
      await loadPlateCalc();
      render();
    };

    document.getElementById("pc-target")?.addEventListener("change", (e) => {
      state.plateTargetKg = Math.max(0, parseFloat(e.target.value) || 20);
      recalc();
    });
    document.getElementById("pc-bar")?.addEventListener("change", (e) => {
      state.plateBarbellKg = parseFloat(e.target.value) || 20;
      recalc();
    });
    root.querySelectorAll(".pc-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.plateTargetKg = Number(btn.dataset.w);
        recalc();
      });
    });
  }

  // Boot
  async function init() {
    initTheme();
    document.querySelectorAll(".nav-icon").forEach((el) => {
      el.innerHTML = ICONS[el.dataset.icon] || "";
    });

    document.querySelectorAll(".side-link, .mobile-link").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    document.getElementById("theme-toggle")?.addEventListener("click", toggleTheme);
    document.getElementById("mobile-theme-toggle")?.addEventListener("click", toggleTheme);
    document.getElementById("auth-open-btn")?.addEventListener("click", () => openAuthModal("login"));
    document.getElementById("mobile-auth-btn")?.addEventListener("click", () => openAuthModal("login"));

    await loadBaseData();
    if (new URLSearchParams(window.location.search).get("verified") === "1") {
      toast("Email verified! Welcome to Fit&Flex.");
      window.history.replaceState({}, "", "/");
    }
    render();
  }

  init().catch((err) => {
    const root = document.getElementById("view-root");
    if (root) root.innerHTML = `<div class="card">Failed to load app: ${esc(err.message)}</div>`;
  });
})();
