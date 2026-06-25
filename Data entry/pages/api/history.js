import { kv } from "@vercel/kv";

// Private run history. Each user is identified by an opaque ID generated in
// their browser (not a login — just a random key that lives on their device).
// History is stored as a JSON list under `history:<userId>`.
//
// GET  /api/history?userId=abc        -> { runs: [...] }
// POST /api/history  { userId, run }  -> { ok: true, count }
//
// We cap stored runs per user so a single device can't grow unbounded.
const MAX_RUNS_PER_USER = 1000;

function isValidUserId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(id);
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const { userId } = req.query;
      if (!isValidUserId(userId))
        return res.status(400).json({ error: "Invalid userId." });
      const runs = (await kv.get(`history:${userId}`)) || [];
      return res.status(200).json({ runs });
    }

    if (req.method === "POST") {
      const { userId, run } = req.body || {};
      if (!isValidUserId(userId))
        return res.status(400).json({ error: "Invalid userId." });
      if (!run || typeof run !== "object")
        return res.status(400).json({ error: "Missing run data." });

      const runs = (await kv.get(`history:${userId}`)) || [];
      // Newest first; trim to the cap.
      const next = [run, ...runs].slice(0, MAX_RUNS_PER_USER);
      await kv.set(`history:${userId}`, next);
      return res.status(200).json({ ok: true, count: next.length });
    }

    if (req.method === "DELETE") {
      const { userId } = req.query;
      if (!isValidUserId(userId))
        return res.status(400).json({ error: "Invalid userId." });
      await kv.del(`history:${userId}`);
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (err) {
    console.error("history api error", err);
    return res.status(500).json({ error: "Storage error. Check KV setup." });
  }
}
