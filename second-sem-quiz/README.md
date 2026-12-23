# CBT Prep — Philosophy, Ethics & Economics Quiz

A React + Vite multiple-choice quiz app with timed exams, instant answer feedback,
resume-on-reload, results breakdowns with CSV export and sharing, an optional
Supabase account, and a Supabase-backed leaderboard.

## Subjects

| Subject | Questions |
| --- | --- |
| Philosophy | 220 |
| Ethics | 170 |
| Economics | 150 |

Question data lives in `src/data/questions.js`. It is imported from the official
source documents and answer keys:
- Philosophy (`PHI001`–`PHI220`): test document + answer-key workbook.
- Ethics (`ETH001`–`ETH170`): `ethics.docx`, with the correct option highlighted yellow.
- Economics (`ECO001`–`ECO150`): `eco questions.docx` + `eco answers.xlsx` rows 1–150.

## Features

- Timed exam mode: 60 seconds per question; five consecutive timeouts end the attempt.
- Questions and each question's answer options are shuffled on every fresh attempt; choose 10, 25, 50, 100, all questions for the chosen subject, or any custom count from 1 to 220.
- Resumed attempts restore the exact question and option order that was active, and the original answer key stays correct because it is remapped to the displayed option order.
- Reliable deadline-based countdown that re-syncs when a background tab becomes visible.
- Instant feedback: selecting an option immediately reveals the correct answer and locks it.
- Mark questions for review and jump between questions with the question map.
- Progress is saved automatically in `localStorage`; resume an attempt after a reload
  or after leaving the exam.
- Results screen with grade, charts, per-question breakdown, CSV export, and share/copy summary.
- Leaderboard with best score per user and personal attempt history.
- Optional email/password account with an editable display name (guests can keep using
  just a local name).
- Keyboard shortcuts and accessible controls:
  - `A`–`E` or `1`–`5` — answer the current question
  - `←` / `→` — previous / next question
  - `M` — mark/unmark for review
  - `Esc` — close the question map, exit dialog, or profile dialog
- Light/dark theme, offline app shell (service worker in production), and code-split views.

## Local setup

Requirements: Node.js 20+ (Node 22 recommended) and npm.

```bash
cd second-sem-quiz
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env` with your Supabase project values (from **Project Settings → API**):

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
```

> **Important:** Use the **anon/public** key. Never put a `service_role` key in
> `VITE_*` variables — Vite embeds those values into the browser bundle.

Then set up the database and auth:

1. In the Supabase dashboard, open **SQL Editor**, paste `supabase_schema.sql`,
   and run it. This creates the `scores` table with public read/insert policies.
2. In **Authentication → Providers**, make sure **Email** is enabled.
3. Optional for auth emails: in **Authentication → URL Configuration**, set:
   - **Site URL**: `http://localhost:5173` while developing
   - **Redirect URLs**: add `http://localhost:5173/**` and, later, your Render URL
     (`https://YOUR-SERVICE.onrender.com/**`)

Start the dev server:

```bash
npm run dev
```

Open the URL Vite prints (usually <http://localhost:5173>).

To test a production build locally:

```bash
npm run build
npm run preview
```

The service worker registers only in production builds, so test offline behavior
with `npm run preview`.

## Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build
- `npm run lint` — run ESLint

## Deploy to Render

The repository root contains `render.yaml`, a Render Blueprint for a static site
whose app lives in `second-sem-quiz/`.

### Option A — Blueprint (recommended)

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and connect the GitHub repository.
3. Render reads `render.yaml`. Confirm the service and click **Apply**.
4. When prompted, fill in the two environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (anon/public key only)
5. Wait for the build (`npm ci && npm run build`) and deploy to finish.
6. Copy the public URL (for example `https://cbt-prep-philosophy-quiz.onrender.com`).
7. In Supabase, add that URL to **Authentication → URL Configuration**:
   - **Site URL**: `https://YOUR-SERVICE.onrender.com`
   - **Redirect URLs**: `https://YOUR-SERVICE.onrender.com/**`
8. Open the Render URL and verify: start an exam, reload mid-exam to test resume,
   finish and check the results screen, leaderboard, and profile dialog.

### Option B — Manual Static Site

1. In Render, choose **New → Static Site** and connect the repository.
2. Set:
   - **Root Directory**: `second-sem-quiz`
   - **Build Command**: `npm ci && npm run build`
   - **Publish Directory**: `dist`
3. Under **Environment Variables**, add `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` (anon/public key).
4. Under **Redirects/Rewrites**, add a rewrite rule:
   - Source: `/*`
   - Destination: `/index.html`
   - Action: **Rewrite**
5. Under **Headers**, add:
   - `/assets/*` → `Cache-Control: public, max-age=31536000, immutable`
   - `/sw.js` → `Cache-Control: no-cache`
6. Deploy, then update Supabase **URL Configuration** as in Option A.

Every push to `main` triggers a new deploy automatically.
