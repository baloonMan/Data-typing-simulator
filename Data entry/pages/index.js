import React, { useState, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { C, SANS, MONO } from "../components/Simulator";
import History from "../components/History";
import Leaderboard, { PostPrompt } from "../components/Leaderboard";

// The simulator reads window/matchMedia, so load it client-side only.
const Simulator = dynamic(() => import("../components/Simulator"), { ssr: false });

// A stable per-device user id. Generated once and kept in localStorage. This is
// NOT a login — it just lets the server keep your runs separate from a guest's.
// localStorage works fine here because we're a real deployed site, not the
// Claude artifact sandbox.
function useUserId() {
  const [userId, setUserId] = useState(null);
  useEffect(() => {
    try {
      let id = window.localStorage.getItem("de_user_id");
      if (!id) {
        id = "u_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
        window.localStorage.setItem("de_user_id", id);
      }
      setUserId(id);
    } catch {
      // localStorage blocked — fall back to an ephemeral id for this load.
      setUserId("u_ephemeral_" + Math.random().toString(36).slice(2));
    }
  }, []);
  return userId;
}

const TABS = [
  { key: "practice", label: "Practice" },
  { key: "history", label: "History" },
  { key: "leaderboard", label: "Leaderboard" },
];

export default function Home() {
  const userId = useUserId();
  const [tab, setTab] = useState("practice");

  // History state
  const [runs, setRuns] = useState([]);
  const [histLoading, setHistLoading] = useState(false);
  const [histError, setHistError] = useState(null);

  // Leaderboard state
  const [entries, setEntries] = useState([]);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbError, setLbError] = useState(null);

  // Post-prompt state (shown after a run completes)
  const [pendingRun, setPendingRun] = useState(null);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState(null);
  const [posted, setPosted] = useState(null);

  const loadHistory = useCallback(async () => {
    if (!userId) return;
    setHistLoading(true);
    setHistError(null);
    try {
      const res = await fetch(`/api/history?userId=${encodeURIComponent(userId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setRuns(data.runs || []);
    } catch (e) {
      setHistError(e.message);
    } finally {
      setHistLoading(false);
    }
  }, [userId]);

  const loadLeaderboard = useCallback(async () => {
    setLbLoading(true);
    setLbError(null);
    try {
      const res = await fetch(`/api/leaderboard?limit=100`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setEntries(data.entries || []);
    } catch (e) {
      setLbError(e.message);
    } finally {
      setLbLoading(false);
    }
  }, []);

  // Load data when entering a tab.
  useEffect(() => {
    if (tab === "history") loadHistory();
    if (tab === "leaderboard") loadLeaderboard();
  }, [tab, loadHistory, loadLeaderboard]);

  // Called by the simulator when a session finishes (real attempt only).
  const handleComplete = useCallback(
    async (result) => {
      // Build a compact, storable run record (drop the bulky perField array).
      const run = {
        ts: Date.now(),
        adjKPH: Math.round(result.adjKPH),
        grossKPH: Math.round(result.grossKPH),
        grossKPM: Math.round(result.grossKPM),
        errorRate: Number(result.errorRate.toFixed(2)),
        grossKeystrokes: result.grossKeystrokes,
        correctKeystrokes: result.correctKeystrokes,
        grossWords: result.grossWords,
        correctWords: result.correctWords,
        incorrectWords: result.incorrectWords,
        activeSeconds: Math.round(result.activeSeconds),
        band: result.band,
        composite: Number(result.composite.toFixed(2)),
      };

      // Offer leaderboard posting for this run.
      setPendingRun(run);
      setPosted(null);
      setPostError(null);

      // Save to private history immediately (fire and forget, then refresh).
      if (!userId) return;
      try {
        await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, run }),
        });
        // Optimistically prepend so History is instantly up to date.
        setRuns((prev) => [run, ...prev]);
      } catch {
        // If save fails, History tab will show whatever loaded; not fatal.
      }
    },
    [userId]
  );

  const postToBoard = useCallback(
    async (name) => {
      if (!pendingRun) return;
      setPosting(true);
      setPostError(null);
      try {
        const entry = {
          name,
          adjKPH: pendingRun.adjKPH,
          grossKPH: pendingRun.grossKPH,
          errorRate: pendingRun.errorRate,
          activeSeconds: pendingRun.activeSeconds,
          band: pendingRun.band,
        };
        const res = await fetch("/api/leaderboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entry }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Post failed");
        setPosted({ rank: data.rank });
        loadLeaderboard(); // refresh board in background
      } catch (e) {
        setPostError(e.message);
      } finally {
        setPosting(false);
      }
    },
    [pendingRun, loadLeaderboard]
  );

  const clearHistory = useCallback(async () => {
    if (!userId) return;
    if (!window.confirm("Permanently delete all your saved runs? This can't be undone.")) return;
    try {
      await fetch(`/api/history?userId=${encodeURIComponent(userId)}`, { method: "DELETE" });
      setRuns([]);
    } catch {
      /* ignore */
    }
  }, [userId]);

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.ink, fontFamily: SANS }}>
      {/* Top bar with tabs */}
      <header style={{
        borderBottom: `1px solid ${C.line}`, padding: "0 18px",
        position: "sticky", top: 0, background: C.bg, zIndex: 10,
      }}>
        <div style={{ maxWidth: 880, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 56 }}>
          <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: "0.02em", color: C.ink }}>
            Data Entry <span style={{ color: C.accent }}>Trainer</span>
          </div>
          <nav style={{ display: "flex", gap: 4 }}>
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                onMouseDown={(e) => e.preventDefault()}
                style={{
                  background: "transparent",
                  color: tab === t.key ? C.accent : C.inkDim,
                  border: "none",
                  borderBottom: `2px solid ${tab === t.key ? C.accent : "transparent"}`,
                  padding: "18px 12px", fontSize: 13.5, fontWeight: 600,
                  cursor: "pointer", fontFamily: SANS,
                }}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main style={{ padding: "28px 18px 56px" }}>
        {tab === "practice" && (
          <div>
            {pendingRun && (
              <div style={{ maxWidth: 880, margin: "0 auto" }}>
                <PostPrompt
                  result={pendingRun}
                  onPost={postToBoard}
                  onDismiss={() => setPendingRun(null)}
                  posting={posting}
                  postError={postError}
                  posted={posted}
                />
              </div>
            )}
            <Simulator onComplete={handleComplete} />
          </div>
        )}
        {tab === "history" && (
          <History runs={runs} loading={histLoading} error={histError} onClear={clearHistory} />
        )}
        {tab === "leaderboard" && (
          <Leaderboard entries={entries} loading={lbLoading} error={lbError} onRefresh={loadLeaderboard} />
        )}
      </main>

      <footer style={{
        maxWidth: 880, margin: "0 auto", padding: "0 18px 32px",
        color: C.inkFaint, fontSize: 11.5, lineHeight: 1.5,
      }}>
        Practice tool modeled on the SHL Data Entry Alphanumeric Split Screen assessment. Not
        affiliated with SHL. Your history is private to this device's ID; the leaderboard is shared
        and honor-system.
      </footer>
    </div>
  );
}
