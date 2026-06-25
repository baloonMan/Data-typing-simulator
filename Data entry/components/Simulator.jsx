import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";

/* =========================================================================
   SHL Data Entry Alphanumeric Split Screen — Practice Simulator
   Single-file React artifact. No storage APIs, no <form> tags, no network.
   ========================================================================= */

/* ---------------------------- Data pools ------------------------------- */
const FIRST_NAMES = [
  "Lorren", "Marcus", "Priya", "Dwayne", "Carmen", "Elliot", "Sofia", "Raj",
  "Tamara", "Vincent", "Noelle", "Hassan", "Bianca", "Quentin", "Delia",
  "Omar", "Felicity", "Garrett", "Imani", "Sergei", "Yolanda", "Theo",
  "Renata", "Khalil", "Whitney", "Damon", "Ingrid", "Marco", "Latoya", "Bjorn",
];
const LAST_NAMES = [
  "Singleton", "Vasquez", "Okafor", "Pemberton", "Larkin", "Castellano",
  "Drummond", "Mehta", "Calloway", "Brzezinski", "Hutchins", "Aldridge",
  "Yamamoto", "Forsythe", "Granger", "Delacroix", "Whitfield", "Nakamura",
  "Esposito", "Underwood", "Kowalski", "Sandoval", "Thornbury", "Achebe",
  "Lindqvist", "Marchetti", "Steadman", "Villarreal", "Ashby", "Donnelly",
];
const STREETS = [
  "North Wilson Street", "Maple Crest Avenue", "Old Quarry Road",
  "Sycamore Lane", "West Berkshire Drive", "Industrial Parkway",
  "Hollowbrook Court", "Granite Ridge Way", "East Templeton Boulevard",
  "Cobblestone Terrace", "Briarwood Circle", "South Meridian Street",
  "Ravenscroft Road", "Kestrel Hollow Drive", "Ashfield Lane",
  "Highgate Crossing", "Pinnacle View Court", "Linden Park Avenue",
  "Westmoreland Street", "Copperfield Trail",
];
const CITIES = [
  "Decatur", "Springfield", "Alameda", "Worcester", "Bellingham", "Lakeworth",
  "Davenport", "Kingsport", "Galveston", "Pawtucket", "Hattiesburg",
  "Cedar Rapids", "Yonkers", "Norwalk", "Spokane", "Tuscaloosa", "Manchester",
  "Bridgeport", "Escondido", "Coraopolis",
];
const STATES = [
  "GA", "IL", "CA", "MA", "WA", "FL", "IA", "TN", "TX", "RI", "MS", "NY",
  "CT", "PA", "OH", "AL", "NH", "NC", "MI", "OR", "AZ", "CO", "MD", "VA",
];

/* ------------------------- Random utilities ---------------------------- */
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGIT = "0123456789";
const ALNUM_UP = UPPER + DIGIT;

function randChars(set, len) {
  let s = "";
  for (let i = 0; i < len; i++) s += set[rand(set.length)];
  return s;
}
// Mixes upper, lower, and digits with frequent case-switching — the hard style.
function caseSwitchString(len) {
  let s = "";
  for (let i = 0; i < len; i++) {
    const r = rand(3);
    if (r === 0) s += UPPER[rand(UPPER.length)];
    else if (r === 1) s += LOWER[rand(LOWER.length)];
    else s += DIGIT[rand(DIGIT.length)];
  }
  return s;
}

/* --------------------- Field-value generators -------------------------- */
function genInvoice() {
  const len = 9 + rand(4); // 9–12 digits
  let s = String(1 + rand(9));
  for (let i = 1; i < len; i++) s += rand(10);
  return s;
}
function genZip() {
  let s = "";
  for (let i = 0; i < 5; i++) s += rand(10);
  return s;
}
function genDate() {
  const mm = String(1 + rand(12)).padStart(2, "0");
  const dd = String(1 + rand(28)).padStart(2, "0");
  const yyyy = String(1998 + rand(29));
  return `${mm}/${dd}/${yyyy}`;
}
function genAmount() {
  const dollars = 1 + rand(9000);
  const cents = String(rand(100)).padStart(2, "0");
  return `${dollars}.${cents}`;
}
// Product code, e.g. TG18560C — uppercase letters + digits, trailing letter.
function genProduct() {
  return (
    randChars(UPPER, 2) +
    randChars(DIGIT, 4 + rand(2)) +
    randChars(UPPER, 1)
  );
}
// Billing code — hyphenated, e.g. ACT-2026-789ABC or TQ-4812-XZ.
function genBilling() {
  const style = rand(3);
  if (style === 0) {
    return `${randChars(UPPER, 3)}-${2020 + rand(12)}-${randChars(DIGIT, 3)}${randChars(UPPER, 3)}`;
  }
  if (style === 1) {
    return `${randChars(UPPER, 2)}-${randChars(DIGIT, 4)}-${randChars(UPPER, 2)}`;
  }
  return `${randChars(ALNUM_UP, 4)}-${caseSwitchString(4)}-${randChars(DIGIT, 3)}`;
}
// Tracking — one long unbroken alphanumeric string with case-switching.
function genTracking() {
  const style = rand(2);
  if (style === 0) {
    // UPS-like: 1Z + 6 + 2 + 2 + 6 digits, with a lowercase wrinkle injected.
    let base =
      "1Z" + randChars(ALNUM_UP, 6) + randChars(DIGIT, 2) + randChars(ALNUM_UP, 2) + randChars(DIGIT, 6);
    // inject 1–2 lowercase letters to force case-switching mid-string
    const arr = base.split("");
    const flips = 1 + rand(2);
    for (let i = 0; i < flips; i++) {
      const p = 2 + rand(arr.length - 2);
      if (/[A-Z]/.test(arr[p])) arr[p] = arr[p].toLowerCase();
    }
    return arr.join("");
  }
  // Mixed long string, 16–20 chars, aggressive case-switching.
  return caseSwitchString(16 + rand(5));
}

/* --------------------------- Field schema ------------------------------ */
// order defines Tab order (top-to-bottom, left column then right column).
const FIELDS = [
  { key: "invoice", label: "Invoice#", gen: genInvoice, mono: true },
  { key: "date", label: "Date", gen: genDate, mono: true },
  { key: "lastName", label: "Last Name", gen: () => pick(LAST_NAMES), mono: false },
  { key: "firstName", label: "First Name", gen: () => pick(FIRST_NAMES), mono: false },
  {
    key: "street",
    label: "Street Address",
    gen: () => `${100 + rand(9900)} ${pick(STREETS)}`,
    mono: false,
  },
  { key: "city", label: "City", gen: () => pick(CITIES), mono: false },
  { key: "state", label: "State", gen: () => pick(STATES), mono: true },
  { key: "zip", label: "Zip Code", gen: genZip, mono: true },
  { key: "product", label: "Product", gen: genProduct, mono: true },
  { key: "billing", label: "Billing Code", gen: genBilling, mono: true },
  { key: "tracking", label: "Tracking #", gen: genTracking, mono: true },
  { key: "amount", label: "Amount", gen: genAmount, mono: true },
];

function genRecord() {
  const rec = {};
  FIELDS.forEach((f) => (rec[f.key] = f.gen()));
  return rec;
}
function genSession(n = 20) {
  return Array.from({ length: n }, genRecord);
}

/* --------------------------- Scoring math ------------------------------ */
// Character-level correctness via longest-common-prefix-style alignment:
// we count correct characters position-by-position against the source, which
// matches how raw transcription accuracy behaves (a slip propagates).
function charCompare(entered, source) {
  let correct = 0;
  const n = Math.max(entered.length, source.length);
  for (let i = 0; i < n; i++) {
    if (entered[i] !== undefined && entered[i] === source[i]) correct++;
  }
  return { typed: entered.length, correct };
}

function scoreSession(records, answers, activeSeconds) {
  let grossKeystrokes = 0;
  let correctKeystrokes = 0;
  let sourceCharsAttempted = 0; // total chars in the source values of attempted fields
  let grossWords = 0;
  let correctWords = 0;
  const perField = []; // {recordIndex, key, source, entered, ok}

  answers.forEach((ans, ri) => {
    if (!ans) return;
    const src = records[ri];
    FIELDS.forEach((f) => {
      const entered = ans[f.key] ?? "";
      if (entered.length === 0) return; // untouched fields don't count
      const { typed, correct } = charCompare(entered, src[f.key]);
      grossKeystrokes += typed;
      correctKeystrokes += correct;
      sourceCharsAttempted += src[f.key].length;
      grossWords += 1; // one "word" per attempted field
      const ok = entered === src[f.key];
      if (ok) correctWords += 1;
      perField.push({ recordIndex: ri, key: f.key, label: f.label, source: src[f.key], entered, ok });
    });
  });

  const incorrectWords = grossWords - correctWords;
  const errorRate = grossKeystrokes > 0 ? ((grossKeystrokes - correctKeystrokes) / grossKeystrokes) * 100 : 0;
  const safeSecs = Math.max(activeSeconds, 1);
  const grossKPH = (grossKeystrokes / safeSecs) * 3600;
  const grossKPM = (grossKeystrokes / safeSecs) * 60;
  const adjKPH = (correctKeystrokes / safeSecs) * 3600;

  // Proficiency band + composite score calibrated to the SHL example:
  // ~6,800 gross KPH / ~6,500 adj KPH / ~5% error → "Proficient" (~3.0).
  let band, composite;
  if (adjKPH < 4500) {
    band = "Developing";
    composite = 1.0 + (adjKPH / 4500) * 1.5; // 1.0–2.5
  } else if (adjKPH < 8000) {
    band = "Proficient";
    composite = 2.5 + ((adjKPH - 4500) / 3500) * 1.0; // 2.5–3.5
  } else {
    band = "Advanced";
    composite = Math.min(4.2, 3.5 + ((adjKPH - 8000) / 4000) * 0.7);
  }
  // Error penalty nudges the composite down for sloppy runs.
  composite = Math.max(1.0, composite - errorRate * 0.03);

  return {
    grossKeystrokes,
    correctKeystrokes,
    incorrectKeystrokes: grossKeystrokes - correctKeystrokes,
    sourceCharsAttempted,
    grossKPH,
    grossKPM,
    adjKPH,
    errorRate,
    grossWords,
    correctWords,
    incorrectWords,
    activeSeconds: safeSecs,
    band,
    composite,
    perField,
  };
}

/* ----------------------------- Helpers --------------------------------- */
const TOTAL_TIME = 300; // seconds
export const fmtClock = (s) => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
};
export const fmtNum = (n, d = 1) =>
  Number(n).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });

const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =============================== Styles ================================= */
export const C = {
  bg: "#11141a",
  panel: "#1a1f29",
  panelHi: "#212733",
  ink: "#e8ecf2",
  inkDim: "#9aa6b8",
  inkFaint: "#5e6a7d",
  line: "#2a313e",
  source: "#7fd6c2", // teal — the value to read
  accent: "#e0b341", // amber — focus / headline
  good: "#5bc98a",
  bad: "#e06c6c",
  focusRing: "#e0b341",
};
export const MONO = "'JetBrains Mono','SFMono-Regular',ui-monospace,'Cascadia Code',Menlo,Consolas,monospace";
export const SANS = "'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";

/* ============================ Components =============================== */

function StartScreen({ onStart }) {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "8px 4px" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ ...eyebrow }}>SHL · Administrative – Clerical</div>
        <h1 style={{ ...h1 }}>Data Entry Alphanumeric — Split Screen</h1>
        <p style={{ color: C.inkDim, fontSize: 15, lineHeight: 1.6, margin: "10px 0 0" }}>
          Transcribe each source record into the blank form beneath it, exactly — character for
          character, case included. Speed matters, but accuracy is weighted more heavily.
        </p>
      </div>

      <div style={{ ...card, marginBottom: 18 }}>
        <div style={ruleHead}>How it works</div>
        <ul style={ruleList}>
          <li><b style={{ color: C.ink }}>5-minute timer</b> for the whole session — but it <b style={{ color: C.ink }}>pauses between records</b>. The clock only runs while you're typing a record, and restarts on your first keystroke of the next one.</li>
          <li><b style={{ color: C.ink }}>You are not expected to finish.</b> There are 20 records; complete as many as you can before time runs out.</li>
          <li><b style={{ color: C.ink }}>Tab</b> moves to the next field, <b style={{ color: C.ink }}>Shift+Tab</b> goes back, or click any field. Tab order follows top-to-bottom.</li>
          <li>No autocomplete, autocapitalize, or spellcheck — scoring is <b style={{ color: C.ink }}>case-sensitive</b> and unassisted, just like the real test.</li>
          <li>Codes and tracking numbers are the hard part: hyphens and mid-string case switches. That's where the points are won or lost.</li>
        </ul>
      </div>

      <div style={{ ...noteBox, marginBottom: 24 }}>
        Take this on a real keyboard with a number pad, in a quiet room. The actual SHL test is
        unproctored and taken at home — practice the way you'll perform.
      </div>

      <button style={primaryBtn} onClick={onStart}
        onMouseDown={(e) => e.preventDefault()}>
        Start session →
      </button>
    </div>
  );
}

function SourceRow({ label, value, mono }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "5px 0" }}>
      <span style={{ ...srcLabel }}>{label}</span>
      <span style={{
        fontFamily: mono ? MONO : SANS,
        color: C.source,
        fontSize: mono ? 14.5 : 14,
        fontWeight: 500,
        letterSpacing: mono ? "0.02em" : 0,
        wordBreak: "break-all",
        userSelect: "none",
      }}>{value}</span>
    </div>
  );
}

function EntryField({ field, value, onChange, inputRef, tabIndex }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "3px 0" }}>
      <label style={{ ...entryLabel }} htmlFor={`f-${field.key}`}>{field.label}</label>
      <input
        id={`f-${field.key}`}
        ref={inputRef}
        type="text"
        value={value}
        tabIndex={tabIndex}
        onChange={(e) => onChange(field.key, e.target.value)}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-gramm="false"
        style={{
          flex: 1,
          minWidth: 0,
          fontFamily: field.mono ? MONO : SANS,
          fontSize: field.mono ? 14.5 : 14,
          letterSpacing: field.mono ? "0.02em" : 0,
          background: C.bg,
          color: C.ink,
          border: `1px solid ${C.line}`,
          borderRadius: 4,
          padding: "7px 9px",
          outline: "none",
        }}
        onFocus={(e) => {
          e.target.style.borderColor = C.focusRing;
          e.target.style.boxShadow = `0 0 0 3px rgba(224,179,65,0.25)`;
        }}
        onBlur={(e) => {
          e.target.style.borderColor = C.line;
          e.target.style.boxShadow = "none";
        }}
      />
    </div>
  );
}

/* ------- Diagnostic helpers (shared by live readout + results panel) ----- */
function DiagRow({ label, value, color, mono = true, strong }) {
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "baseline",
      gap: 12, padding: "4px 0",
    }}>
      <span style={{ fontSize: 12.5, color: C.inkDim, fontFamily: SANS }}>{label}</span>
      <span style={{
        fontFamily: mono ? MONO : SANS, fontSize: 13.5,
        color: color || C.ink, fontWeight: strong ? 700 : 500,
        fontVariantNumeric: "tabular-nums", textAlign: "right",
        wordBreak: "break-word",
      }}>{value}</span>
    </div>
  );
}

// Live diagnostic readout shown during the test when the panel is toggled on.
function LiveDiagnostic({ running, activeElapsed, wallElapsed, liveKeystrokes, timeLeft }) {
  const pauseGap = Math.max(0, wallElapsed - activeElapsed);
  return (
    <div style={{
      ...card, marginTop: 12, marginBottom: 4,
      background: "#161b24", borderColor: "rgba(224,179,65,0.3)",
    }}>
      <div style={{ ...ruleHead, marginBottom: 10, color: C.accent }}>
        Diagnostic — live measurements
      </div>
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: "2px 28px",
      }}>
        {/* The two clocks, side by side, so the divergence is visible */}
        <DiagRow
          label="Active timer (counts only while typing)"
          value={`${activeElapsed.toFixed(0)}s`}
          color={running ? C.good : C.inkDim}
          strong
        />
        <DiagRow
          label="Wall-clock (never pauses)"
          value={`${wallElapsed.toFixed(1)}s`}
          color={C.ink}
          strong
        />
        <DiagRow
          label="Between-records pause (state)"
          value={running ? "RUNNING" : "PAUSED ❚❚"}
          color={running ? C.good : C.accent}
          strong
        />
        <DiagRow
          label="Time accumulated in pauses"
          value={`${pauseGap.toFixed(1)}s`}
          color={pauseGap > 0.5 ? C.source : C.inkFaint}
        />
        <DiagRow label="Active seconds elapsed" value={`${activeElapsed.toFixed(0)}s`} />
        <DiagRow label="Time remaining (active)" value={fmtClock(timeLeft)} />
        <DiagRow
          label="Running keystroke count"
          value={liveKeystrokes.toLocaleString()}
          color={C.accent} strong
        />
      </div>
      <div style={{
        marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.line}`,
        fontSize: 11.5, color: C.inkFaint, lineHeight: 1.5,
      }}>
        Watch the two clocks: the active timer freezes the moment you submit a record and the
        indicator reads PAUSED, while wall-clock keeps climbing. The gap between them is the time
        the pause saved you.
      </div>
    </div>
  );
}


function TestScreen({
  records, recordIndex, answers, onField, onSubmit, onEnd,
  timeLeft, running, activeElapsed, wallElapsed, liveKeystrokes,
}) {
  const src = records[recordIndex];
  const ans = answers[recordIndex] || {};
  const refs = useRef({});
  const firstKey = FIELDS[0].key;
  const [showDiag, setShowDiag] = useState(false);

  // Focus the first field when a new record loads.
  useEffect(() => {
    const el = refs.current[firstKey];
    if (el) el.focus();
  }, [recordIndex]); // eslint-disable-line

  const lowTime = timeLeft <= 30;

  return (
    <div style={{ maxWidth: 860, margin: "0 auto" }}>
      {/* Status bar */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        marginBottom: 16, gap: 16, flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{
            fontFamily: MONO, fontSize: 13, color: C.inkDim,
            letterSpacing: "0.04em",
          }}>
            RECORD <b style={{ color: C.ink }}>{recordIndex + 1}</b> OF {records.length}
          </span>
          <span style={{
            fontSize: 11, color: running ? C.good : C.inkFaint,
            border: `1px solid ${running ? "rgba(91,201,138,0.4)" : C.line}`,
            borderRadius: 20, padding: "2px 10px", fontWeight: 600,
            letterSpacing: "0.06em", textTransform: "uppercase",
          }}>
            {running ? "● Timing" : "❚❚ Paused"}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            fontFamily: MONO, fontSize: 28, fontWeight: 700,
            color: lowTime ? C.bad : C.accent,
            fontVariantNumeric: "tabular-nums",
            transition: prefersReducedMotion ? "none" : "color .3s",
          }}>
            {fmtClock(timeLeft)}
          </div>
          <button
            style={{
              ...ghostBtn,
              color: showDiag ? C.accent : C.inkDim,
              borderColor: showDiag ? "rgba(224,179,65,0.5)" : C.line,
            }}
            onClick={() => setShowDiag((v) => !v)}
            onMouseDown={(e) => e.preventDefault()}
            title="Show raw timing & keystroke measurements"
          >
            {showDiag ? "Diagnostic ✓" : "Diagnostic"}
          </button>
          <button style={ghostBtn} onClick={onEnd}
            onMouseDown={(e) => e.preventDefault()}>End session</button>
        </div>
      </div>

      {/* Live diagnostic readout */}
      {showDiag && (
        <LiveDiagnostic
          running={running}
          activeElapsed={activeElapsed}
          wallElapsed={wallElapsed}
          liveKeystrokes={liveKeystrokes}
          timeLeft={timeLeft}
        />
      )}

      {/* Source record */}
      <div style={{ ...card, paddingTop: 14, paddingBottom: 14 }}>
        <div style={{ ...ruleHead, marginBottom: 8 }}>Source record</div>
        <div style={twoCol}>
          <div>{FIELDS.slice(0, 6).map((f) => (
            <SourceRow key={f.key} label={f.label} value={src[f.key]} mono={f.mono} />
          ))}</div>
          <div>{FIELDS.slice(6).map((f) => (
            <SourceRow key={f.key} label={f.label} value={src[f.key]} mono={f.mono} />
          ))}</div>
        </div>
      </div>

      {/* Divider */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12, margin: "14px 2px",
      }}>
        <div style={{ flex: 1, height: 1, background: C.line }} />
        <span style={{
          fontSize: 12, color: C.accent, fontWeight: 600,
          letterSpacing: "0.04em", whiteSpace: "nowrap",
        }}>
          ↓ Enter the data from the record above into the fields below
        </span>
        <div style={{ flex: 1, height: 1, background: C.line }} />
      </div>

      {/* Entry form */}
      <div style={{ ...card, paddingTop: 14, paddingBottom: 14, background: C.panelHi }}>
        <div style={twoCol}>
          <div>{FIELDS.slice(0, 6).map((f, i) => (
            <EntryField
              key={f.key} field={f} value={ans[f.key] || ""}
              onChange={onField} tabIndex={i + 1}
              inputRef={(el) => (refs.current[f.key] = el)}
            />
          ))}</div>
          <div>{FIELDS.slice(6).map((f, i) => (
            <EntryField
              key={f.key} field={f} value={ans[f.key] || ""}
              onChange={onField} tabIndex={i + 7}
              inputRef={(el) => (refs.current[f.key] = el)}
            />
          ))}</div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
        <button style={primaryBtn} onClick={onSubmit}
          onMouseDown={(e) => e.preventDefault()}>
          Submit record & next →
        </button>
      </div>
      <div style={{ textAlign: "center", marginTop: 10, color: C.inkFaint, fontSize: 12 }}>
        Tip: the clock pauses now until your first keystroke on the next record.
      </div>
    </div>
  );
}

function Metric({ label, value, sub, highlight }) {
  return (
    <div style={{
      background: highlight ? "rgba(224,179,65,0.08)" : C.bg,
      border: `1px solid ${highlight ? "rgba(224,179,65,0.45)" : C.line}`,
      borderRadius: 8, padding: "14px 16px",
    }}>
      <div style={{
        fontSize: 11, color: highlight ? C.accent : C.inkDim, fontWeight: 600,
        textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6,
      }}>{label}</div>
      <div style={{
        fontFamily: MONO, fontSize: highlight ? 30 : 22, fontWeight: 700,
        color: highlight ? C.accent : C.ink, fontVariantNumeric: "tabular-nums",
        lineHeight: 1.1,
      }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: C.inkFaint, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// Full calculation breakdown shown on the results screen when toggled on.
function ResultsDiagnostic({ result }) {
  const {
    grossKeystrokes, correctKeystrokes, incorrectKeystrokes, sourceCharsAttempted,
    activeSeconds, wallSeconds, grossKPH, adjKPH, errorRate,
  } = result;

  // Wall vs active: if they're (near) identical across a multi-record session,
  // the pause is broken. Allow a tiny epsilon for sub-second rounding.
  const wall = wallSeconds ?? activeSeconds;
  const pauseGap = wall - activeSeconds;
  const pauseBroken = Math.abs(pauseGap) < 1.0 && grossKeystrokes > 0;

  const Eq = ({ children }) => (
    <div style={{
      fontFamily: MONO, fontSize: 13.5, color: C.ink, lineHeight: 1.9,
      background: C.bg, border: `1px solid ${C.line}`, borderRadius: 6,
      padding: "10px 12px", wordBreak: "break-word",
    }}>{children}</div>
  );
  const V = ({ children, c }) => (
    <b style={{ color: c || C.accent, fontWeight: 700 }}>{children}</b>
  );

  return (
    <div style={{ ...card, marginBottom: 24, borderColor: "rgba(224,179,65,0.3)" }}>
      <div style={{ ...ruleHead, marginBottom: 4, color: C.accent }}>
        Diagnostic — raw measurements & math
      </div>
      <p style={{ color: C.inkDim, fontSize: 12.5, lineHeight: 1.55, margin: "6px 0 16px" }}>
        Every score above is reproduced here from its raw inputs, so you can confirm the timing and
        arithmetic by hand rather than trusting the final number.
      </p>

      {/* Pause-integrity check */}
      {pauseBroken ? (
        <div style={{
          background: "rgba(224,108,108,0.12)", border: `1px solid ${C.bad}`,
          borderRadius: 8, padding: "12px 14px", marginBottom: 16,
          color: C.bad, fontSize: 13, fontWeight: 600, lineHeight: 1.5,
        }}>
          ⚠ Timer pause may not be working — active and wall-clock time are equal
          ({activeSeconds.toFixed(0)}s vs {wall.toFixed(1)}s). In a real multi-record session these
          should differ by the time spent between records.
        </div>
      ) : (
        <div style={{
          background: "rgba(91,201,138,0.10)", border: `1px solid rgba(91,201,138,0.45)`,
          borderRadius: 8, padding: "12px 14px", marginBottom: 16,
          color: C.good, fontSize: 13, fontWeight: 600, lineHeight: 1.5,
        }}>
          ✓ Timer pause confirmed — wall-clock ({wall.toFixed(1)}s) exceeds active typing time
          ({activeSeconds.toFixed(0)}s) by {pauseGap.toFixed(1)}s. That gap is the time the clock
          spent paused between records; KPH below uses active seconds only.
        </div>
      )}

      {/* Timing breakdown */}
      <div style={{ ...ruleHead, margin: "4px 0 8px", color: C.inkDim }}>Timing</div>
      <div style={{ marginBottom: 16 }}>
        <DiagRow label="Wall-clock time elapsed (real time, never paused)"
          value={`${wall.toFixed(1)} s`} color={C.ink} strong />
        <DiagRow label="Active typing time (timer ran only while typing)"
          value={`${activeSeconds.toFixed(0)} s`} color={C.good} strong />
        <DiagRow label="Time spent paused between records (wall − active)"
          value={`${pauseGap.toFixed(1)} s`} color={pauseGap > 0.5 ? C.source : C.inkFaint} />
      </div>

      {/* Keystroke breakdown */}
      <div style={{ ...ruleHead, margin: "4px 0 8px", color: C.inkDim }}>Characters</div>
      <div style={{ marginBottom: 16 }}>
        <DiagRow label="Source characters in fields you attempted"
          value={sourceCharsAttempted.toLocaleString()} color={C.source} />
        <DiagRow label="Characters you actually typed (gross keystrokes)"
          value={grossKeystrokes.toLocaleString()} color={C.ink} strong />
        <DiagRow label="Correct characters (match source, position-for-position)"
          value={correctKeystrokes.toLocaleString()} color={C.good} />
        <DiagRow label="Incorrect characters (feed the error rate)"
          value={incorrectKeystrokes.toLocaleString()} color={C.bad} />
      </div>

      {/* Explicit calculations */}
      <div style={{ ...ruleHead, margin: "4px 0 8px", color: C.inkDim }}>Calculations</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <Eq>
          Gross KPH = gross keystrokes ÷ active seconds × 3600<br />
          = <V c={C.ink}>{grossKeystrokes.toLocaleString()}</V> ÷ <V c={C.good}>{activeSeconds.toFixed(0)}</V> × 3600
          {"  =  "}<V>{fmtNum(grossKPH, 0)}</V>
          <div style={{ fontSize: 11.5, color: C.inkFaint, marginTop: 4 }}>
            Divided by active typing time, not the full 300s wall clock. Using wall-clock would give{" "}
            {fmtNum((grossKeystrokes / Math.max(wall, 1)) * 3600, 0)} — lower, and wrong.
          </div>
        </Eq>
        <Eq>
          Accuracy-adjusted KPH = correct keystrokes ÷ active seconds × 3600<br />
          = <V c={C.good}>{correctKeystrokes.toLocaleString()}</V> ÷ <V c={C.good}>{activeSeconds.toFixed(0)}</V> × 3600
          {"  =  "}<V>{fmtNum(adjKPH, 0)}</V>
        </Eq>
        <Eq>
          Error rate = incorrect characters ÷ gross keystrokes × 100<br />
          = <V c={C.bad}>{incorrectKeystrokes.toLocaleString()}</V> ÷ <V c={C.ink}>{grossKeystrokes.toLocaleString()}</V> × 100
          {"  =  "}<V>{fmtNum(errorRate, 2)}%</V>
        </Eq>
      </div>
    </div>
  );
}


function ResultsScreen({ result, onRestart, onReview, reviewing, records, answers, best }) {
  const bandColor =
    result.band === "Advanced" ? C.good : result.band === "Proficient" ? C.accent : C.inkDim;
  const [showDiag, setShowDiag] = useState(false);

  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }}>
      <div style={{ marginBottom: 20 }}>
        <div style={eyebrow}>Score summary</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 16, flexWrap: "wrap" }}>
          <h1 style={{ ...h1, margin: 0 }}>{result.band}</h1>
          <span style={{
            fontFamily: MONO, fontSize: 18, color: bandColor, fontWeight: 700,
          }}>
            Score {fmtNum(result.composite, 2)}
            <span style={{ color: C.inkFaint, fontWeight: 400 }}> / 4.0</span>
          </span>
        </div>
        <p style={{ color: C.inkDim, fontSize: 14, margin: "8px 0 0" }}>
          Bands: Developing · <b style={{ color: C.accent }}>Proficient (2.50–3.50)</b> · Advanced.
          The two numbers that matter most are highlighted below.
        </p>
      </div>

      {/* Headline metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <Metric
          label="Accuracy-Adjusted Keystrokes / Hour"
          value={fmtNum(result.adjKPH, 0)}
          sub="Correct keystrokes only — the headline metric"
          highlight
        />
        <Metric
          label="Error Rate"
          value={`${fmtNum(result.errorRate, 1)}%`}
          sub="Incorrect characters ÷ total typed"
          highlight
        />
      </div>

      {/* Keystroke metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 12 }}>
        <Metric label="Gross Keystrokes" value={fmtNum(result.grossKeystrokes, 0)} sub="Characters entered" />
        <Metric label="Gross Keystrokes / Hour" value={fmtNum(result.grossKPH, 0)} />
        <Metric label="Gross Keystrokes / Minute" value={fmtNum(result.grossKPM, 0)} />
      </div>

      {/* Word metrics + time */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 12 }}>
        <Metric label="Gross Words" value={fmtNum(result.grossWords, 0)} sub="One per attempted field" />
        <Metric label="Correct Words" value={fmtNum(result.correctWords, 0)} />
        <Metric label="Incorrect Words" value={fmtNum(result.incorrectWords, 0)} />
        <Metric label="Time Taken" value={fmtClock(result.activeSeconds)} sub="Active typing (mm:ss)" />
      </div>

      {best && (
        <div style={{ ...noteBox, marginBottom: 18 }}>
          Best this load — Adjusted KPH <b style={{ color: C.accent }}>{fmtNum(best.adjKPH, 0)}</b>,
          error rate <b style={{ color: C.accent }}>{fmtNum(best.errorRate, 1)}%</b>.
          Best score resets when you reload the page.
        </div>
      )}

      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <button style={primaryBtn} onClick={onRestart}
          onMouseDown={(e) => e.preventDefault()}>Practice again (new records)</button>
        <button style={secondaryBtn} onClick={onReview}
          onMouseDown={(e) => e.preventDefault()}>
          {reviewing ? "Hide review" : "Review this session"}
        </button>
        <button
          style={{
            ...secondaryBtn,
            color: showDiag ? C.accent : C.ink,
            borderColor: showDiag ? "rgba(224,179,65,0.5)" : C.line,
          }}
          onClick={() => setShowDiag((v) => !v)}
          onMouseDown={(e) => e.preventDefault()}
        >
          {showDiag ? "Hide diagnostic" : "Diagnostic"}
        </button>
      </div>

      {showDiag && <ResultsDiagnostic result={result} />}


      {reviewing && (
        <div style={{ ...card, marginBottom: 24 }}>
          <div style={{ ...ruleHead, marginBottom: 12 }}>
            Per-field breakdown ({result.perField.filter((p) => !p.ok).length} of {result.grossWords} incorrect)
          </div>
          {result.perField.length === 0 ? (
            <div style={{ color: C.inkFaint, fontSize: 13 }}>No fields were attempted.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <div style={{ ...reviewRow, color: C.inkFaint, fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: `1px solid ${C.line}`, paddingBottom: 6 }}>
                <span style={{ width: 44 }}>Rec</span>
                <span style={{ width: 110 }}>Field</span>
                <span style={{ flex: 1 }}>Source</span>
                <span style={{ flex: 1 }}>You typed</span>
                <span style={{ width: 28 }} />
              </div>
              {result.perField.map((p, i) => (
                <div key={i} style={{
                  ...reviewRow,
                  background: p.ok ? "transparent" : "rgba(224,108,108,0.07)",
                  borderRadius: 4,
                }}>
                  <span style={{ width: 44, color: C.inkFaint, fontFamily: MONO, fontSize: 12 }}>
                    {p.recordIndex + 1}
                  </span>
                  <span style={{ width: 110, color: C.inkDim, fontSize: 12.5 }}>{p.label}</span>
                  <span style={{ flex: 1, fontFamily: MONO, fontSize: 12.5, color: C.source, wordBreak: "break-all" }}>
                    {p.source}
                  </span>
                  <span style={{
                    flex: 1, fontFamily: MONO, fontSize: 12.5,
                    color: p.ok ? C.ink : C.bad, wordBreak: "break-all",
                  }}>{p.entered}</span>
                  <span style={{ width: 28, textAlign: "center", color: p.ok ? C.good : C.bad, fontWeight: 700 }}>
                    {p.ok ? "✓" : "✕"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================== Root app =============================== */
export default function Simulator({ onComplete }) {
  const [phase, setPhase] = useState("start"); // start | test | results
  const [records, setRecords] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [recordIndex, setRecordIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [running, setRunning] = useState(false); // timer active (typing current record)
  const [result, setResult] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const [best, setBest] = useState(null);

  const intervalRef = useRef(null);
  // Wall-clock instrumentation: real time from first keystroke to session end,
  // measured independently of the active countdown so the two can be compared.
  const wallStartRef = useRef(null); // Date.now() at first keystroke of the session
  const [wallElapsed, setWallElapsed] = useState(0); // live wall-clock seconds

  // Wall-clock ticker — runs continuously throughout the test phase and does
  // NOT pause between records. Once the session truly begins (first keystroke
  // sets wallStartRef), it reports real elapsed time. This is the control
  // against which the active timer is checked.
  useEffect(() => {
    if (phase !== "test") return;
    const id = setInterval(() => {
      if (wallStartRef.current !== null) {
        setWallElapsed((Date.now() - wallStartRef.current) / 1000);
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase]);

  // Live keystroke count across all attempted records (sum of entered chars).
  const liveKeystrokes = useMemo(() => {
    let n = 0;
    answers.forEach((ans) => {
      if (!ans) return;
      FIELDS.forEach((f) => { n += (ans[f.key] || "").length; });
    });
    return n;
  }, [answers]);

  const activeElapsed = TOTAL_TIME - timeLeft; // active seconds counted so far

  // Countdown — only ticks while `running` is true (paused between records).
  useEffect(() => {
    if (phase !== "test" || !running) return;
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(intervalRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [phase, running]);

  // When time hits zero, end the session.
  useEffect(() => {
    if (phase === "test" && timeLeft === 0) finish();
    // eslint-disable-next-line
  }, [timeLeft, phase]);

  const startSession = useCallback(() => {
    const recs = genSession(20);
    setRecords(recs);
    setAnswers(Array.from({ length: recs.length }, () => ({})));
    setRecordIndex(0);
    setTimeLeft(TOTAL_TIME);
    setRunning(false); // paused until first keystroke
    setResult(null);
    setReviewing(false);
    wallStartRef.current = null; // wall clock starts on first keystroke
    setWallElapsed(0);
    setPhase("test");
  }, []);

  const handleField = useCallback((key, val) => {
    setRunning(true); // first keystroke (re)starts the active clock
    if (wallStartRef.current === null) {
      wallStartRef.current = Date.now(); // wall clock starts once, never pauses
    }
    setAnswers((prev) => {
      const next = prev.slice();
      next[recordIndex] = { ...next[recordIndex], [key]: val };
      return next;
    });
  }, [recordIndex]);

  const submitRecord = useCallback(() => {
    setRunning(false); // pause the ACTIVE clock between records (wall clock keeps running)
    if (recordIndex + 1 >= records.length) {
      finish();
    } else {
      setRecordIndex((i) => i + 1);
    }
    // eslint-disable-next-line
  }, [recordIndex, records.length]);

  function finish() {
    clearInterval(intervalRef.current);
    setRunning(false);
    const activeSeconds = TOTAL_TIME - timeLeft;
    const wallSeconds = wallStartRef.current
      ? (Date.now() - wallStartRef.current) / 1000
      : activeSeconds;
    const r = scoreSession(records, answers, activeSeconds);
    r.wallSeconds = wallSeconds; // attach raw wall-clock for the diagnostic panel
    setResult(r);
    setBest((b) => {
      if (!b) return r;
      // "Best" = higher adjusted KPH (ties broken by lower error rate).
      if (r.adjKPH > b.adjKPH || (r.adjKPH === b.adjKPH && r.errorRate < b.errorRate)) return r;
      return b;
    });
    setPhase("results");
    // Notify the parent so it can save to history / offer leaderboard posting.
    // Only report attempts with real keystrokes (skip empty/abandoned sessions).
    if (typeof onComplete === "function" && r.grossKeystrokes > 0) {
      onComplete(r);
    }
  }

  return (
    <div style={{
      minHeight: "100vh", background: C.bg, color: C.ink,
      fontFamily: SANS, padding: "28px 18px 56px",
      WebkitFontSmoothing: "antialiased",
    }}>
      <style>{`
        * { box-sizing: border-box; }
        ::selection { background: rgba(224,179,65,0.3); }
        body { margin: 0; }
      `}</style>
      {phase === "start" && <StartScreen onStart={startSession} />}
      {phase === "test" && (
        <TestScreen
          records={records}
          recordIndex={recordIndex}
          answers={answers}
          onField={handleField}
          onSubmit={submitRecord}
          onEnd={finish}
          timeLeft={timeLeft}
          running={running}
          activeElapsed={activeElapsed}
          wallElapsed={wallElapsed}
          liveKeystrokes={liveKeystrokes}
        />
      )}
      {phase === "results" && result && (
        <ResultsScreen
          result={result}
          onRestart={startSession}
          onReview={() => setReviewing((v) => !v)}
          reviewing={reviewing}
          records={records}
          answers={answers}
          best={best}
        />
      )}
    </div>
  );
}

/* ============================ Style objects ============================= */
const eyebrow = {
  fontSize: 11.5, color: C.accent, fontWeight: 600, letterSpacing: "0.12em",
  textTransform: "uppercase", marginBottom: 8,
};
const h1 = {
  fontSize: 27, fontWeight: 700, color: C.ink, margin: 0, letterSpacing: "-0.01em",
  lineHeight: 1.15,
};
const card = {
  background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10,
  padding: "18px 20px",
};
const ruleHead = {
  fontSize: 11, color: C.inkFaint, fontWeight: 600, textTransform: "uppercase",
  letterSpacing: "0.07em",
};
const ruleList = {
  margin: "10px 0 0", padding: "0 0 0 18px", color: C.inkDim,
  fontSize: 13.5, lineHeight: 1.7, display: "flex", flexDirection: "column", gap: 6,
};
const noteBox = {
  background: "rgba(127,214,194,0.06)", border: `1px solid rgba(127,214,194,0.25)`,
  borderRadius: 8, padding: "12px 14px", color: C.inkDim, fontSize: 13, lineHeight: 1.55,
};
const twoCol = {
  display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 28px",
};
const srcLabel = {
  fontFamily: SANS, fontSize: 12, color: C.inkFaint, fontWeight: 600,
  width: 96, flexShrink: 0, textAlign: "right",
};
const entryLabel = {
  fontFamily: SANS, fontSize: 12, color: C.inkDim, fontWeight: 600,
  width: 96, flexShrink: 0, textAlign: "right",
};
const reviewRow = {
  display: "flex", alignItems: "center", gap: 8, padding: "5px 6px",
};
const primaryBtn = {
  background: C.accent, color: "#1a1306", border: "none", borderRadius: 7,
  padding: "11px 20px", fontSize: 14.5, fontWeight: 700, cursor: "pointer",
  fontFamily: SANS, letterSpacing: "0.01em",
};
const secondaryBtn = {
  background: "transparent", color: C.ink, border: `1px solid ${C.line}`,
  borderRadius: 7, padding: "11px 20px", fontSize: 14.5, fontWeight: 600,
  cursor: "pointer", fontFamily: SANS,
};
const ghostBtn = {
  background: "transparent", color: C.inkDim, border: `1px solid ${C.line}`,
  borderRadius: 6, padding: "6px 12px", fontSize: 12.5, fontWeight: 600,
  cursor: "pointer", fontFamily: SANS,
};
