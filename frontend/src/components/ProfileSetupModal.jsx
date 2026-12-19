import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { api } from "../api/client";
import { Modal } from "./Modal";

export function ProfileSetupModal({ open, onClose, profile, bodyweightLatest, onSaved, toast }) {
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !profile) return;
    setForm({
      name: profile.is_configured ? profile.name || "" : "",
      phase_goal: profile.phase_goal || "Maintain",
      age: profile.age ?? "",
      gender: profile.gender || "Prefer not to say",
      height_cm: profile.height_cm ?? "",
      starting_weight_kg: profile.starting_weight_kg ?? bodyweightLatest ?? "",
      current_weight_kg: profile.current_weight_kg ?? bodyweightLatest ?? "",
      target_weight_kg: profile.target_weight_kg ?? "",
      activity_status: profile.activity_status || "Moderately Active",
      experience_level: profile.experience_level || "Intermediate",
      training_environment: profile.training_environment || "Hybrid",
      primary_focus: profile.primary_focus || "Strength & Hypertrophy",
      weekly_workout_target: profile.weekly_workout_target ?? 4,
      weekly_run_km_target: profile.weekly_run_km_target ?? 15,
      daily_calorie_target: profile.daily_calorie_target ?? "",
      protein_target_g: profile.protein_target_g ?? "",
      bio_notes: profile.bio_notes || "",
      share_workouts_with_friends: profile.share_workouts_with_friends !== false,
      share_runs_with_friends: profile.share_runs_with_friends !== false,
      share_prs_with_friends: profile.share_prs_with_friends !== false,
      share_bodyweight: Boolean(profile.share_bodyweight),
      share_calories: Boolean(profile.share_calories),
      discoverable_by_search: profile.discoverable_by_search !== false,
    });
  }, [open, profile, bodyweightLatest]);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    const numOrNull = (val, isFloat = true) => {
      if (val === "" || val === null || val === undefined) return null;
      const n = isFloat ? parseFloat(val) : parseInt(val, 10);
      return Number.isFinite(n) ? n : null;
    };
    const payload = {
      name: (form.name || "").trim() || "Athlete",
      phase_goal: form.phase_goal,
      age: numOrNull(form.age, false),
      gender: form.gender,
      height_cm: numOrNull(form.height_cm, true),
      starting_weight_kg: numOrNull(form.starting_weight_kg, true),
      current_weight_kg: numOrNull(form.current_weight_kg, true),
      target_weight_kg: numOrNull(form.target_weight_kg, true),
      activity_status: form.activity_status,
      experience_level: form.experience_level,
      training_environment: form.training_environment,
      primary_focus: (form.primary_focus || "").trim() || "Strength & Hypertrophy",
      weekly_workout_target: numOrNull(form.weekly_workout_target, false) || 4,
      weekly_run_km_target: numOrNull(form.weekly_run_km_target, true) ?? 15,
      daily_calorie_target: numOrNull(form.daily_calorie_target, false),
      protein_target_g: numOrNull(form.protein_target_g, false),
      bio_notes: (form.bio_notes || "").trim() || null,
      share_workouts_with_friends: Boolean(form.share_workouts_with_friends),
      share_runs_with_friends: Boolean(form.share_runs_with_friends),
      share_prs_with_friends: Boolean(form.share_prs_with_friends),
      share_bodyweight: Boolean(form.share_bodyweight),
      share_calories: Boolean(form.share_calories),
      discoverable_by_search: Boolean(form.discoverable_by_search),
    };
    try {
      await api("/api/profile", { method: "PUT", body: JSON.stringify(payload) });
      onClose();
      toast("Profile updated");
      await onSaved();
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Athlete Profile & Goals"
      subtitle="Set your phase (Bulk/Cut), stats, activity status, weekly targets, and privacy."
      maxWidth={600}
    >
      <form onSubmit={handleSubmit} className="stack-md">
        <div className="grid-2" style={{ gap: 10 }}>
          <div className="stack-xs">
            <label className="card-meta">Name</label>
            <input
              type="text"
              className="input"
              value={form.name || ""}
              onChange={(e) => setField("name", e.target.value)}
              placeholder="e.g., Aryan"
              required
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Current Phase</label>
            <select
              className="select"
              value={form.phase_goal || "Maintain"}
              onChange={(e) => setField("phase_goal", e.target.value)}
            >
              {["Bulk", "Cut", "Maintain", "Recomp"].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-3" style={{ gap: 10 }}>
          <div className="stack-xs">
            <label className="card-meta">Age</label>
            <input
              type="number"
              min={13}
              max={100}
              className="input num"
              value={form.age ?? ""}
              onChange={(e) => setField("age", e.target.value)}
              placeholder="21"
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Gender</label>
            <select
              className="select"
              value={form.gender || "Prefer not to say"}
              onChange={(e) => setField("gender", e.target.value)}
            >
              {["Prefer not to say", "Male", "Female", "Other"].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div className="stack-xs">
            <label className="card-meta">Height (cm)</label>
            <input
              type="number"
              step="0.5"
              min={100}
              max={250}
              className="input num"
              value={form.height_cm ?? ""}
              onChange={(e) => setField("height_cm", e.target.value)}
              placeholder="175"
            />
          </div>
        </div>

        <div className="grid-3" style={{ gap: 10 }}>
          <div className="stack-xs">
            <label className="card-meta">Start Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              min={25}
              max={350}
              className="input num"
              value={form.starting_weight_kg ?? ""}
              onChange={(e) => setField("starting_weight_kg", e.target.value)}
              placeholder="73.5"
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Current Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              min={25}
              max={350}
              className="input num"
              value={form.current_weight_kg ?? ""}
              onChange={(e) => setField("current_weight_kg", e.target.value)}
              placeholder="72.0"
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Target Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              min={25}
              max={350}
              className="input num"
              value={form.target_weight_kg ?? ""}
              onChange={(e) => setField("target_weight_kg", e.target.value)}
              placeholder="76.0"
            />
          </div>
        </div>

        <div className="grid-3" style={{ gap: 10 }}>
          <div className="stack-xs">
            <label className="card-meta">Activity Status</label>
            <select
              className="select"
              value={form.activity_status || "Moderately Active"}
              onChange={(e) => setField("activity_status", e.target.value)}
            >
              {["Sedentary", "Lightly Active", "Moderately Active", "Very Active", "Athlete"].map(
                (a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                )
              )}
            </select>
          </div>
          <div className="stack-xs">
            <label className="card-meta">Experience</label>
            <select
              className="select"
              value={form.experience_level || "Intermediate"}
              onChange={(e) => setField("experience_level", e.target.value)}
            >
              {["Beginner", "Intermediate", "Advanced"].map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>
          <div className="stack-xs">
            <label className="card-meta">Training Setup</label>
            <select
              className="select"
              value={form.training_environment || "Hybrid"}
              onChange={(e) => setField("training_environment", e.target.value)}
            >
              {["Gym", "Home", "Hybrid"].map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-3" style={{ gap: 10 }}>
          <div className="stack-xs">
            <label className="card-meta">Primary Focus</label>
            <input
              type="text"
              className="input"
              value={form.primary_focus || ""}
              onChange={(e) => setField("primary_focus", e.target.value)}
              placeholder="Strength & Hypertrophy"
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Workouts / Week</label>
            <input
              type="number"
              min={1}
              max={14}
              className="input num"
              value={form.weekly_workout_target ?? 4}
              onChange={(e) => setField("weekly_workout_target", e.target.value)}
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Run Goal (km/wk)</label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={250}
              className="input num"
              value={form.weekly_run_km_target ?? 15}
              onChange={(e) => setField("weekly_run_km_target", e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2" style={{ gap: 10 }}>
          <div className="stack-xs">
            <label className="card-meta">Daily Calories (blank = auto TDEE)</label>
            <input
              type="number"
              min={800}
              max={8000}
              className="input num"
              value={form.daily_calorie_target ?? ""}
              onChange={(e) => setField("daily_calorie_target", e.target.value)}
              placeholder="Auto-calculated"
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Protein Target g/day (optional)</label>
            <input
              type="number"
              min={20}
              max={500}
              className="input num"
              value={form.protein_target_g ?? ""}
              onChange={(e) => setField("protein_target_g", e.target.value)}
              placeholder="Auto ~2g/kg"
            />
          </div>
        </div>

        <div className="stack-xs">
          <label className="card-meta">Personal Goal Notes</label>
          <input
            type="text"
            className="input"
            value={form.bio_notes || ""}
            onChange={(e) => setField("bio_notes", e.target.value)}
            placeholder="e.g., Lean bulk to 76kg, hit 100kg bench & sub-23m 5K"
          />
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }} className="stack-xs">
          <div className="row" style={{ gap: 6, fontWeight: 600, fontSize: 13 }}>
            <Lock size={14} strokeWidth={1.6} /> <span>Privacy &amp; Friend Sharing</span>
          </div>
          <div className="grid-2" style={{ gap: 8, fontSize: 12.5, color: "var(--text-secondary)" }}>
            {[
              ["share_workouts_with_friends", "Share strength & home workouts"],
              ["share_runs_with_friends", "Share running logs & pace"],
              ["share_prs_with_friends", "Share PRs & muscle volume"],
              ["share_bodyweight", "Share bodyweight & BMI"],
              ["share_calories", "Share calorie & protein targets"],
              ["discoverable_by_search", "Allow finding me by email / @username"],
            ].map(([key, label]) => (
              <label key={key} className="row" style={{ gap: 6, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setField(key, e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
