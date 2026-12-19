import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api, apiUrl, fmtPaceFromSec, fmtShort, todayISO } from "../api/client";
import { BarChart, LineChart } from "../components/Charts";

const RUN_TYPES = ["Easy", "Tempo", "Intervals", "Long Run", "Recovery", "Race"];

export function RunningView({ onRunChanged, toast }) {
  const [filterType, setFilterType] = useState("ALL");
  const [range, setRange] = useState("ALL");
  const [chartMetric, setChartMetric] = useState("distance_km");
  const [data, setData] = useState(null);

  const [date, setDate] = useState(todayISO());
  const [runType, setRunType] = useState("Easy");
  const [distKm, setDistKm] = useState("");
  const [mins, setMins] = useState("");
  const [secs, setSecs] = useState("0");
  const [elev, setElev] = useState("");
  const [avgHr, setAvgHr] = useState("");
  const [rpe, setRpe] = useState("");
  const [shoe, setShoe] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadRuns(rt = filterType, rng = range) {
    try {
      const res = await api(
        `/api/runs?run_type=${encodeURIComponent(rt)}&range=${encodeURIComponent(rng)}`
      );
      setData(res);
    } catch (err) {
      toast(err.message);
    }
  }

  useEffect(() => {
    loadRuns(filterType, range);
  }, [filterType, range]);

  const dVal = parseFloat(distKm);
  const totalSecPreview = (parseInt(mins || "0", 10) || 0) * 60 + (parseInt(secs || "0", 10) || 0);
  const livePace =
    Number.isFinite(dVal) && dVal > 0 && totalSecPreview > 0
      ? `Pace preview: ${fmtPaceFromSec(totalSecPreview / dVal)}`
      : "Pace preview: —";

  async function handleSubmit(e) {
    e.preventDefault();
    const d = parseFloat(distKm);
    const totalSec = (parseInt(mins || "0", 10) || 0) * 60 + (parseInt(secs || "0", 10) || 0);
    if (!Number.isFinite(d) || d <= 0.05) {
      toast("Enter a valid distance (> 0.05 km).");
      return;
    }
    if (totalSec < 10) {
      toast("Enter a run duration of at least 10 seconds.");
      return;
    }
    setSaving(true);
    try {
      const res = await api("/api/runs", {
        method: "POST",
        body: JSON.stringify({
          date,
          run_type: runType,
          distance_km: d,
          duration_seconds: totalSec,
          elevation_m: elev !== "" ? parseInt(elev, 10) : null,
          avg_hr: avgHr !== "" ? parseInt(avgHr, 10) : null,
          perceived_effort: rpe !== "" ? parseInt(rpe, 10) : null,
          shoe: shoe.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      setDistKm("");
      setMins("");
      setSecs("0");
      setElev("");
      setAvgHr("");
      setRpe("");
      setNotes("");
      if (res.prs && res.prs.length > 0) {
        toast(`Run logged! New PR: ${res.prs.map((p) => `${p.pr_type} (${p.value})`).join(", ")}`);
      } else {
        toast("Run logged");
      }
      await loadRuns();
      await onRunChanged?.();
    } catch (err) {
      toast(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRun(id) {
    try {
      await api(`/api/runs/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Run deleted");
      await loadRuns();
      await onRunChanged?.();
    } catch (err) {
      toast(err.message);
    }
  }

  if (!data) return <div className="loading-state">Loading running log...</div>;

  const {
    summary,
    weekly_mileage_trend,
    race_predictions,
    prediction_source,
    shoes,
    chart_series,
    runs,
  } = data;

  const chartPoints = chart_series.map((r) => {
    let val = r.distance_km;
    if (chartMetric === "pace_min_km") val = Math.round((r.pace_sec_per_km / 60) * 100) / 100;
    if (chartMetric === "speed_kmh") val = r.speed_kmh;
    return {
      label: fmtShort(r.date),
      value: val,
      subLabel: `${r.run_type} · ${r.distance_km} km @ ${r.pace_formatted}`,
    };
  });

  const chartUnit =
    chartMetric === "distance_km" ? "km" : chartMetric === "pace_min_km" ? "min/km" : "km/h";

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Running Log</h1>
          <p className="page-subtitle">
            Track mileage, pace progression, shoe wear, and predicted race times.
          </p>
        </div>
        <a href={apiUrl("/api/runs/export-csv")} className="btn btn-sm">
          Export Runs CSV
        </a>
      </div>

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">This Week</div>
          <div className="stat-value num">{summary.weekly_distance_km} km</div>
          <div className="stat-sub">{summary.running_streak_weeks} wk streak</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">This Month</div>
          <div className="stat-value num">{summary.monthly_distance_km} km</div>
          <div className="stat-sub">
            {summary.total_runs} total runs ({summary.total_distance_km} km)
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg / Best Pace</div>
          <div className="stat-value num" style={{ fontSize: 19 }}>
            {summary.avg_pace_formatted}
          </div>
          <div className="stat-sub">Best: {summary.best_pace_formatted}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Longest Run</div>
          <div className="stat-value num">{summary.longest_run_km} km</div>
          <div className="stat-sub">{summary.total_elevation_m} m total elevation</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card stack-md">
        <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
          <h2 className="card-title">Log a Run</h2>
          <span className="badge badge-accent num">{livePace}</span>
        </div>

        <div className="grid-4">
          <div className="stack-xs">
            <label className="card-meta">Date</label>
            <input
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Run Type</label>
            <select
              className="select"
              value={runType}
              onChange={(e) => setRunType(e.target.value)}
            >
              {RUN_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="stack-xs">
            <label className="card-meta">Distance (km)</label>
            <input
              type="number"
              step="0.01"
              min={0.1}
              max={300}
              className="input num"
              placeholder="5.0"
              value={distKm}
              onChange={(e) => setDistKm(e.target.value)}
              required
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Duration (min : sec)</label>
            <div className="row" style={{ gap: 6 }}>
              <input
                type="number"
                min={0}
                max={1440}
                className="input num"
                placeholder="25"
                value={mins}
                onChange={(e) => setMins(e.target.value)}
                style={{ width: "50%" }}
                required
              />
              <input
                type="number"
                min={0}
                max={59}
                className="input num"
                placeholder="00"
                value={secs}
                onChange={(e) => setSecs(e.target.value)}
                style={{ width: "50%" }}
              />
            </div>
          </div>
        </div>

        <div className="grid-4">
          <div className="stack-xs">
            <label className="card-meta">Elevation Gain (m)</label>
            <input
              type="number"
              min={0}
              max={10000}
              className="input num"
              placeholder="optional"
              value={elev}
              onChange={(e) => setElev(e.target.value)}
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Avg HR (bpm)</label>
            <input
              type="number"
              min={40}
              max={240}
              className="input num"
              placeholder="optional"
              value={avgHr}
              onChange={(e) => setAvgHr(e.target.value)}
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Effort (RPE 1–10)</label>
            <input
              type="number"
              min={1}
              max={10}
              className="input num"
              placeholder="1-10"
              value={rpe}
              onChange={(e) => setRpe(e.target.value)}
            />
          </div>
          <div className="stack-xs">
            <label className="card-meta">Running Shoe</label>
            <input
              type="text"
              className="input"
              placeholder="e.g., Pegasus 41"
              value={shoe}
              onChange={(e) => setShoe(e.target.value)}
            />
          </div>
        </div>

        <div className="row" style={{ flexWrap: "wrap", gap: 10 }}>
          <input
            type="text"
            className="input"
            placeholder="Route, weather, or splits notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ flex: "1 1 260px" }}
          />
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Run"}
          </button>
        </div>
      </form>

      <div className="grid-2">
        <div className="card stack-md">
          <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
            <h2 className="card-title">Pace &amp; Distance Trend</h2>
            <div className="segmented">
              {[
                ["distance_km", "Distance"],
                ["pace_min_km", "Pace"],
                ["speed_kmh", "Speed"],
              ].map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  className={chartMetric === m ? "active" : ""}
                  onClick={() => setChartMetric(m)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <LineChart
            points={chartPoints}
            unit={chartUnit}
            height={190}
            emptyText="Log runs to plot pace and distance trends."
          />
        </div>

        <div className="card stack-md">
          <div className="row-between">
            <h2 className="card-title">Weekly Mileage (8 Weeks)</h2>
            <span className="card-meta">km / week</span>
          </div>
          <BarChart
            bars={weekly_mileage_trend.map((w) => ({
              label: w.label,
              value: w.distance_km,
              sessions: w.runs,
            }))}
            unit="km"
            height={185}
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-md">
          <div className="row-between">
            <h2 className="card-title">Race Time Predictor</h2>
            <span className="card-meta">
              {prediction_source ? `Based on ${prediction_source}` : "Log a ≥2 km run"}
            </span>
          </div>
          {race_predictions.length === 0 ? (
            <p className="card-meta" style={{ margin: 0 }}>
              Log at least one run ≥ 2 km to estimate 5K, 10K, Half, and Marathon times.
            </p>
          ) : (
            <div className="grid-4" style={{ gap: 8 }}>
              {race_predictions.map((p) => (
                <div
                  key={p.distance_label}
                  style={{
                    background: "var(--surface-subtle)",
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <div className="card-meta">{p.distance_label}</div>
                  <div className="num" style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>
                    {p.predicted_time}
                  </div>
                  <div className="card-meta num" style={{ fontSize: 11 }}>
                    {p.predicted_pace}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card stack-md">
          <div className="row-between">
            <h2 className="card-title">Shoe Mileage</h2>
            <span className="card-meta">Replace around 600–800 km</span>
          </div>
          {shoes.length === 0 ? (
            <p className="card-meta" style={{ margin: 0 }}>
              Add a shoe name when logging a run to track wear.
            </p>
          ) : (
            <div className="stack-sm">
              {shoes.map((s) => (
                <div key={s.shoe} className="stack-xs">
                  <div className="row-between" style={{ fontSize: 12.5 }}>
                    <span style={{ fontWeight: 500 }}>{s.shoe}</span>
                    <span className="num card-meta">
                      {s.distance_km} km · {s.runs} runs
                    </span>
                  </div>
                  <div className="muscle-bar-track">
                    <div
                      className={`muscle-bar-fill ${s.wear_pct >= 85 ? "under" : "optimal"}`}
                      style={{ width: `${Math.min(100, Math.max(4, s.wear_pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card stack-md">
        <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
          <h2 className="card-title">Run History ({runs.length})</h2>
          <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
            <div className="segmented">
              {["ALL", ...RUN_TYPES].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={filterType === t ? "active" : ""}
                  onClick={() => setFilterType(t)}
                >
                  {t === "ALL" ? "All" : t}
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
        </div>

        {runs.length === 0 ? (
          <p className="card-meta" style={{ margin: 0 }}>
            No runs match the current filter.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Distance</th>
                  <th>Duration</th>
                  <th>Pace</th>
                  <th>HR / Shoe</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="num">{fmtShort(r.date)}</td>
                    <td>
                      <span className="badge">{r.run_type}</span>
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>
                      {r.distance_km} km
                    </td>
                    <td className="num">{r.duration_formatted}</td>
                    <td className="num">{r.pace_formatted}</td>
                    <td className="card-meta">
                      {r.avg_hr ? `${r.avg_hr} bpm` : ""}
                      {r.avg_hr && r.shoe ? " · " : ""}
                      {r.shoe || ""}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleDeleteRun(r.id)}
                        title="Delete run"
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
  );
}
