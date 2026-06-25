import React, { useMemo } from "react";
import { C, MONO, SANS, fmtClock, fmtNum } from "./Simulator";

// A tiny inline sparkline of adjusted KPH over time (oldest → newest).
function Sparkline({ values, width = 260, height = 48, color = C.accent }) {
  if (!values || values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * (width - 4) + 2;
      const y = height - 4 - ((v - min) / span) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

const card = {
  background: C.panel,
  border: `1px solid ${C.line}`,
  borderRadius: 10,
  padding: "18px 20px",
};
const th = {
  fontSize: 11,
  color: C.inkFaint,
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  textAlign: "left",
  padding: "8px 10px",
  borderBottom: `1px solid ${C.line}`,
  whiteSpace: "nowrap",
};
const td = {
  padding: "9px 10px",
  fontSize: 13,
  borderBottom: `1px solid ${C.line}`,
  whiteSpace: "nowrap",
};

function bandColor(band) {
  return band === "Advanced" ? C.good : band === "Proficient" ? C.accent : C.inkDim;
}

export default function History({ runs, loading, error, onClear }) {
  // runs arrive newest-first from the API. Build oldest→newest series for trends.
  const chrono = useMemo(() => [...(runs || [])].reverse(), [runs]);
  const kphSeries = chrono.map((r) => r.adjKPH);

  const stats = useMemo(() => {
    if (!runs || runs.length === 0) return null;
    const best = runs.reduce((a, b) => (b.adjKPH > a.adjKPH ? b : a));
    const avgKPH = runs.reduce((s, r) => s + r.adjKPH, 0) / runs.length;
    const avgErr = runs.reduce((s, r) => s + r.errorRate, 0) / runs.length;
    const last = runs[0]; // newest
    return { best, avgKPH, avgErr, last, count: runs.length };
  }, [runs]);

  if (loading) {
    return <div style={{ color: C.inkDim, padding: "40px 0", textAlign: "center" }}>Loading your history…</div>;
  }
  if (error) {
    return (
      <div style={{ ...card, borderColor: C.bad, color: C.bad }}>
        Couldn't load history: {error}
      </div>
    );
  }
  if (!runs || runs.length === 0) {
    return (
      <div style={{ ...card, textAlign: "center", color: C.inkDim, padding: "40px 20px" }}>
        <div style={{ fontSize: 15, color: C.ink, marginBottom: 6 }}>No runs yet</div>
        Finish a practice session and it'll be saved here automatically — permanently, across every
        day and device you open this on.
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }}>
      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginBottom: 16 }}>
        <div style={card}>
          <div style={statLabel}>Best Adjusted KPH</div>
          <div style={{ ...statBig, color: C.accent }}>{fmtNum(stats.best.adjKPH, 0)}</div>
          <div style={statSub}>{stats.best.errorRate.toFixed(1)}% error · {stats.best.band}</div>
        </div>
        <div style={card}>
          <div style={statLabel}>Average Adjusted KPH</div>
          <div style={statBig}>{fmtNum(stats.avgKPH, 0)}</div>
          <div style={statSub}>over {stats.count} runs</div>
        </div>
        <div style={card}>
          <div style={statLabel}>Average Error Rate</div>
          <div style={statBig}>{stats.avgErr.toFixed(1)}%</div>
          <div style={statSub}>lower is better</div>
        </div>
        <div style={card}>
          <div style={statLabel}>Latest Run</div>
          <div style={statBig}>{fmtNum(stats.last.adjKPH, 0)}</div>
          <div style={statSub}>{stats.last.errorRate.toFixed(1)}% error</div>
        </div>
      </div>

      {/* Trend */}
      {kphSeries.length >= 2 && (
        <div style={{ ...card, marginBottom: 16 }}>
          <div style={statLabel}>Adjusted KPH over time (oldest → newest)</div>
          <div style={{ marginTop: 10 }}>
            <Sparkline values={kphSeries} width={Math.min(820, 60 + kphSeries.length * 24)} height={64} />
          </div>
        </div>
      )}

      {/* Full table */}
      <div style={{ ...card, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: SANS }}>
          <thead>
            <tr>
              <th style={th}>#</th>
              <th style={th}>When</th>
              <th style={th}>Adj KPH</th>
              <th style={th}>Gross KPH</th>
              <th style={th}>Error</th>
              <th style={th}>Words ✓/✗</th>
              <th style={th}>Time</th>
              <th style={th}>Band</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r, i) => (
              <tr key={r.ts ?? i}>
                <td style={{ ...td, color: C.inkFaint, fontFamily: MONO }}>{runs.length - i}</td>
                <td style={{ ...td, color: C.inkDim }}>
                  {r.ts ? new Date(r.ts).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                </td>
                <td style={{ ...td, fontFamily: MONO, color: C.accent, fontWeight: 700 }}>{fmtNum(r.adjKPH, 0)}</td>
                <td style={{ ...td, fontFamily: MONO, color: C.ink }}>{fmtNum(r.grossKPH, 0)}</td>
                <td style={{ ...td, fontFamily: MONO, color: r.errorRate > 5 ? C.bad : C.good }}>{r.errorRate.toFixed(1)}%</td>
                <td style={{ ...td, fontFamily: MONO, color: C.inkDim }}>
                  <span style={{ color: C.good }}>{r.correctWords}</span>
                  /<span style={{ color: C.bad }}>{r.incorrectWords}</span>
                </td>
                <td style={{ ...td, fontFamily: MONO, color: C.inkDim }}>{fmtClock(r.activeSeconds)}</td>
                <td style={{ ...td, color: bandColor(r.band), fontWeight: 600 }}>{r.band}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
        <button
          onClick={onClear}
          onMouseDown={(e) => e.preventDefault()}
          style={{
            background: "transparent", color: C.inkFaint, border: `1px solid ${C.line}`,
            borderRadius: 6, padding: "8px 14px", fontSize: 12.5, fontWeight: 600,
            cursor: "pointer", fontFamily: SANS,
          }}
        >
          Clear my history
        </button>
      </div>
    </div>
  );
}

const statLabel = {
  fontSize: 11, color: C.inkDim, fontWeight: 600, textTransform: "uppercase",
  letterSpacing: "0.05em", marginBottom: 6,
};
const statBig = {
  fontFamily: MONO, fontSize: 24, fontWeight: 700, color: C.ink,
  fontVariantNumeric: "tabular-nums", lineHeight: 1.1,
};
const statSub = { fontSize: 11.5, color: C.inkFaint, marginTop: 4 };
