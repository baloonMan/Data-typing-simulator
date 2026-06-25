import React, { useState } from "react";
import { C, MONO, SANS, fmtClock, fmtNum } from "./Simulator";

const card = {
  background: C.panel,
  border: `1px solid ${C.line}`,
  borderRadius: 10,
  padding: "18px 20px",
};
const th = {
  fontSize: 11, color: C.inkFaint, fontWeight: 600, textTransform: "uppercase",
  letterSpacing: "0.05em", textAlign: "left", padding: "8px 10px",
  borderBottom: `1px solid ${C.line}`, whiteSpace: "nowrap",
};
const td = {
  padding: "10px 10px", fontSize: 13.5, borderBottom: `1px solid ${C.line}`,
  whiteSpace: "nowrap",
};
function bandColor(band) {
  return band === "Advanced" ? C.good : band === "Proficient" ? C.accent : C.inkDim;
}
function medal(rank) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return null;
}

export default function Leaderboard({ entries, loading, error, onRefresh }) {
  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }}>
      <div style={{ ...noteBox, marginBottom: 16 }}>
        This is an open, honor-system board — anyone with this link can post. Impossible scores are
        rejected, but it isn't tamper-proof and isn't proctored. Treat it as friendly motivation,
        not an official ranking.
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 13, color: C.inkDim }}>
          Ranked by accuracy-adjusted keystrokes per hour.
        </div>
        <button
          onClick={onRefresh}
          onMouseDown={(e) => e.preventDefault()}
          style={{
            background: "transparent", color: C.inkDim, border: `1px solid ${C.line}`,
            borderRadius: 6, padding: "6px 12px", fontSize: 12.5, fontWeight: 600,
            cursor: "pointer", fontFamily: SANS,
          }}
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div style={{ color: C.inkDim, padding: "40px 0", textAlign: "center" }}>Loading the board…</div>
      ) : error ? (
        <div style={{ ...card, borderColor: C.bad, color: C.bad }}>Couldn't load leaderboard: {error}</div>
      ) : !entries || entries.length === 0 ? (
        <div style={{ ...card, textAlign: "center", color: C.inkDim, padding: "40px 20px" }}>
          <div style={{ fontSize: 15, color: C.ink, marginBottom: 6 }}>No scores posted yet</div>
          Finish a run and choose "Post to leaderboard" to be the first.
        </div>
      ) : (
        <div style={{ ...card, padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: SANS }}>
            <thead>
              <tr>
                <th style={th}>Rank</th>
                <th style={th}>Name</th>
                <th style={th}>Adj KPH</th>
                <th style={th}>Gross KPH</th>
                <th style={th}>Error</th>
                <th style={th}>Time</th>
                <th style={th}>Band</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => {
                const rank = i + 1;
                return (
                  <tr key={e.id ?? i} style={rank <= 3 ? { background: "rgba(224,179,65,0.05)" } : undefined}>
                    <td style={{ ...td, fontFamily: MONO, color: C.inkDim, fontWeight: 700 }}>
                      {medal(rank) || rank}
                    </td>
                    <td style={{ ...td, color: C.ink, fontWeight: 600 }}>{e.name}</td>
                    <td style={{ ...td, fontFamily: MONO, color: C.accent, fontWeight: 700 }}>{fmtNum(e.adjKPH, 0)}</td>
                    <td style={{ ...td, fontFamily: MONO, color: C.ink }}>{fmtNum(e.grossKPH, 0)}</td>
                    <td style={{ ...td, fontFamily: MONO, color: e.errorRate > 5 ? C.bad : C.good }}>{e.errorRate.toFixed(1)}%</td>
                    <td style={{ ...td, fontFamily: MONO, color: C.inkDim }}>{fmtClock(e.activeSeconds)}</td>
                    <td style={{ ...td, color: bandColor(e.band), fontWeight: 600 }}>{e.band}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// A small modal-ish prompt to post a finished run to the board, shown by the
// parent after a session completes.
export function PostPrompt({ result, onPost, onDismiss, posting, postError, posted }) {
  const [name, setName] = useState("");

  if (posted) {
    return (
      <div style={{ ...card, borderColor: "rgba(91,201,138,0.45)", background: "rgba(91,201,138,0.08)", marginBottom: 16 }}>
        <div style={{ color: C.good, fontWeight: 700, fontSize: 14 }}>
          Posted to the leaderboard{posted.rank ? ` — rank #${posted.rank}` : ""}.
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...card, borderColor: "rgba(224,179,65,0.4)", marginBottom: 16 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: C.ink, marginBottom: 4 }}>
        Post this run to the world leaderboard?
      </div>
      <div style={{ fontSize: 12.5, color: C.inkDim, marginBottom: 12 }}>
        {fmtNum(result.adjKPH, 0)} adjusted KPH · {result.errorRate.toFixed(1)}% error · {result.band}.
        Optional — your private history is already saved.
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Display name"
          maxLength={24}
          autoComplete="off"
          spellCheck={false}
          style={{
            flex: "1 1 180px", minWidth: 0, background: C.bg, color: C.ink,
            border: `1px solid ${C.line}`, borderRadius: 6, padding: "9px 11px",
            fontSize: 14, fontFamily: SANS, outline: "none",
          }}
          onFocus={(e) => { e.target.style.borderColor = C.focusRing; e.target.style.boxShadow = "0 0 0 3px rgba(224,179,65,0.25)"; }}
          onBlur={(e) => { e.target.style.borderColor = C.line; e.target.style.boxShadow = "none"; }}
        />
        <button
          disabled={posting || name.trim().length === 0}
          onClick={() => onPost(name.trim())}
          onMouseDown={(e) => e.preventDefault()}
          style={{
            background: name.trim().length === 0 ? C.line : C.accent,
            color: name.trim().length === 0 ? C.inkFaint : "#1a1306",
            border: "none", borderRadius: 6, padding: "9px 18px", fontSize: 14,
            fontWeight: 700, cursor: name.trim().length === 0 ? "default" : "pointer",
            fontFamily: SANS,
          }}
        >
          {posting ? "Posting…" : "Post score"}
        </button>
        <button
          onClick={onDismiss}
          onMouseDown={(e) => e.preventDefault()}
          style={{
            background: "transparent", color: C.inkDim, border: `1px solid ${C.line}`,
            borderRadius: 6, padding: "9px 14px", fontSize: 14, fontWeight: 600,
            cursor: "pointer", fontFamily: SANS,
          }}
        >
          No thanks
        </button>
      </div>
      {postError && <div style={{ color: C.bad, fontSize: 12.5, marginTop: 8 }}>{postError}</div>}
    </div>
  );
}

const noteBox = {
  background: "rgba(127,214,194,0.06)", border: `1px solid rgba(127,214,194,0.25)`,
  borderRadius: 8, padding: "12px 14px", color: C.inkDim, fontSize: 12.5, lineHeight: 1.55,
};
