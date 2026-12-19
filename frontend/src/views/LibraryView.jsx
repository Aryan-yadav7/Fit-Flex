import React, { useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { api, apiUrl } from "../api/client";
import { Modal } from "../components/Modal";

const MUSCLES = [
  "Chest",
  "Back",
  "Shoulders",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Biceps",
  "Triceps",
  "Core",
  "Calves",
];
const EQUIPS = ["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Other"];

export function LibraryView({ exercises, routines, onDataChanged, toast }) {
  const [subTab, setSubTab] = useState("routines");
  const [rtModal, setRtModal] = useState(null);
  const [exFilterMuscle, setExFilterMuscle] = useState("ALL");
  const [exSearch, setExSearch] = useState("");
  const [newExName, setNewExName] = useState("");
  const [newExMuscle, setNewExMuscle] = useState("Chest");
  const [newExEquip, setNewExEquip] = useState("Barbell");
  const [newExCues, setNewExCues] = useState("");
  const [cueModalEx, setCueModalEx] = useState(null);
  const [cueText, setCueText] = useState("");

  function openRoutineEditor(existing = null) {
    setRtModal({
      id: existing ? existing.id : null,
      name: existing ? existing.name : "",
      category: existing ? existing.category || "Gym" : "Gym",
      notes: existing ? existing.notes || "" : "",
      exercises: existing
        ? existing.exercises.map((e) => ({
            exercise_id: e.exercise_id,
            default_sets: e.default_sets,
            rest_seconds: e.rest_seconds,
          }))
        : [
            {
              exercise_id: exercises[0]?.id || "ex-bench",
              default_sets: 3,
              rest_seconds: 90,
            },
          ],
    });
  }

  async function saveRoutine(e) {
    e.preventDefault();
    if (!rtModal) return;
    try {
      if (rtModal.id) {
        await api(`/api/routines/${encodeURIComponent(rtModal.id)}`, {
          method: "PUT",
          body: JSON.stringify({
            name: rtModal.name.trim(),
            category: rtModal.category,
            notes: rtModal.notes.trim() || null,
            exercises: rtModal.exercises,
          }),
        });
        toast("Routine updated");
      } else {
        await api("/api/routines", {
          method: "POST",
          body: JSON.stringify({
            name: rtModal.name.trim(),
            category: rtModal.category,
            notes: rtModal.notes.trim() || null,
            exercises: rtModal.exercises,
          }),
        });
        toast("Routine created");
      }
      setRtModal(null);
      await onDataChanged();
    } catch (err) {
      toast(err.message);
    }
  }

  async function deleteRoutine(id) {
    try {
      await api(`/api/routines/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Routine deleted");
      await onDataChanged();
    } catch (err) {
      toast(err.message);
    }
  }

  async function createExercise(e) {
    e.preventDefault();
    if (!newExName.trim()) return;
    try {
      await api("/api/exercises", {
        method: "POST",
        body: JSON.stringify({
          name: newExName.trim(),
          muscle_group: newExMuscle,
          equipment: newExEquip,
          cues: newExCues.trim() || null,
        }),
      });
      setNewExName("");
      setNewExCues("");
      toast("Exercise added");
      await onDataChanged();
    } catch (err) {
      toast(err.message);
    }
  }

  async function saveCues(e) {
    e.preventDefault();
    if (!cueModalEx) return;
    try {
      await api(`/api/exercises/${encodeURIComponent(cueModalEx.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ cues: cueText.trim() || null }),
      });
      setCueModalEx(null);
      toast("Cues updated");
      await onDataChanged();
    } catch (err) {
      toast(err.message);
    }
  }

  async function deleteExercise(id) {
    try {
      await api(`/api/exercises/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Exercise deleted");
      await onDataChanged();
    } catch (err) {
      toast(err.message);
    }
  }

  async function handleImportJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await api("/api/backup/import", {
        method: "POST",
        body: JSON.stringify(parsed),
      });
      toast("Backup imported");
      await onDataChanged();
    } catch (err) {
      toast(err.message || "Invalid JSON backup");
    } finally {
      e.target.value = "";
    }
  }

  async function handleResetSample() {
    try {
      await api("/api/backup/reset-sample", { method: "POST" });
      toast("Sample history restored");
      await onDataChanged();
    } catch (err) {
      toast(err.message);
    }
  }

  async function handleClearLogs() {
    try {
      await api("/api/backup/clear-logs", { method: "POST" });
      toast("Workout & bodyweight logs cleared");
      await onDataChanged();
    } catch (err) {
      toast(err.message);
    }
  }

  const filteredEx = exercises.filter((ex) => {
    const matchMuscle = exFilterMuscle === "ALL" || ex.muscle_group === exFilterMuscle;
    const q = exSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      ex.name.toLowerCase().includes(q) ||
      ex.muscle_group.toLowerCase().includes(q) ||
      ex.equipment.toLowerCase().includes(q);
    return matchMuscle && matchQ;
  });

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Library &amp; Data</h1>
          <p className="page-subtitle">
            Manage saved Gym/Home routines, custom exercises, and JSON/CSV backups.
          </p>
        </div>
        <div className="segmented">
          {[
            ["routines", `Routines (${routines.length})`],
            ["exercises", `Exercises (${exercises.length})`],
            ["backup", "Backup & Export"],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={subTab === k ? "active" : ""}
              onClick={() => setSubTab(k)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {subTab === "routines" && (
        <div className="stack-md">
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openRoutineEditor(null)}
            >
              <Plus size={14} strokeWidth={1.6} /> New Routine
            </button>
          </div>
          <div className="grid-2">
            {routines.map((rt) => (
              <div key={rt.id} className="card stack-sm">
                <div className="row-between">
                  <div className="row" style={{ gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{rt.name}</span>
                    <span className={`badge ${rt.category === "Home" ? "badge-accent" : ""}`}>
                      {rt.category || "Gym"}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => openRoutineEditor(rt)}
                      title="Edit routine"
                    >
                      <Edit2 size={14} strokeWidth={1.6} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => deleteRoutine(rt.id)}
                      title="Delete routine"
                    >
                      <Trash2 size={14} strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
                {rt.notes && (
                  <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{rt.notes}</div>
                )}
                <div className="stack-xs">
                  {rt.exercises.map((re, idx) => (
                    <div
                      key={`${re.exercise_id}-${idx}`}
                      className="row-between"
                      style={{ fontSize: 12.5, color: "var(--text-secondary)" }}
                    >
                      <span>{re.exercise_name}</span>
                      <span className="num card-meta">
                        {re.default_sets} sets · {re.rest_seconds}s rest
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "exercises" && (
        <div className="stack-md">
          <form onSubmit={createExercise} className="card stack-sm">
            <h2 className="card-title">Add Custom Exercise</h2>
            <div className="grid-4" style={{ gap: 8 }}>
              <input
                type="text"
                className="input"
                placeholder="Exercise name"
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                required
              />
              <select
                className="select"
                value={newExMuscle}
                onChange={(e) => setNewExMuscle(e.target.value)}
              >
                {MUSCLES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                className="select"
                value={newExEquip}
                onChange={(e) => setNewExEquip(e.target.value)}
              >
                {EQUIPS.map((eq) => (
                  <option key={eq} value={eq}>
                    {eq}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={14} strokeWidth={1.6} /> Add Exercise
              </button>
            </div>
            <input
              type="text"
              className="input"
              placeholder="Form or setup cues (optional, e.g. Seat pin 4)"
              value={newExCues}
              onChange={(e) => setNewExCues(e.target.value)}
            />
          </form>

          <div className="card stack-md">
            <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
              <input
                type="search"
                className="input"
                placeholder="Filter exercises..."
                value={exSearch}
                onChange={(e) => setExSearch(e.target.value)}
                style={{ minWidth: 200, flex: 1 }}
              />
              <select
                className="select"
                value={exFilterMuscle}
                onChange={(e) => setExFilterMuscle(e.target.value)}
              >
                <option value="ALL">All Muscles</option>
                {MUSCLES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="table-wrap">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Exercise</th>
                    <th>Muscle</th>
                    <th>Equipment</th>
                    <th>Cues</th>
                    <th>Logs</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredEx.map((ex) => (
                    <tr key={ex.id}>
                      <td style={{ fontWeight: 500 }}>
                        {ex.name}
                        {ex.is_custom && (
                          <span className="badge badge-accent" style={{ marginLeft: 6 }}>
                            Custom
                          </span>
                        )}
                      </td>
                      <td>{ex.muscle_group}</td>
                      <td>{ex.equipment}</td>
                      <td className="card-meta">{ex.cues || "—"}</td>
                      <td className="num">{ex.log_count}</td>
                      <td style={{ textAlign: "right" }}>
                        <div className="row" style={{ justifyContent: "flex-end", gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Edit cues"
                            onClick={() => {
                              setCueModalEx(ex);
                              setCueText(ex.cues || "");
                            }}
                          >
                            <Edit2 size={14} strokeWidth={1.6} />
                          </button>
                          {ex.is_custom && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Delete custom exercise"
                              onClick={() => deleteExercise(ex.id)}
                            >
                              <Trash2 size={14} strokeWidth={1.6} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === "backup" && (
        <div className="card stack-md">
          <div>
            <h2 className="card-title">Backup &amp; Portability</h2>
            <p className="page-subtitle">
              Export JSON backups or spreadsheet-ready CSV anytime.
            </p>
          </div>
          <div className="row" style={{ flexWrap: "wrap", gap: 10 }}>
            <a href={apiUrl("/api/backup/export")} className="btn">
              Export JSON Backup
            </a>
            <a href={apiUrl("/api/backup/export-csv")} className="btn">
              Export CSV (Spreadsheet)
            </a>
            <label className="btn" style={{ cursor: "pointer" }}>
              Import JSON Backup
              <input
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                style={{ display: "none" }}
              />
            </label>
            <button type="button" className="btn" onClick={handleResetSample}>
              Reset Sample History
            </button>
            <button
              type="button"
              className="btn"
              style={{ color: "var(--negative)" }}
              onClick={handleClearLogs}
            >
              Clear Logs (Keep Routines)
            </button>
            <a href={apiUrl("/docs")} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              API Docs ↗
            </a>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(rtModal)}
        onClose={() => setRtModal(null)}
        title={rtModal?.id ? "Edit Routine" : "New Routine"}
        maxWidth={560}
      >
        {rtModal && (
          <form onSubmit={saveRoutine} className="stack-md">
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="stack-xs">
                <label className="card-meta">Routine Name</label>
                <input
                  type="text"
                  className="input"
                  value={rtModal.name}
                  onChange={(e) => setRtModal({ ...rtModal, name: e.target.value })}
                  placeholder="e.g., Push Day"
                  required
                />
              </div>
              <div className="stack-xs">
                <label className="card-meta">Category</label>
                <select
                  className="select"
                  value={rtModal.category}
                  onChange={(e) => setRtModal({ ...rtModal, category: e.target.value })}
                >
                  <option value="Gym">Gym</option>
                  <option value="Home">Home / Bodyweight</option>
                </select>
              </div>
            </div>
            <div className="stack-xs">
              <label className="card-meta">Notes</label>
              <input
                type="text"
                className="input"
                value={rtModal.notes}
                onChange={(e) => setRtModal({ ...rtModal, notes: e.target.value })}
                placeholder="Focus or split notes"
              />
            </div>

            <div className="stack-xs">
              <div className="row-between">
                <label className="card-meta">Exercises</label>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    setRtModal({
                      ...rtModal,
                      exercises: [
                        ...rtModal.exercises,
                        {
                          exercise_id: exercises[0]?.id || "ex-bench",
                          default_sets: 3,
                          rest_seconds: 90,
                        },
                      ],
                    })
                  }
                >
                  <Plus size={13} /> Add Row
                </button>
              </div>
              <div className="stack-xs" style={{ maxHeight: 240, overflowY: "auto" }}>
                {rtModal.exercises.map((row, idx) => (
                  <div key={idx} className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                    <select
                      className="select"
                      style={{ flex: "1 1 180px" }}
                      value={row.exercise_id}
                      onChange={(e) => {
                        const next = [...rtModal.exercises];
                        next[idx] = { ...row, exercise_id: e.target.value };
                        setRtModal({ ...rtModal, exercises: next });
                      }}
                    >
                      {exercises.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      className="input input-compact"
                      value={row.default_sets}
                      onChange={(e) => {
                        const next = [...rtModal.exercises];
                        next[idx] = {
                          ...row,
                          default_sets: Math.max(1, parseInt(e.target.value, 10) || 3),
                        };
                        setRtModal({ ...rtModal, exercises: next });
                      }}
                      title="Default sets"
                    />
                    <input
                      type="number"
                      min={15}
                      max={600}
                      step={15}
                      className="input input-compact"
                      value={row.rest_seconds}
                      onChange={(e) => {
                        const next = [...rtModal.exercises];
                        next[idx] = {
                          ...row,
                          rest_seconds: Math.max(15, parseInt(e.target.value, 10) || 90),
                        };
                        setRtModal({ ...rtModal, exercises: next });
                      }}
                      title="Rest seconds"
                    />
                    {rtModal.exercises.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() =>
                          setRtModal({
                            ...rtModal,
                            exercises: rtModal.exercises.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setRtModal(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Routine
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(cueModalEx)}
        onClose={() => setCueModalEx(null)}
        title={`Edit Cues · ${cueModalEx?.name || ""}`}
        maxWidth={440}
      >
        <form onSubmit={saveCues} className="stack-md">
          <input
            type="text"
            className="input"
            value={cueText}
            onChange={(e) => setCueText(e.target.value)}
            placeholder="Seat pin, bar path, tempo cues..."
          />
          <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setCueModalEx(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
