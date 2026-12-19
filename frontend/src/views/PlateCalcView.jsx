import React, { useEffect, useState } from "react";
import { api } from "../api/client";

const PLATE_COLORS = {
  25: { bg: "#9e3b33", h: 52 },
  20: { bg: "#31587a", h: 50 },
  15: { bg: "#b5892e", h: 44 },
  10: { bg: "#2e6b4f", h: 38 },
  5: { bg: "#4e4d48", h: 32 },
  2.5: { bg: "#75736b", h: 27 },
  1.25: { bg: "#94928a", h: 23 },
};

export function PlateVisual({ result }) {
  if (!result) return null;
  const plates = result.plates_per_side || [];

  return (
    <div className="stack-sm">
      <div className="barbell-visual">
        <div className="plate-stack">
          {[...plates].reverse().map((w, i) => {
            const c = PLATE_COLORS[w] || { bg: "#666", h: 28 };
            return (
              <div
                key={`l-${i}`}
                className="plate-disc"
                style={{ width: 18, height: c.h, background: c.bg }}
              >
                {w}
              </div>
            );
          })}
        </div>
        <div className="barbell-collar" />
        <div className="barbell-shaft" />
        <div className="barbell-collar" />
        <div className="plate-stack">
          {plates.map((w, i) => {
            const c = PLATE_COLORS[w] || { bg: "#666", h: 28 };
            return (
              <div
                key={`r-${i}`}
                className="plate-disc"
                style={{ width: 18, height: c.h, background: c.bg }}
              >
                {w}
              </div>
            );
          })}
        </div>
      </div>

      <div className="row-between" style={{ fontSize: 13, flexWrap: "wrap", gap: 6 }}>
        <span>
          Per side:{" "}
          <strong className="num">
            {plates.length > 0 ? plates.map((p) => `${p} kg`).join(" + ") : "Empty bar"}
          </strong>
        </span>
        <span className="card-meta num">
          Achievable: {result.achievable_weight_kg} kg
          {result.remainder_kg > 0 ? ` (${result.remainder_kg} kg remainder)` : ""}
        </span>
      </div>
    </div>
  );
}

export function PlateCalcView() {
  const [targetKg, setTargetKg] = useState(82.5);
  const [barbellKg, setBarbellKg] = useState(20);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    api(
      `/api/tools/plate-calculator?target_kg=${encodeURIComponent(
        targetKg
      )}&barbell_kg=${encodeURIComponent(barbellKg)}`
    )
      .then((res) => {
        if (active) setResult(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [targetKg, barbellKg]);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Barbell Plate Calculator</h1>
          <p className="page-subtitle">
            Compute exact metric plates per side using standard 25–1.25 kg discs.
          </p>
        </div>
      </div>

      <div className="card stack-md">
        <div className="row" style={{ flexWrap: "wrap", gap: 12 }}>
          <div className="stack-xs">
            <label className="card-meta">Target Weight (kg)</label>
            <input
              type="number"
              step="0.5"
              min={10}
              max={400}
              className="input num"
              value={targetKg}
              onChange={(e) => setTargetKg(Math.max(0, parseFloat(e.target.value) || 20))}
              style={{ width: 140 }}
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Barbell Weight</label>
            <select
              className="select"
              value={barbellKg}
              onChange={(e) => setBarbellKg(parseFloat(e.target.value) || 20)}
            >
              <option value={20}>20 kg (Standard Olympic)</option>
              <option value={15}>15 kg (Women&apos;s / Tech)</option>
              <option value={10}>10 kg (EZ-Curl / Light)</option>
            </select>
          </div>
          <div className="row" style={{ alignSelf: "flex-end", gap: 6, flexWrap: "wrap" }}>
            {[60, 75, 82.5, 100, 120].map((w) => (
              <button
                key={w}
                type="button"
                className="btn btn-sm"
                onClick={() => setTargetKg(w)}
              >
                {w} kg
              </button>
            ))}
          </div>
        </div>

        <PlateVisual result={result} />
      </div>
    </div>
  );
}
