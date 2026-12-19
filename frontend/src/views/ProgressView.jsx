import React, { useEffect, useState } from "react";
import { api, fmtFull, fmtShort } from "../api/client";
import { LineChart } from "../components/Charts";

const METRIC_META = {
  max_weight: { key: "max_weight", label: "Max Weight", unit: "kg" },
  e1rm: { key: "e1rm", label: "Est. 1RM", unit: "kg" },
  total_volume: { key: "total_volume", label: "Session Volume", unit: "kg" },
  relative_strength: { key: "relative_strength", label: "Relative (×BW)", unit: "×BW" },
};

export function ProgressView({ exercises, toast }) {
  const [selectedId, setSelectedId] = useState("");
  const [metric, setMetric] = useState("max_weight");
  const [range, setRange] = useState("ALL");
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!selectedId && exercises.length > 0) {
      const bench = exercises.find((e) => e.id === "ex-bench") || exercises[0];
      setSelectedId(bench.id);
    }
  }, [exercises, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    const params = new URLSearchParams({ range });
    if (leftId) params.set("left_session_id", leftId);
    if (rightId) params.set("right_session_id", rightId);

    api(`/api/exercises/${encodeURIComponent(selectedId)}/progress?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res.comparison) {
          setLeftId(res.comparison.left_session.session_id);
          setRightId(res.comparison.right_session.session_id);
        }
      })
      .catch((err) => toast(err.message));

    return () => {
      active = false;
    };
  }, [selectedId, range, leftId, rightId]);

  if (!data) return <div className="loading-state">Loading exercise progress...</div>;

  const { exercise, summary, plateau, chart_series, full_history, comparison } = data;
  const meta = METRIC_META[metric] || METRIC_META.max_weight;
  const points = chart_series
    .filter((pt) => pt[meta.key] !== null && pt[meta.key] !== undefined)
    .map((pt) => ({
      label: fmtShort(pt.date),
      value: pt[meta.key],
      isPR: pt.is_pr,
      subLabel: pt.routine_name,
    }));

  const formatDiff = (val, unit = "") => {
    if (val === null || val === undefined) return "—";
    const sign = val > 0 ? "+" : "";
    return `${sign}${val}${unit ? ` ${unit}` : ""}`;
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exercise Progress &amp; Compare</h1>
          <p className="page-subtitle">
            Isolate one lift over time and compare any two past sessions set by set.
          </p>
        </div>
        <select
          className="select"
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setLeftId("");
            setRightId("");
          }}
          style={{ minWidth: 230 }}
        >
          {exercises.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({e.log_count} logs)
            </option>
          ))}
        </select>
      </div>

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">Best Weight</div>
          <div className="stat-value num">{summary.best_weight} kg</div>
          <div className="stat-sub">
            {exercise.muscle_group} · {exercise.equipment}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Best Est. 1RM</div>
          <div className="stat-value num">{summary.best_e1rm} kg</div>
          <div className="stat-sub">Epley formula</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Relative Strength</div>
          <div className="stat-value num">
            {summary.best_relative_strength ? `${summary.best_relative_strength}×` : "—"}
          </div>
          <div className="stat-sub">Est. 1RM / bodyweight</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Change</div>
          <div
            className="stat-value num"
            style={{
              color:
                summary.overall_weight_gain > 0
                  ? "var(--positive)"
                  : summary.overall_weight_gain < 0
                  ? "var(--negative)"
                  : "var(--text)",
            }}
          >
            {summary.overall_weight_gain !== null
              ? `${summary.overall_weight_gain > 0 ? "+" : ""}${summary.overall_weight_gain} kg`
              : "—"}
          </div>
          <div className="stat-sub">{summary.sessions_logged} sessions logged</div>
        </div>
      </div>

      <div className={`callout ${plateau.detected ? "callout-warning" : "callout-positive"}`}>
        <span>{plateau.message}</span>
        {exercise.cues && <span className="card-meta">Cue: {exercise.cues}</span>}
      </div>

      <div className="card stack-md">
        <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div className="segmented">
            {Object.entries(METRIC_META).map(([k, m]) => (
              <button
                key={k}
                type="button"
                className={metric === k ? "active" : ""}
                onClick={() => setMetric(k)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="segmented">
            {["1M", "3M", "6M", "ALL"].map((r) => (
              <button
                key={r}
                type="button"
                className={range === r ? "active" : ""}
                onClick={() => setRange(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <LineChart
          points={points}
          unit={meta.unit}
          height={230}
          emptyText="No sessions logged for this exercise in the selected timeframe."
        />
      </div>

      <div className="card stack-md">
        <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div>
            <h2 className="card-title">Session-to-Session Comparison</h2>
            <span className="card-meta">Side-by-side working set diff</span>
          </div>
          {full_history.length >= 2 && (
            <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
              <select
                className="select"
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
              >
                {full_history.map((h) => (
                  <option key={h.session_id} value={h.session_id}>
                    {fmtFull(h.date)} · {h.max_weight} kg
                  </option>
                ))}
              </select>
              <span className="card-meta">vs.</span>
              <select
                className="select"
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
              >
                {full_history.map((h) => (
                  <option key={h.session_id} value={h.session_id}>
                    {fmtFull(h.date)} · {h.max_weight} kg
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {!comparison ? (
          <p className="card-meta" style={{ margin: 0 }}>
            Log at least 1 session for this exercise to inspect set comparisons.
          </p>
        ) : (
          <div className="stack-md">
            <div className="grid-3" style={{ gap: 10 }}>
              <div
                style={{
                  background: "var(--surface-subtle)",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <div className="card-meta">Top Weight Diff</div>
                <div
                  className="num"
                  style={{
                    fontWeight: 600,
                    fontSize: 16,
                    color: comparison.max_weight_diff >= 0 ? "var(--positive)" : "var(--negative)",
                  }}
                >
                  {formatDiff(comparison.max_weight_diff, "kg")}
                </div>
              </div>
              <div
                style={{
                  background: "var(--surface-subtle)",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <div className="card-meta">Est. 1RM Diff</div>
                <div
                  className="num"
                  style={{
                    fontWeight: 600,
                    fontSize: 16,
                    color: comparison.e1rm_diff >= 0 ? "var(--positive)" : "var(--negative)",
                  }}
                >
                  {formatDiff(comparison.e1rm_diff, "kg")}
                </div>
              </div>
              <div
                style={{
                  background: "var(--surface-subtle)",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <div className="card-meta">Volume Diff</div>
                <div
                  className="num"
                  style={{
                    fontWeight: 600,
                    fontSize: 16,
                    color: comparison.volume_diff >= 0 ? "var(--positive)" : "var(--negative)",
                  }}
                >
                  {formatDiff(comparison.volume_diff, "kg")}
                </div>
              </div>
            </div>

            <div className="table-wrap">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Set</th>
                    <th>Baseline ({fmtShort(comparison.left_session.date)})</th>
                    <th>Target ({fmtShort(comparison.right_session.date)})</th>
                    <th>Weight Diff</th>
                    <th>Reps Diff</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.set_diffs.map((row) => (
                    <tr key={row.set_number}>
                      <td className="num">Set {row.set_number}</td>
                      <td className="num">
                        {row.left ? `${row.left.weight} kg × ${row.left.reps}` : "—"}
                      </td>
                      <td className="num">
                        {row.right ? `${row.right.weight} kg × ${row.right.reps}` : "—"}
                      </td>
                      <td
                        className="num"
                        style={{
                          color:
                            row.weight_diff > 0
                              ? "var(--positive)"
                              : row.weight_diff < 0
                              ? "var(--negative)"
                              : "var(--text-muted)",
                        }}
                      >
                        {formatDiff(row.weight_diff, "kg")}
                      </td>
                      <td
                        className="num"
                        style={{
                          color:
                            row.reps_diff > 0
                              ? "var(--positive)"
                              : row.reps_diff < 0
                              ? "var(--negative)"
                              : "var(--text-muted)",
                        }}
                      >
                        {formatDiff(row.reps_diff, "reps")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
