import React, { useState } from "react";

export function LineChart({
  points = [],
  secondaryPoints = null,
  secondaryLabel = "Trend",
  unit = "",
  height = 200,
  emptyText = "No data yet.",
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!points || points.length === 0) {
    return (
      <div className="loading-state" style={{ padding: "28px 0" }}>
        {emptyText}
      </div>
    );
  }

  const w = 640;
  const h = height;
  const padL = 46;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const allVals = [...points.map((p) => p.value)];
  if (secondaryPoints) {
    for (const sp of secondaryPoints) {
      if (sp.value !== null && sp.value !== undefined) allVals.push(sp.value);
    }
  }
  let minV = Math.min(...allVals);
  let maxV = Math.max(...allVals);
  if (minV === maxV) {
    minV = Math.max(0, minV - 5);
    maxV = maxV + 5;
  } else {
    const pad = (maxV - minV) * 0.14;
    minV = Math.max(0, minV - pad);
    maxV = maxV + pad;
  }

  const xPos = (idx) =>
    points.length === 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW;
  const yPos = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xPos(i).toFixed(1)},${yPos(p.value).toFixed(1)}`)
    .join(" ");

  let secD = "";
  if (secondaryPoints && secondaryPoints.length === points.length) {
    secD = secondaryPoints
      .map((p, i) => `${i === 0 ? "M" : "L"}${xPos(i).toFixed(1)},${yPos(p.value).toFixed(1)}`)
      .join(" ");
  }

  const ticks = [0, 0.5, 1].map((t) => {
    const val = minV + t * (maxV - minV);
    return { val: Math.round(val * 10) / 10, y: yPos(val) };
  });

  const step = Math.max(1, Math.ceil(points.length / 6));
  const hoverPt = hoverIdx !== null ? points[hoverIdx] : null;
  const hoverSec = hoverIdx !== null && secondaryPoints ? secondaryPoints[hoverIdx] : null;

  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {ticks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              y1={t.y}
              x2={w - padR}
              y2={t.y}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <text
              x={padL - 8}
              y={t.y + 4}
              textAnchor="end"
              fill="var(--text-muted)"
              fontSize="11"
            >
              {t.val}
            </text>
          </g>
        ))}

        {points.map((p, i) =>
          i % step === 0 || i === points.length - 1 ? (
            <text
              key={i}
              x={xPos(i)}
              y={h - 6}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="11"
            >
              {p.label}
            </text>
          ) : null
        )}

        {secD ? (
          <path
            d={secD}
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        ) : null}

        <path
          d={pathD}
          fill="none"
          stroke="var(--accent-line)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => {
          const cx = xPos(i);
          const cy = yPos(p.value);
          return (
            <g
              key={i}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <circle
                cx={cx}
                cy={cy}
                r={p.isPR ? 5.5 : 3.5}
                fill={p.isPR ? "var(--positive)" : "var(--surface)"}
                stroke={p.isPR ? "var(--surface)" : "var(--accent-line)"}
                strokeWidth="2"
              />
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
            </g>
          );
        })}
      </svg>

      {hoverPt && (
        <div
          className="chart-tooltip-box"
          style={{
            position: "absolute",
            left: `min(calc(${(xPos(hoverIdx) / w) * 100}% + 10px), calc(100% - 170px))`,
            top: `${Math.max(4, yPos(hoverPt.value) - 36)}px`,
          }}
        >
          <div style={{ fontWeight: 600 }}>
            {hoverPt.label}: {hoverPt.value} {unit}
            {hoverPt.isPR ? " (PR)" : ""}
          </div>
          {hoverSec && (
            <div style={{ opacity: 0.85 }}>
              {secondaryLabel}: {hoverSec.value} {unit}
            </div>
          )}
          {hoverPt.subLabel && <div style={{ opacity: 0.8 }}>{hoverPt.subLabel}</div>}
        </div>
      )}
    </div>
  );
}

export function BarChart({ bars = [], height = 150, unit = "kg" }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!bars || bars.length === 0) {
    return (
      <div className="loading-state" style={{ padding: "20px 0" }}>
        No weekly load yet.
      </div>
    );
  }

  const w = 440;
  const h = height;
  const padL = 12;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = Math.max(100, ...bars.map((b) => b.value));
  const bw = plotW / bars.length;

  const hoverBar = hoverIdx !== null ? bars[hoverIdx] : null;

  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {bars.map((b, i) => {
          const bh = Math.max(3, (b.value / maxVal) * plotH);
          const x = padL + i * bw + bw * 0.22;
          const rw = bw * 0.56;
          const y = padT + plotH - bh;
          return (
            <g
              key={i}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <rect
                x={x}
                y={y}
                width={rw}
                height={bh}
                rx="3"
                fill={b.value > 0 ? "var(--accent)" : "var(--heat-0)"}
                opacity={i === bars.length - 1 ? 1 : 0.72}
              />
              <text
                x={x + rw / 2}
                y={h - 6}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="10.5"
              >
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoverBar && (
        <div
          className="chart-tooltip-box"
          style={{
            position: "absolute",
            right: "8px",
            top: "6px",
          }}
        >
          <strong>{hoverBar.label}</strong>: {Number(hoverBar.value).toLocaleString()} {unit}
          {hoverBar.sessions !== undefined ? ` (${hoverBar.sessions} sessions)` : ""}
        </div>
      )}
    </div>
  );
}
