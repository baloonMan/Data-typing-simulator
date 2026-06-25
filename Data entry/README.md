# Data Entry Trainer — Deploy Guide

Your SHL Data Entry Alphanumeric practice simulator, now with a **permanent
History tab** (your runs, saved across days and devices) and a **shared world
Leaderboard**. This guide gets it live at your own private URL.

You'll host it on **Vercel** (free) with **Vercel KV** storage (free). Total
time the first time: ~30 minutes, mostly clicking through dashboards. No coding.

---

## What you're deploying

```
data-entry-app/
├── pages/
│   ├── index.js            ← the app shell (tabs: Practice / History / Leaderboard)
│   ├── _app.js
│   └── api/
│       ├── history.js      ← saves & loads YOUR private runs
│       └── leaderboard.js  ← the shared, ranked board
├── components/
│   ├── Simulator.jsx       ← the test itself (same one you've been using)
│   ├── History.jsx
│   └── Leaderboard.jsx
├── lib/scoring.js          ← score validation + anti-cheat caps
├── styles/globals.css
├── package.json
└── next.config.js
```

---

## Step 1 — Put the code on GitHub

Vercel deploys from a GitHub repo. If you don't have a GitHub account, make one
at github.com (free).

1. Create a new **empty** repository (no README) — call it `data-entry-trainer`.
2. On your computer, in the `data-entry-app` folder, run:

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/data-entry-trainer.git
   git push -u origin main
   ```

   (Replace `YOUR_USERNAME`. GitHub shows you these exact lines after you
   create the repo.)

   *No git installed? You can also drag-and-drop the files using GitHub's
   "uploading an existing file" web UI — just don't upload `node_modules`.*

---

## Step 2 — Deploy on Vercel

1. Go to **vercel.com** and sign up with your GitHub account (one click).
2. Click **Add New… → Project**.
3. Find your `data-entry-trainer` repo and click **Import**.
4. Leave every setting at its default (Vercel auto-detects Next.js).
5. Click **Deploy**.

It builds for ~1 minute and gives you a live URL like
`data-entry-trainer.vercel.app`. The Practice tab already works. History and
Leaderboard will show a "Storage error" until Step 3 — that's expected.

---

## Step 3 — Add KV storage (this is what makes it remember)

1. In your Vercel project, open the **Storage** tab.
2. Click **Create Database → KV** (Redis). Give it any name. Pick the region
   closest to you. Click **Create**.
3. When it asks which project to connect it to, **connect it to this project**.
   Vercel automatically adds the credentials as environment variables — you
   don't copy or paste any keys yourself.
4. Go to the **Deployments** tab and **Redeploy** the latest deployment (the
   "⋯" menu → Redeploy) so it picks up the new storage connection.

Done. Open your URL again — History now saves every run permanently, and the
Leaderboard accepts posts.

> **Note on plans:** Vercel KV is offered through their Marketplace (Upstash).
> The free tier is far more than you need (your runs are ~1 KB each — tens of
> thousands fit free). If Vercel's UI changes and KV isn't offered directly,
> create a free **Upstash Redis** database at upstash.com instead, then in your
> Vercel project's **Settings → Environment Variables** add the `KV_REST_API_URL`
> and `KV_REST_API_TOKEN` values Upstash gives you, and redeploy. The
> `@vercel/kv` client reads those same variable names either way.

---

## How it works (so you trust it)

- **History is private to your device.** The first time you open the app it
  generates a random ID and stores it in your browser. Your runs are saved under
  that ID. Open the same URL on the same browser later — same ID, your history is
  there. Open it on your phone and it'll have its own ID/history unless you
  reuse the same one (ask me to add a "sync code" if you want history shared
  across your own devices).

- **The leaderboard is shared and open.** Anyone with your URL can practice and
  post. Posting is opt-in (you type a display name after a run). Your private
  history saves automatically whether or not you post.

- **Anti-cheat is limited and honest.** The server rejects impossible scores
  (e.g. anything above ~20,000 KPH, adjusted-above-gross, sub-5-second
  "sessions"). It is **not** tamper-proof — someone who knows how could still
  forge a plausible-looking score from the browser console, and nothing is
  proctored. Treat the board as friendly motivation, not an official ranking.

---

## Running it locally first (optional)

```bash
npm install
npm run dev
```

Then open http://localhost:3000. The Practice tab works fully offline; History
and Leaderboard need KV (Step 3) or a local Upstash connection to function.

---

## Want changes?

Ask me to: share history across your own devices with a sync code, add a
password gate, add per-record difficulty settings, change the leaderboard to
rank by a different metric, or add filtering (e.g. "last 7 days"). All small
edits to this same project.
