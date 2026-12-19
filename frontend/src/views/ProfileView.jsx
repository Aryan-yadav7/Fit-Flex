import React, { useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { api, fmtShort, todayISO } from "../api/client";
import { BarChart, LineChart } from "../components/Charts";

export function ProfileView({
  overview,
  onOpenSetup,
  onStartWorkout,
  onRefresh,
  onInspectSession,
  toast,
}) {
  const [subTab, setSubTab] = useState("summary");
  const [bwDate, setBwDate] = useState(todayISO());
  const [bwKg, setBwKg] = useState("");
  const [bwNote, setBwNote] = useState("");

  if (!overview) return <div className="loading-state">Loading profile...</div>;

  const {
    profile,
    stats,
    week_strip,
    heatmap_weeks,
    muscle_volume,
    weekly_volume_trend,
    pr_timeline,
    recent_sessions,
    bodyweight,
  } = overview;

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

  async function handleLogBw(e) {
    e.preventDefault();
    const val = parseFloat(bwKg);
    if (!bwDate || !Number.isFinite(val)) return;
    try {
      await api("/api/bodyweight", {
        method: "POST",
        body: JSON.stringify({ date: bwDate, weight_kg: val, note: bwNote.trim() || null }),
      });
      setBwKg("");
      setBwNote("");
      toast("Bodyweight logged");
      await onRefresh();
    } catch (err) {
      toast(err.message);
    }
  }

  async function handleDeleteBw(id) {
    try {
      await api(`/api/bodyweight/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Entry removed");
      await onRefresh();
    } catch (err) {
      toast(err.message);
    }
  }

  async function handleDeleteSession(id, e) {
    e.stopPropagation();
    try {
      await api(`/api/sessions/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Session removed");
      await onRefresh();
    } catch (err) {
      toast(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">{profile.is_configured ? profile.name : "Profile"}</h1>
          <p className="page-subtitle">
            {profile.is_configured
              ? `${profile.phase_goal} Phase · ${profile.experience_level} · ${profile.activity_status} · ${profile.training_environment}`
              : "Personal athlete profile, goals, consistency, muscle volume, and bodyweight trend."}
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn" onClick={onOpenSetup}>
            <Edit2 size={14} strokeWidth={1.6} />
            {profile.is_configured ? "Edit Profile" : "Set Up Profile"}
          </button>
          <button type="button" className="btn btn-primary" onClick={onStartWorkout}>
            <Plus size={15} strokeWidth={1.6} /> Log Workout
          </button>
        </div>
      </div>

      {!profile.is_configured ? (
        <div className="callout">
          <div>
            <strong>Complete your Athlete Profile</strong>
            <div className="card-meta" style={{ marginTop: 2 }}>
              Set your Bulk/Cut phase, target weight, height, activity status, and weekly workout
              &amp; running targets.
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenSetup}>
            Set Up Now
          </button>
        </div>
      ) : (
        <div className="card stack-md">
          <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
            <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
              <span className={`badge ${phaseBadgeClass}`}>{profile.phase_goal} Phase</span>
              <span className="badge">{profile.primary_focus}</span>
              <span className="badge">{profile.activity_status}</span>
              <span className="badge">{profile.training_environment}</span>
              {profile.age && <span className="badge num">{profile.age} yrs</span>}
              {profile.height_cm && <span className="badge num">{profile.height_cm} cm</span>}
              {profile.bmi && <span className="badge num">BMI {profile.bmi}</span>}
            </div>
            {(profile.recommended_calories_kcal || profile.recommended_protein_g) && (
              <div className="row" style={{ gap: 10, fontSize: 12.5, flexWrap: "wrap" }}>
                {profile.recommended_calories_kcal && (
                  <span className="num">
                    Target: <strong>{profile.recommended_calories_kcal} kcal</strong>
                    {profile.estimated_tdee_kcal && (
                      <span className="card-meta"> (TDEE ~{profile.estimated_tdee_kcal})</span>
                    )}
                  </span>
                )}
                {profile.recommended_protein_g && (
                  <span className="num">
                    Protein: <strong>{profile.recommended_protein_g} g/d</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          {profile.bio_notes && (
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{profile.bio_notes}</div>
          )}

          <div className="grid-3">
            <div
              style={{
                background: "var(--surface-subtle)",
                padding: "12px 14px",
                borderRadius: "var(--radius-sm)",
              }}
              className="stack-xs"
            >
              <div className="row-between">
                <span className="stat-label" style={{ margin: 0 }}>
                  Weight Goal
                </span>
                <span className="num card-meta">
                  {profile.weight_goal_progress_pct !== null
                    ? `${profile.weight_goal_progress_pct}%`
                    : "—"}
                </span>
              </div>
              <div className="num" style={{ fontWeight: 600, fontSize: 14.5 }}>
                {profile.starting_weight_kg ?? "—"} → {profile.current_weight_kg ?? "—"} →{" "}
                {profile.target_weight_kg ?? "—"} kg
              </div>
              {profile.weight_goal_progress_pct !== null && (
                <div className="muscle-bar-track">
                  <div
                    className="muscle-bar-fill optimal"
                    style={{ width: `${profile.weight_goal_progress_pct}%` }}
                  />
                </div>
              )}
              <div className="card-meta num">
                {profile.weight_remaining_kg !== null
                  ? `${
                      profile.weight_remaining_kg > 0
                        ? `+${profile.weight_remaining_kg}`
                        : profile.weight_remaining_kg
                    } kg to target`
                  : "Add target weight to track progress"}
              </div>
            </div>

            <div
              style={{
                background: "var(--surface-subtle)",
                padding: "12px 14px",
                borderRadius: "var(--radius-sm)",
              }}
              className="stack-xs"
            >
              <div className="row-between">
                <span className="stat-label" style={{ margin: 0 }}>
                  Weekly Workouts
                </span>
                <span className="num card-meta">{workoutPct}%</span>
              </div>
              <div className="num" style={{ fontWeight: 600, fontSize: 14.5 }}>
                {stats.sessions_this_week} / {profile.weekly_workout_target} sessions
              </div>
              <div className="muscle-bar-track">
                <div
                  className={`muscle-bar-fill ${workoutPct >= 100 ? "optimal" : ""}`}
                  style={{ width: `${workoutPct}%` }}
                />
              </div>
              <div className="card-meta">
                {Math.max(0, profile.weekly_workout_target - stats.sessions_this_week)} remaining this
                week
              </div>
            </div>

            <div
              style={{
                background: "var(--surface-subtle)",
                padding: "12px 14px",
                borderRadius: "var(--radius-sm)",
              }}
              className="stack-xs"
            >
              <div className="row-between">
                <span className="stat-label" style={{ margin: 0 }}>
                  Weekly Run Goal
                </span>
                <span className="num card-meta">{runPct}%</span>
              </div>
              <div className="num" style={{ fontWeight: 600, fontSize: 14.5 }}>
                {stats.weekly_run_km || 0} / {profile.weekly_run_km_target} km
              </div>
              <div className="muscle-bar-track">
                <div
                  className={`muscle-bar-fill ${runPct >= 100 ? "optimal" : ""}`}
                  style={{ width: `${runPct}%` }}
                />
              </div>
              <div className="card-meta">
                {Math.max(
                  0,
                  Math.round((profile.weekly_run_km_target - (stats.weekly_run_km || 0)) * 10) / 10
                )}{" "}
                km remaining
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">This Week</div>
          <div className="stat-value num">{stats.sessions_this_week}</div>
          <div className="stat-sub">
            {stats.sessions_this_month} this month · {stats.weekly_run_km || 0} km run
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Weekly Streak</div>
          <div className="stat-value num">
            {stats.weekly_streak}{" "}
            <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-secondary)" }}>
              {stats.weekly_streak === 1 ? "week" : "weeks"}
            </span>
          </div>
          <div className="stat-sub">avg {stats.avg_duration_minutes} min / session</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Tonnage</div>
          <div className="stat-value num">
            {stats.total_volume_kg >= 1000
              ? `${(stats.total_volume_kg / 1000).toFixed(1)}t`
              : `${stats.total_volume_kg} kg`}
          </div>
          <div className="stat-sub">{stats.total_sessions} logged sessions</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">PR Milestones</div>
          <div className="stat-value num">{stats.total_prs}</div>
          <div className="stat-sub">Weight &amp; Est. 1RM PRs</div>
        </div>
      </div>

      <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
        <div className="segmented" role="tablist" aria-label="Profile sections">
          {[
            ["summary", "Summary"],
            ["volume", "Volume & Body"],
            ["history", "PRs & History"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={subTab === key ? "active" : ""}
              onClick={() => setSubTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {subTab === "summary" && (
        <div className="grid-2">
          <div className="card stack-md">
            <div className="row-between">
              <h2 className="card-title">16-Week Consistency</h2>
              <span className="card-meta">Sets per day</span>
            </div>
            <div className="heatmap-wrap">
              {heatmap_weeks.map((col, ci) => (
                <div key={ci} className="heatmap-col">
                  {col.map((day) => (
                    <div
                      key={day.date}
                      className={`heatmap-cell ${day.level ? `lvl-${day.level}` : ""} ${
                        day.is_future ? "future" : ""
                      }`}
                      title={`${day.date}${
                        day.count
                          ? ` · ${day.routines.join(", ")} (${day.working_sets} sets${
                              day.run_km ? `, ${day.run_km} km` : ""
                            })`
                          : " · Rest day"
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div
              className="row"
              style={{
                gap: 6,
                fontSize: 11.5,
                color: "var(--text-muted)",
                justifyContent: "flex-end",
              }}
            >
              <span>Rest</span>
              <span className="heatmap-cell" title="0 sets" />
              <span className="heatmap-cell lvl-1" title="1–7 sets" />
              <span className="heatmap-cell lvl-2" title="8–14 sets" />
              <span className="heatmap-cell lvl-3" title="15+ sets" />
              <span>15+ sets</span>
            </div>
          </div>

          <div className="card stack-md">
            <div className="row-between">
              <h2 className="card-title">This Week (Mon–Sun)</h2>
              <span className="card-meta">
                {week_strip.filter((d) => d.trained).length} / 7 days active
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                gap: 6,
              }}
            >
              {week_strip.map((day) => (
                <div
                  key={day.date}
                  style={{
                    padding: "10px 4px",
                    borderRadius: "var(--radius-sm)",
                    border: `1px solid ${day.is_today ? "var(--accent)" : "var(--border)"}`,
                    background: day.trained ? "var(--accent-soft)" : "var(--surface-subtle)",
                    textAlign: "center",
                  }}
                  title={day.routines.length ? day.routines.join(", ") : "No workout"}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: day.trained ? "var(--accent)" : "var(--text-secondary)",
                    }}
                  >
                    {day.label}
                  </div>
                  <div
                    className="num"
                    style={{
                      marginTop: 4,
                      fontSize: 11,
                      color: day.trained ? "var(--accent)" : "var(--text-muted)",
                    }}
                  >
                    {day.trained ? "Done" : "—"}
                  </div>
                </div>
              ))}
            </div>
            <BarChart
              bars={weekly_volume_trend.map((w) => ({
                label: w.label,
                value: w.volume_kg,
                sessions: w.sessions,
              }))}
              height={150}
            />
          </div>
        </div>
      )}

      {subTab === "volume" && (
        <div className="grid-2">
          <div className="card stack-md">
            <div className="row-between">
              <h2 className="card-title">Weekly Muscle Volume</h2>
              <span className="card-meta">Sets vs. target range</span>
            </div>
            <div className="stack-sm">
              {muscle_volume.map((m) => {
                const pct = m.sets > 0 ? Math.max(5, Math.min(100, (m.sets / maxSets) * 100)) : 0;
                const deltaStr =
                  m.delta_sets > 0 ? `+${m.delta_sets}` : m.delta_sets < 0 ? `${m.delta_sets}` : "0";
                const badgeCls =
                  m.status === "optimal"
                    ? "badge-positive"
                    : m.status === "under"
                    ? "badge-warning"
                    : "";
                return (
                  <div key={m.muscle_group} className="muscle-bar-row">
                    <span style={{ color: m.sets > 0 ? "var(--text)" : "var(--text-muted)" }}>
                      {m.muscle_group}
                    </span>
                    <div
                      className="muscle-bar-track"
                      title={`Target: ${m.target_min}–${m.target_max} sets · Last week: ${m.last_week_sets}`}
                    >
                      <div className={`muscle-bar-fill ${m.status}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="row" style={{ justifyContent: "flex-end", gap: 6 }}>
                      <span className="num" style={{ fontWeight: 500 }}>
                        {m.sets}
                      </span>
                      <span
                        className={`badge num ${badgeCls}`}
                        title={`vs last week (${m.last_week_sets} sets)`}
                      >
                        {deltaStr}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card stack-md">
            <div className="row-between">
              <h2 className="card-title">Bodyweight Log</h2>
              {bodyweight.latest_kg && (
                <div className="row" style={{ gap: 6 }}>
                  <span className="num" style={{ fontWeight: 600 }}>
                    {bodyweight.latest_kg} kg
                  </span>
                  {bodyweight.delta_kg !== null && bodyweight.delta_kg !== 0 && (
                    <span
                      className={`badge num ${
                        bodyweight.delta_kg < 0 ? "badge-positive" : "badge-accent"
                      }`}
                    >
                      {bodyweight.delta_kg > 0 ? `+${bodyweight.delta_kg}` : bodyweight.delta_kg} kg
                    </span>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleLogBw} className="row" style={{ flexWrap: "wrap" }}>
              <input
                type="date"
                className="input"
                value={bwDate}
                onChange={(e) => setBwDate(e.target.value)}
                style={{ flex: "1 1 125px" }}
                required
              />
              <input
                type="number"
                step="0.1"
                min={20}
                max={350}
                className="input num"
                placeholder="kg"
                value={bwKg}
                onChange={(e) => setBwKg(e.target.value)}
                style={{ width: 88 }}
                required
              />
              <input
                type="text"
                className="input"
                placeholder="Note (optional)"
                value={bwNote}
                onChange={(e) => setBwNote(e.target.value)}
                style={{ flex: "1 1 110px" }}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Log
              </button>
            </form>

            <LineChart
              points={bodyweight.entries.map((b) => ({
                label: fmtShort(b.date),
                value: b.weight_kg,
                subLabel: b.note || undefined,
              }))}
              secondaryPoints={bodyweight.entries.map((b) => ({
                label: fmtShort(b.date),
                value: b.moving_avg_7d,
              }))}
              secondaryLabel="7d Avg"
              unit="kg"
              height={165}
              emptyText="Log bodyweight entries to plot daily + 7-day trend."
            />

            {bodyweight.entries.length > 0 && (
              <div
                style={{
                  borderTop: "1px solid var(--border)",
                  paddingTop: 10,
                  maxHeight: 132,
                  overflowY: "auto",
                }}
                className="stack-xs"
              >
                {[...bodyweight.entries]
                  .reverse()
                  .slice(0, 5)
                  .map((e) => (
                    <div
                      key={e.id}
                      className="row-between"
                      style={{ fontSize: 12.5, color: "var(--text-secondary)" }}
                    >
                      <span>
                        {fmtShort(e.date)}
                        {e.note ? ` · ${e.note}` : ""}
                      </span>
                      <div className="row" style={{ gap: 8 }}>
                        <span className="num" style={{ color: "var(--text)", fontWeight: 500 }}>
                          {e.weight_kg} kg
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => handleDeleteBw(e.id)}
                          title="Delete"
                        >
                          <Trash2 size={14} strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === "history" && (
        <div className="grid-2">
          <div className="card stack-md">
            <div className="row-between">
              <h2 className="card-title">Recent PR Milestones</h2>
              <span className="card-meta">Chronological</span>
            </div>
            {pr_timeline.length === 0 ? (
              <p className="card-meta" style={{ margin: 0 }}>
                Log at least 2 sessions for an exercise to unlock PR tracking.
              </p>
            ) : (
              <div className="stack-sm">
                {pr_timeline.map((pr, idx) => (
                  <div
                    key={`${pr.exercise_id}-${pr.date}-${idx}`}
                    className="row-between"
                    style={{
                      fontSize: 12.5,
                      paddingBottom: 7,
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 500 }}>{pr.exercise_name}</div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                        {fmtShort(pr.date)} · {pr.pr_type}
                      </div>
                    </div>
                    <span className="badge badge-positive num">
                      {pr.previous_value} → {pr.value} kg
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card stack-md">
            <div className="row-between">
              <h2 className="card-title">Recent Sessions</h2>
              <span className="card-meta">Click row to inspect</span>
            </div>
            {recent_sessions.length === 0 ? (
              <p className="card-meta" style={{ margin: 0 }}>
                No sessions logged yet.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="clean-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Routine</th>
                      <th>Sets</th>
                      <th>Volume</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {recent_sessions.map((s) => (
                      <tr
                        key={s.id}
                        className="clickable-row"
                        onClick={() => onInspectSession(s.id)}
                      >
                        <td className="num">{fmtShort(s.date)}</td>
                        <td style={{ fontWeight: 500 }}>{s.routine_name}</td>
                        <td className="num">{s.working_sets}</td>
                        <td className="num">{Number(s.total_volume_kg).toLocaleString()} kg</td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={(e) => handleDeleteSession(s.id, e)}
                            title="Delete"
                          >
                            <Trash2 size={14} strokeWidth={1.6} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
