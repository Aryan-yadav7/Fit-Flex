import React, { useEffect, useState } from "react";
import { ArrowLeftRight, Check, Disc, Play, Plus, Trash2 } from "lucide-react";
import { api, fmtShort, fmtTimer, todayISO } from "../api/client";
import { Modal } from "../components/Modal";
import { PlateVisual } from "./PlateCalcView";

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // ignore audio restrictions
  }
}

export function WorkoutLogger({
  exercises,
  routines,
  draft,
  setDraft,
  onSavedWorkout,
  onGoToProfile,
  toast,
}) {
  const [catFilter, setCatFilter] = useState("ALL");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [restRunning, setRestRunning] = useState(false);
  const [restMuted, setRestMuted] = useState(false);
  const [swapExIdx, setSwapExIdx] = useState(null);
  const [swapQuery, setSwapQuery] = useState("");
  const [plateIdx, setPlateIdx] = useState(null);
  const [plateBreakdown, setPlateBreakdown] = useState(null);
  const [addExId, setAddExId] = useState("");
  const [summaryRes, setSummaryRes] = useState(null);
  const [saving, setSaving] = useState(false);

  const exMap = new Map(exercises.map((e) => [e.id, e]));

  useEffect(() => {
    if (!draft) {
      setElapsedSec(0);
      return;
    }
    const id = setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - (draft.startedAt || Date.now())) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [draft?.startedAt, Boolean(draft)]);

  useEffect(() => {
    if (!restRunning || restLeft <= 0) return;
    const id = setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          if (!restMuted) playChime();
          toast("Rest finished — next set ready");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restRunning, restLeft, restMuted]);

  function startRest(seconds) {
    setRestLeft(Math.max(15, Number(seconds) || 90));
    setRestRunning(true);
  }

  async function startFromRoutine(rt) {
    const prevResults = await Promise.all(
      rt.exercises.map((re) =>
        api(`/api/exercises/${encodeURIComponent(re.exercise_id)}/previous`).catch(() => ({
          date: null,
          sets: [],
          cues: re.cues,
        }))
      )
    );
    const built = rt.exercises.map((re, i) => {
      const prev = prevResults[i];
      const count = Math.max(re.default_sets || 3, prev.sets?.length || 0);
      const fallbackWeight = re.equipment === "Bodyweight" ? 0 : 20;
      const fallbackReps = re.equipment === "Bodyweight" ? 12 : 8;
      const sets = Array.from({ length: count }).map((_, idx) => {
        const ps = prev.sets?.[idx] || prev.sets?.[prev.sets.length - 1];
        return {
          weight: ps ? ps.weight : fallbackWeight,
          reps: ps ? ps.reps : fallbackReps,
          rpe: ps ? ps.rpe : null,
          is_warmup: false,
          completed: false,
        };
      });
      return {
        exercise_id: re.exercise_id,
        rest_seconds: re.rest_seconds || 90,
        prev_date: prev.date,
        prev_sets: prev.sets || [],
        cues: prev.cues || re.cues,
        sets,
      };
    });
    setDraft({
      routine_id: rt.id,
      routine_name: rt.name,
      date: todayISO(),
      notes: "",
      startedAt: Date.now(),
      exercises: built,
    });
  }

  function startBlank() {
    setDraft({
      routine_id: null,
      routine_name: "Custom Session",
      date: todayISO(),
      notes: "",
      startedAt: Date.now(),
      exercises: [],
    });
  }

  async function addExercise(exerciseId) {
    if (!draft || !exerciseId) return;
    const prev = await api(`/api/exercises/${encodeURIComponent(exerciseId)}/previous`).catch(
      () => ({ date: null, sets: [], cues: null })
    );
    const meta = exMap.get(exerciseId);
    const fallbackWeight = meta?.equipment === "Bodyweight" ? 0 : 20;
    const fallbackReps = meta?.equipment === "Bodyweight" ? 12 : 8;
    const count = prev.sets?.length > 0 ? prev.sets.length : 3;
    const sets = Array.from({ length: count }).map((_, idx) => ({
      weight: prev.sets?.[idx]?.weight ?? fallbackWeight,
      reps: prev.sets?.[idx]?.reps ?? fallbackReps,
      rpe: prev.sets?.[idx]?.rpe ?? null,
      is_warmup: false,
      completed: false,
    }));
    setDraft({
      ...draft,
      exercises: [
        ...draft.exercises,
        {
          exercise_id: exerciseId,
          rest_seconds: 90,
          prev_date: prev.date,
          prev_sets: prev.sets || [],
          cues: prev.cues || meta?.cues || null,
          sets,
        },
      ],
    });
    setAddExId("");
  }

  async function swapExercise(exIdx, newExId) {
    if (!draft) return;
    const current = draft.exercises[exIdx];
    const oldEx = exMap.get(current.exercise_id);
    const newEx = exMap.get(newExId);
    if (!newEx) return;
    const prev = await api(`/api/exercises/${encodeURIComponent(newExId)}/previous`).catch(() => ({
      date: null,
      sets: [],
      cues: newEx.cues,
    }));
    const fallbackWeight = newEx.equipment === "Bodyweight" ? 0 : 20;
    const fallbackReps = newEx.equipment === "Bodyweight" ? 12 : 8;
    const targetCount = Math.max(1, current.sets.length || 3);
    const sets = Array.from({ length: targetCount }).map((_, idx) => {
      const ps = prev.sets?.[idx] || prev.sets?.[prev.sets.length - 1];
      return {
        weight: ps ? ps.weight : fallbackWeight,
        reps: ps ? ps.reps : fallbackReps,
        rpe: ps ? ps.rpe : null,
        is_warmup: false,
        completed: false,
      };
    });
    const originalName = current.original_name || oldEx?.name || null;
    const updated = [...draft.exercises];
    updated[exIdx] = {
      exercise_id: newExId,
      rest_seconds: current.rest_seconds || 90,
      prev_date: prev.date,
      prev_sets: prev.sets || [],
      cues: prev.cues || newEx.cues,
      original_name: newEx.name === originalName ? null : originalName,
      sets,
    };
    setDraft({ ...draft, exercises: updated });
    setSwapExIdx(null);
    setSwapQuery("");
    toast(`Swapped to ${newEx.name}`);
  }

  function updateSet(exIdx, setIdx, patch) {
    const updated = draft.exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      const sets = ex.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s));
      return { ...ex, sets };
    });
    setDraft({ ...draft, exercises: updated });
  }

  function addSet(exIdx) {
    const updated = draft.exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      const last = ex.sets[ex.sets.length - 1] || { weight: 20, reps: 8, rpe: null };
      return {
        ...ex,
        sets: [
          ...ex.sets,
          { weight: last.weight, reps: last.reps, rpe: last.rpe, is_warmup: false, completed: false },
        ],
      };
    });
    setDraft({ ...draft, exercises: updated });
  }

  function removeSet(exIdx, setIdx) {
    const updated = draft.exercises.map((ex, i) => {
      if (i !== exIdx || ex.sets.length <= 1) return ex;
      return { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) };
    });
    setDraft({ ...draft, exercises: updated });
  }

  function removeExercise(exIdx) {
    setDraft({
      ...draft,
      exercises: draft.exercises.filter((_, i) => i !== exIdx),
    });
  }

  async function toggleInlinePlate(exIdx, sets) {
    if (plateIdx === exIdx) {
      setPlateIdx(null);
      return;
    }
    const maxW = Math.max(20, ...sets.map((s) => Number(s.weight) || 0));
    try {
      const res = await api(
        `/api/tools/plate-calculator?target_kg=${encodeURIComponent(maxW)}&barbell_kg=20`
      );
      setPlateBreakdown(res);
      setPlateIdx(exIdx);
    } catch (err) {
      toast(err.message);
    }
  }

  async function finishWorkout() {
    if (!draft) return;
    const validExercises = draft.exercises
      .map((ex) => ({
        exercise_id: ex.exercise_id,
        sets: ex.sets.filter((s) => Number(s.reps) > 0),
      }))
      .filter((ex) => ex.sets.length > 0);
    if (validExercises.length === 0) {
      toast("Log at least one exercise with reps before finishing.");
      return;
    }
    setSaving(true);
    try {
      const durationMin = Math.max(1, Math.round(elapsedSec / 60) || 45);
      const res = await api("/api/sessions", {
        method: "POST",
        body: JSON.stringify({
          date: draft.date,
          started_at: new Date(draft.startedAt || Date.now()).toISOString(),
          ended_at: new Date().toISOString(),
          duration_minutes: durationMin,
          routine_id: draft.routine_id,
          routine_name: (draft.routine_name || "").trim() || "Workout Session",
          notes: (draft.notes || "").trim() || null,
          exercises: validExercises,
        }),
      });
      setDraft(null);
      setRestRunning(false);
      setRestLeft(0);
      setSummaryRes(res);
      await onSavedWorkout?.();
    } catch (err) {
      toast(err.message);
    } finally {
      setSaving(false);
    }
  }

  const swapCurrent = swapExIdx !== null ? draft?.exercises[swapExIdx] : null;
  const swapMeta = swapCurrent ? exMap.get(swapCurrent.exercise_id) : null;
  const swapCandidates = swapCurrent
    ? exercises.filter((e) => {
        if (e.id === swapCurrent.exercise_id) return false;
        const q = swapQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          e.name.toLowerCase().includes(q) ||
          e.muscle_group.toLowerCase().includes(q) ||
          e.equipment.toLowerCase().includes(q)
        );
      })
    : [];
  const sameMuscle = swapCandidates.filter((e) => e.muscle_group === swapMeta?.muscle_group);
  const otherMuscle = swapCandidates.filter((e) => e.muscle_group !== swapMeta?.muscle_group);

  if (!draft) {
    const filteredRoutines = routines.filter(
      (r) => catFilter === "ALL" || (r.category || "Gym") === catFilter
    );

    return (
      <>
        <div className="stack-lg">
          <div className="page-header">
            <div>
              <h1 className="page-title">Log Session</h1>
              <p className="page-subtitle">
                Pick a Gym split or a Home / Bodyweight template, or start blank.
              </p>
            </div>
            <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
              <div className="segmented">
                {[
                  ["ALL", "All"],
                  ["Gym", "Gym"],
                  ["Home", "Home / Bodyweight"],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={catFilter === val ? "active" : ""}
                    onClick={() => setCatFilter(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-primary" onClick={startBlank}>
                <Plus size={15} strokeWidth={1.6} /> Empty Session
              </button>
            </div>
          </div>

          <div className="grid-3">
            {filteredRoutines.map((r) => (
              <div
                key={r.id}
                className="card stack-sm"
                style={{ justifyContent: "space-between" }}
              >
                <div className="stack-sm">
                  <div className="row-between">
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{r.name}</span>
                    <div className="row" style={{ gap: 5 }}>
                      <span
                        className={`badge ${
                          (r.category || "Gym") === "Home" ? "badge-accent" : ""
                        }`}
                      >
                        {r.category || "Gym"}
                      </span>
                      <span className="badge num">{r.exercises.length} lifts</span>
                    </div>
                  </div>
                  {r.notes && (
                    <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{r.notes}</div>
                  )}
                  <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.5 }}>
                    {r.exercises.map((e) => e.exercise_name).join(" · ")}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ width: "100%", marginTop: 8 }}
                  onClick={() => startFromRoutine(r)}
                >
                  <Play size={14} strokeWidth={1.6} /> Start {r.name}
                </button>
              </div>
            ))}
          </div>
        </div>

        <Modal
          open={Boolean(summaryRes)}
          onClose={() => setSummaryRes(null)}
          title="Workout Logged"
          subtitle={
            summaryRes
              ? `${summaryRes.session.routine_name} · ${summaryRes.session.duration_minutes} min`
              : ""
          }
          maxWidth={480}
        >
          {summaryRes && (
            <div className="stack-md">
              <div className="grid-3" style={{ gap: 8 }}>
                <div
                  style={{
                    background: "var(--surface-subtle)",
                    padding: 10,
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <div className="card-meta">Volume</div>
                  <div className="num" style={{ fontWeight: 600, fontSize: 16 }}>
                    {Number(summaryRes.session.total_volume_kg).toLocaleString()} kg
                  </div>
                </div>
                <div
                  style={{
                    background: "var(--surface-subtle)",
                    padding: 10,
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <div className="card-meta">Working Sets</div>
                  <div className="num" style={{ fontWeight: 600, fontSize: 16 }}>
                    {summaryRes.session.working_sets}
                  </div>
                </div>
                <div
                  style={{
                    background: "var(--surface-subtle)",
                    padding: 10,
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <div className="card-meta">New PRs</div>
                  <div
                    className="num"
                    style={{ fontWeight: 600, fontSize: 16, color: "var(--positive)" }}
                  >
                    {summaryRes.prs.length}
                  </div>
                </div>
              </div>

              {summaryRes.prs.length > 0 && (
                <div className="callout callout-positive stack-xs" style={{ alignItems: "flex-start" }}>
                  <strong>New Personal Records</strong>
                  {summaryRes.prs.map((pr, idx) => (
                    <div key={idx} style={{ fontSize: 12.5 }}>
                      {pr.exercise_name}: {pr.pr_type} ({pr.previous_value} → {pr.value} kg)
                    </div>
                  ))}
                </div>
              )}

              <div className="row" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setSummaryRes(null);
                    onGoToProfile?.();
                  }}
                >
                  View Profile
                </button>
              </div>
            </div>
          )}
        </Modal>
      </>
    );
  }

  return (
    <div className="stack-lg">
      <div className="card stack-sm">
        <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            <input
              type="text"
              className="input"
              value={draft.routine_name}
              onChange={(e) => setDraft({ ...draft, routine_name: e.target.value })}
              style={{ fontWeight: 600, width: 190 }}
            />
            <input
              type="date"
              className="input"
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
            <span className="badge num">{fmtTimer(elapsedSec)}</span>
          </div>

          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            <div
              className="row"
              style={{
                background: "var(--surface-subtle)",
                padding: "4px 8px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                gap: 5,
              }}
            >
              <span style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>Rest</span>
              <span
                className="num"
                style={{
                  fontWeight: 600,
                  minWidth: 42,
                  color: restLeft > 0 ? "var(--accent)" : "var(--text-muted)",
                }}
              >
                {fmtTimer(restLeft)}
              </span>
              {[60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: "2px 6px", fontSize: 11.5 }}
                  onClick={() => startRest(sec)}
                >
                  {sec}s
                </button>
              ))}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: "2px 6px", fontSize: 11.5 }}
                onClick={() => setRestMuted((m) => !m)}
              >
                {restMuted ? "Muted" : "Sound"}
              </button>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setDraft(null);
                setRestRunning(false);
                setRestLeft(0);
              }}
            >
              Discard
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={finishWorkout}
              disabled={saving}
            >
              {saving ? "Saving..." : "Finish Workout"}
            </button>
          </div>
        </div>
        <input
          type="text"
          className="input"
          placeholder="Session notes (sleep, energy, cues)..."
          value={draft.notes || ""}
          onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
        />
      </div>

      <div className="stack-md">
        {draft.exercises.map((ex, exIdx) => {
          const meta = exMap.get(ex.exercise_id) || {
            name: ex.exercise_id,
            muscle_group: "",
            equipment: "",
          };
          return (
            <div key={`${ex.exercise_id}-${exIdx}`} className="card stack-sm">
              <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{meta.name}</span>
                    <span className="badge">{meta.muscle_group}</span>
                    {ex.original_name && (
                      <span className="badge badge-accent">Alt for {ex.original_name}</span>
                    )}
                  </div>
                  {ex.cues && (
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                      {ex.cues}
                    </div>
                  )}
                </div>

                <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setSwapExIdx(exIdx);
                      setSwapQuery("");
                    }}
                    title="Busy machine? Switch to an alternate exercise"
                  >
                    <ArrowLeftRight size={13} strokeWidth={1.6} /> Swap
                  </button>
                  {meta.equipment === "Barbell" && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => toggleInlinePlate(exIdx, ex.sets)}
                    >
                      <Disc size={13} strokeWidth={1.6} /> Plates
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => removeExercise(exIdx)}
                    title="Remove exercise"
                  >
                    <Trash2 size={14} strokeWidth={1.6} />
                  </button>
                </div>
              </div>

              {plateIdx === exIdx && plateBreakdown && (
                <div
                  style={{
                    borderTop: "1px solid var(--border)",
                    paddingTop: 10,
                  }}
                >
                  <PlateVisual result={plateBreakdown} />
                </div>
              )}

              <div className="table-wrap">
                <table className="clean-table">
                  <thead>
                    <tr>
                      <th style={{ width: 42 }}>Set</th>
                      <th>Prev</th>
                      <th>Weight (kg)</th>
                      <th>Reps</th>
                      <th>RPE</th>
                      <th style={{ textAlign: "center" }}>W</th>
                      <th style={{ textAlign: "center" }}>Done</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {ex.sets.map((s, setIdx) => {
                      const prevSet = ex.prev_sets?.[setIdx];
                      const prevLabel = prevSet
                        ? `${prevSet.weight}×${prevSet.reps}`
                        : ex.prev_date
                        ? fmtShort(ex.prev_date)
                        : "—";
                      return (
                        <tr
                          key={setIdx}
                          style={{ background: s.completed ? "var(--positive-bg)" : undefined }}
                        >
                          <td className="num" style={{ color: "var(--text-muted)" }}>
                            {setIdx + 1}
                          </td>
                          <td className="num" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            {prevLabel}
                          </td>
                          <td>
                            <div className="row" style={{ gap: 4 }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: "3px 6px" }}
                                onClick={() =>
                                  updateSet(exIdx, setIdx, {
                                    weight: Math.max(
                                      0,
                                      Math.round((Number(s.weight) - 2.5) * 10) / 10
                                    ),
                                  })
                                }
                              >
                                -2.5
                              </button>
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={1000}
                                className="input input-compact"
                                value={s.weight}
                                onChange={(e) =>
                                  updateSet(exIdx, setIdx, {
                                    weight: Math.max(0, parseFloat(e.target.value) || 0),
                                  })
                                }
                              />
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: "3px 6px" }}
                                onClick={() =>
                                  updateSet(exIdx, setIdx, {
                                    weight: Math.round((Number(s.weight) + 2.5) * 10) / 10,
                                  })
                                }
                              >
                                +2.5
                              </button>
                            </div>
                          </td>
                          <td>
                            <input
                              type="number"
                              min={1}
                              max={200}
                              className="input input-compact"
                              value={s.reps}
                              onChange={(e) =>
                                updateSet(exIdx, setIdx, {
                                  reps: Math.max(1, parseInt(e.target.value, 10) || 1),
                                })
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.5"
                              min={5}
                              max={10}
                              placeholder="—"
                              className="input input-compact"
                              style={{ width: 54 }}
                              value={s.rpe ?? ""}
                              onChange={(e) =>
                                updateSet(exIdx, setIdx, {
                                  rpe: e.target.value === "" ? null : parseFloat(e.target.value),
                                })
                              }
                            />
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${s.is_warmup ? "btn-primary" : "btn-ghost"}`}
                              onClick={() => updateSet(exIdx, setIdx, { is_warmup: !s.is_warmup })}
                            >
                              W
                            </button>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${s.completed ? "btn-primary" : ""}`}
                              onClick={() => {
                                const next = !s.completed;
                                updateSet(exIdx, setIdx, { completed: next });
                                if (next) startRest(ex.rest_seconds || 90);
                              }}
                              aria-label="Toggle set completed"
                            >
                              <Check size={14} strokeWidth={1.8} />
                            </button>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {ex.sets.length > 1 && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                onClick={() => removeSet(exIdx, setIdx)}
                              >
                                <Trash2 size={14} strokeWidth={1.6} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="row">
                <button type="button" className="btn btn-sm" onClick={() => addSet(exIdx)}>
                  <Plus size={14} strokeWidth={1.6} /> Add Set
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card row-between" style={{ flexWrap: "wrap", gap: 10 }}>
        <div className="row" style={{ flex: 1, minWidth: 240 }}>
          <select
            className="select"
            style={{ flex: 1 }}
            value={addExId}
            onChange={(e) => setAddExId(e.target.value)}
          >
            <option value="">Add an exercise to this session...</option>
            {exercises.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.muscle_group})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn"
            disabled={!addExId}
            onClick={() => addExercise(addExId)}
          >
            <Plus size={14} strokeWidth={1.6} /> Add
          </button>
        </div>
      </div>

      <Modal
        open={swapExIdx !== null}
        onClose={() => setSwapExIdx(null)}
        title={`Swap ${swapMeta?.name || "Exercise"}`}
        subtitle="Equipment occupied? Pick an alternate exercise below."
      >
        <div className="stack-md">
          <input
            type="search"
            className="input"
            placeholder="Search by exercise, muscle, or equipment..."
            value={swapQuery}
            onChange={(e) => setSwapQuery(e.target.value)}
          />
          <div className="stack-md" style={{ maxHeight: 360, overflowY: "auto" }}>
            {swapCandidates.length === 0 ? (
              <p className="card-meta" style={{ margin: "8px 0" }}>
                No matching exercises found.
              </p>
            ) : (
              <>
                {sameMuscle.length > 0 && (
                  <div className="stack-xs">
                    <div
                      className="card-meta"
                      style={{
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.03em",
                        fontSize: 11,
                      }}
                    >
                      Recommended ({swapMeta?.muscle_group || "Same Muscle"})
                    </div>
                    {sameMuscle.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        className="btn"
                        style={{ justifyContent: "space-between", width: "100%", padding: "9px 12px" }}
                        onClick={() => swapExercise(swapExIdx, e.id)}
                      >
                        <div style={{ textAlign: "left" }}>
                          <div style={{ fontWeight: 500 }}>{e.name}</div>
                          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                            {e.muscle_group} · {e.equipment}
                          </div>
                        </div>
                        <span className="badge num">
                          {e.log_count} {e.log_count === 1 ? "log" : "logs"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {otherMuscle.length > 0 && (
                  <div className="stack-xs">
                    <div
                      className="card-meta"
                      style={{
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.03em",
                        fontSize: 11,
                      }}
                    >
                      Other Exercises
                    </div>
                    {otherMuscle.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        className="btn"
                        style={{ justifyContent: "space-between", width: "100%", padding: "9px 12px" }}
                        onClick={() => swapExercise(swapExIdx, e.id)}
                      >
                        <div style={{ textAlign: "left" }}>
                          <div style={{ fontWeight: 500 }}>{e.name}</div>
                          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                            {e.muscle_group} · {e.equipment}
                          </div>
                        </div>
                        <span className="badge num">
                          {e.log_count} {e.log_count === 1 ? "log" : "logs"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
