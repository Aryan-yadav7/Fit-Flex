import React from "react";
import { fmtFull } from "../api/client";
import { Modal } from "./Modal";

export function SessionInspectorModal({ detail, onClose }) {
  if (!detail) return null;

  return (
    <Modal
      open={Boolean(detail)}
      onClose={onClose}
      title={detail.routine_name}
      subtitle={`${fmtFull(detail.date)} · ${detail.duration_minutes} min · ${Number(
        detail.total_volume_kg
      ).toLocaleString()} kg`}
    >
      {detail.notes && <div className="callout">{detail.notes}</div>}
      <div className="stack-sm">
        {(detail.exercises || []).map((ex, i) => (
          <div
            key={`${ex.exercise_id}-${i}`}
            style={{
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              padding: "10px 12px",
            }}
          >
            <div className="row-between" style={{ marginBottom: 6 }}>
              <span style={{ fontWeight: 600, fontSize: 13.5 }}>{ex.exercise_name}</span>
              <span className="card-meta num">
                {Number(ex.volume_kg).toLocaleString()} kg · e1RM {ex.best_e1rm} kg
              </span>
            </div>
            <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
              {(ex.sets || []).map((s, si) => (
                <span key={si} className={`badge num ${s.is_warmup ? "" : "badge-accent"}`}>
                  {s.is_warmup ? "W " : ""}
                  {s.weight}×{s.reps}
                  {s.rpe ? ` @${s.rpe}` : ""}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
