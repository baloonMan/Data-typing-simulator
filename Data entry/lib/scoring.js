// Shared between the browser and the serverless API so that score validation
// uses one source of truth. Keep this dependency-free (no React, no Node-only
// APIs) so it imports cleanly on both sides.

export const TOTAL_TIME = 300; // seconds, full session budget

// Sanity caps for leaderboard submissions. These do NOT make the board
// tamper-proof (a determined person can still forge a request from the
// console) — they only reject physically implausible values so the board
// isn't trivially polluted by a "9,999,999 KPH" joke entry.
export const CAPS = {
  // World-class data entry tops out well under 20k gross KPH. Anything above
  // this for a 5-minute transcription test is not a human result.
  maxKPH: 20000,
  minKPH: 100,
  maxErrorRate: 100,
  minActiveSeconds: 5, // a sub-5s "session" is not a real attempt
  maxActiveSeconds: TOTAL_TIME + 5, // small grace for rounding
  maxNameLength: 24,
};

// Returns { ok: true } or { ok: false, reason } for a leaderboard payload.
export function validateLeaderboardEntry(e) {
  if (!e || typeof e !== "object") return { ok: false, reason: "Malformed entry." };
  const { name, adjKPH, grossKPH, errorRate, activeSeconds, band } = e;

  if (typeof name !== "string" || name.trim().length === 0)
    return { ok: false, reason: "A display name is required." };
  if (name.length > CAPS.maxNameLength)
    return { ok: false, reason: "Display name is too long." };

  for (const [k, v] of Object.entries({ adjKPH, grossKPH, errorRate, activeSeconds })) {
    if (typeof v !== "number" || !isFinite(v))
      return { ok: false, reason: `Invalid ${k}.` };
  }

  if (adjKPH > CAPS.maxKPH || grossKPH > CAPS.maxKPH)
    return { ok: false, reason: "Score exceeds the plausible ceiling and was rejected." };
  if (adjKPH < CAPS.minKPH)
    return { ok: false, reason: "Score is too low to post." };
  if (adjKPH > grossKPH)
    return { ok: false, reason: "Adjusted KPH cannot exceed gross KPH." };
  if (errorRate < 0 || errorRate > CAPS.maxErrorRate)
    return { ok: false, reason: "Error rate is out of range." };
  if (activeSeconds < CAPS.minActiveSeconds || activeSeconds > CAPS.maxActiveSeconds)
    return { ok: false, reason: "Active time is out of range." };

  const bands = ["Developing", "Proficient", "Advanced"];
  if (!bands.includes(band))
    return { ok: false, reason: "Unknown proficiency band." };

  return { ok: true };
}

// Sanitize a display name before storing/showing it.
export function cleanName(name) {
  return String(name)
    .replace(/[<>]/g, "") // strip angle brackets to avoid markup injection
    .trim()
    .slice(0, CAPS.maxNameLength);
}
