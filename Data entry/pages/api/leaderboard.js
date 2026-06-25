import { kv } from "@vercel/kv";
import { validateLeaderboardEntry, cleanName } from "../../lib/scoring";

// Shared world leaderboard.
//
// We keep two structures:
//   - a sorted set `lb:scores` scored by adjKPH, for fast ranked reads
//   - a hash `lb:entries` mapping entryId -> full JSON entry, for the details
//
// GET  /api/leaderboard?limit=50   -> { entries: [...] } (highest adjKPH first)
// POST /api/leaderboard { entry }  -> { ok: true, rank }
//
// NOTE: This is honor-system. validateLeaderboardEntry rejects impossible
// values but cannot prevent a determined person from forging a plausible one.
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      let limit = parseInt(req.query.limit, 10) || DEFAULT_LIMIT;
      limit = Math.min(Math.max(limit, 1), MAX_LIMIT);

      // Highest score first. zrange with rev returns members; we stored the
      // member as the entryId, then fetch full entries from the hash.
      const ids = await kv.zrange("lb:scores", 0, limit - 1, { rev: true });
      if (!ids || ids.length === 0) return res.status(200).json({ entries: [] });

      const raw = await kv.hmget("lb:entries", ...ids);
      // hmget returns an object keyed by id; preserve ranked order from ids.
      const entries = ids
        .map((id) => (raw && raw[id]) || null)
        .filter(Boolean)
        .map((e) => (typeof e === "string" ? JSON.parse(e) : e));

      return res.status(200).json({ entries });
    }

    if (req.method === "POST") {
      const { entry } = req.body || {};
      const check = validateLeaderboardEntry(entry);
      if (!check.ok) return res.status(400).json({ error: check.reason });

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const stored = {
        id,
        name: cleanName(entry.name),
        adjKPH: Math.round(entry.adjKPH),
        grossKPH: Math.round(entry.grossKPH),
        errorRate: Number(entry.errorRate.toFixed(1)),
        activeSeconds: Math.round(entry.activeSeconds),
        band: entry.band,
        ts: Date.now(),
      };

      await kv.hset("lb:entries", { [id]: JSON.stringify(stored) });
      await kv.zadd("lb:scores", { score: stored.adjKPH, member: id });

      // Rank = count of entries with a strictly higher score, + 1.
      const higher = await kv.zcount("lb:scores", stored.adjKPH + 1, "+inf");
      return res.status(200).json({ ok: true, rank: higher + 1, entry: stored });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (err) {
    console.error("leaderboard api error", err);
    return res.status(500).json({ error: "Storage error. Check KV setup." });
  }
}
