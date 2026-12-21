# CBT Prep — Second Semester Quiz

A React + Vite multiple-choice quiz app with timed exams, instant answer feedback,
results breakdowns, and a Supabase-backed leaderboard.

## Subjects

| Subject | Questions |
| --- | --- |
| Philosophy | 220 |

## Features

- Timed exam mode: 60 seconds per question; five consecutive timeouts end the attempt.
- Instant feedback: selecting an option immediately reveals the correct answer and locks it.
- Mark questions for review and jump between questions with the question map.
- Progress is saved automatically so an attempt can be resumed after a reload.
- Results screen with grade, charts, per-question breakdown, CSV export, and share.
- Leaderboard with best score per user and personal attempt history.
- Keyboard shortcuts, accessible controls, light/dark theme, and offline support.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure Supabase:

   ```bash
   cp .env.example .env
   ```

   Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project
   (**Project Settings → API**). Use the **anon/public** key — never commit or ship a
   `service_role` key in this frontend.

3. Create the `scores` table by running `supabase_schema.sql` in the Supabase SQL editor.

4. Start the dev server:

   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build
- `npm run lint` — run ESLint
