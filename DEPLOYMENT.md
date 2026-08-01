# Course Management System — Deployment Guide (Beginner Friendly)

This file explains **what this project is**, **what Supabase is**, **where your database
lives**, and **exactly how to deploy it** so your project is visible on the internet.
Read it top to bottom — everything is in plain English, no prior experience needed.

---

## 1. What this project actually is

```
   YOUR BROWSER                      CLOUD SERVER                     SUPABASE CLOUD
 ┌─────────────────┐     HTTPS     ┌────────────────────┐     HTTPS    ┌────────────────────────────┐
 │  Frontend app   │ ────────────► │  "Backend" server  │ ───────────► │  PostgreSQL database       │
 │  (React pages)  │ ◄──────────── │  (TanStack Start / │ ◄─────────── │  + Login (Auth)            │
 │  login, courses │               │   Nitro, runs the  │              │  + File storage (uploads)  │
 │  quizzes, admin │               │   website + API)   │              │  + Row-level security      │
 └─────────────────┘               └────────────────────┘              └────────────────────────────┘
```

- **Frontend = React.** All the screens (login, dashboard, courses, quizzes, admin).
- **Backend = Supabase.** There is **no separate backend you write or run** — Supabase
  already *is* the backend (database + login + file storage). Your React code talks to
  Supabase directly using a key.
- **A small "server" app** (TanStack Start / Nitro) wraps the React pages so they load fast
  (server-side rendering). This server must be deployed somewhere, together with the frontend.
- So **"deploy frontend and backend" = deploy this one app** (the React + server) to a host,
  and **make sure Supabase is set up** (database tables created). That's it — two parts.

---

## 2. What is Supabase? What is the "database connection"?

Supabase is a cloud service that gives you, in one place:

| Piece | What it does for this project |
|---|---|
| **PostgreSQL database** | Stores all data: users, courses, enrollments, grades, quizzes, groups, attendance, activity logs |
| **Auth** | Handles sign up / sign in with email + password |
| **Storage** | Stores uploaded files (course materials, assignment files) |
| **RLS (row-level security)** | Rules that control who can read/write which rows |

### Your project (created for your own account)

| Item | Value |
|---|---|
| Project name | **campus-connect-hub** |
| Project ID (ref) | **`nfxcszcylpvtwzwfmgxd`** |
| Dashboard URL | https://supabase.com/dashboard/project/nfxcszcylpvtwzwfmgxd |
| Database URL | `https://nfxcszcylpvtwzwfmgxd.supabase.co` |
| Publishable key | `sb_publishable_Kw5oO7Nh4Tb09wUL8J9LuA_jhzWaWF8` |
| Database password | `UnOMdhcGbtgox2qsYQWe!a1` (keep this safe — needed to open the DB) |

All four connection values are already in the `.env` file in the project folder:

| Variable | Meaning |
|---|---|
| `SUPABASE_URL` | The address of your Supabase project (used by the server) |
| `SUPABASE_PUBLISHABLE_KEY` | The **public** key the app uses to talk to the database (safe to show) |
| `VITE_SUPABASE_URL` | Same, but baked into the browser bundle at build time |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Same, but for the browser |

> ⚠️ **Never share or commit the `secret` / service-role key.** This project only uses the
> **publishable** key, which is designed to be exposed. If you ever see a key starting with
> `sb_secret_`, keep it private.

### Why we use your own project

This project was first scaffolded against a cloud-provided database that cannot be
transferred between accounts, so a dedicated Supabase project (`campus-connect-hub`) was
created under your own account and the same schema was applied to it. Everything from here
on uses your project.

---

## 3. Database status (DONE — migrations already applied)

The database schema was applied to your project on 2026-08-01:

- `supabase/migrations/20260731163259_....sql` → all original tables + security ✅
- `supabase/migrations/20260801000000_fill_dfd_gaps.sql` → new tables (activity_logs,
  reports, attendance, project_submissions, notifications) + storage bucket + hardened
  signup trigger ✅

Verified live: **19 tables**, public `course-files` bucket, and the role-check functions
(`has_role`, `is_staff_or_admin`, `is_course_instructor`) are all present.

**You do NOT need to run the migrations again.** If you ever recreate the project from
scratch, apply both files in order via: Supabase dashboard → **SQL Editor** → paste → **Run**.

### One-time Supabase settings (check these once)

1. **Enable Email sign-ups**
   Authentication → Sign In / Up → Providers → **Email** → make sure it's enabled.
   (Email confirmation can stay off for a college demo.)

2. **Set the website URL + redirect URLs** (after you deploy)
   Authentication → URL Configuration:
   - **Site URL**: your deployed site URL, e.g. `https://your-app.pages.dev`
   - **Redirect URLs**: add `https://your-app.pages.dev/**` (or your real domain)

### How the login/roles work (important!)

- Anyone can **register** — new accounts are automatically **Student**.
- The **very first account** ever created in the database becomes **Administrator**.
- After that, the admin can promote users (Instructor / Department Staff / Admin) on the
  **Administration** page (`/admin`) inside the app.
- So: register the first account → it's the admin → sign in → go to **Administration** →
  grant roles to your teammates.

---

## 4. Deploy the app (frontend + backend together)

The project is one app that builds to a **Nitro server**. Your host only needs the
`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` — it talks to Supabase over the internet.

### Build the app first (any option)

Install and build locally (one time):

```sh
# in the project folder
bun install      # (or: npm install)
bun run build
```

A successful build ends with `✔ You can deploy this build using npx nitro deploy --prebuilt`
and creates a folder called `.output/` — that is your entire deployable app.

---

### Option 1 — Cloudflare Workers/Pages (recommended, simplest, free)

The build already targets Cloudflare (it generates a `wrangler.json`), so this is zero-config.

1. Create a free account at <https://dash.cloudflare.com>.
2. Install the CLI: `npm install -g wrangler`
3. Set the **runtime** env vars as secrets (needed by the server for its own Supabase calls):

   ```sh
   cd .output/server
   wrangler secret put SUPABASE_URL      # https://nfxcszcylpvtwzwfmgxd.supabase.co
   wrangler secret put SUPABASE_PUBLISHABLE_KEY   # sb_publishable_Kw5oO7Nh4Tb09wUL8J9LuA_jhzWaWF8
   ```

   (You only need `wrangler login` once; the CLI will ask you to log in.)

4. Deploy:

   ```sh
   npx wrangler deploy
   ```

5. The CLI prints your URL, e.g. `https://tanstack-start-ts.<you>.workers.dev`.
   Visit it — the app is live.
6. Go back to Supabase → Authentication → URL Configuration → set **Site URL** and
   **Redirect URLs** to that Workers URL (see Section 3).

> The `VITE_` variables were already baked into the site at build time, so the browser works
> without any extra setup. If you later change Supabase keys, rebuild and redeploy.

---

### Option 2 — A VPS / server with Node.js (e.g. Railway, Render, Fly, your own server)

1. Put the `.output/` folder on the server (or run the whole project folder).
2. Install Node.js 20+ on the server.
3. Set environment variables on the server:
   ```
   SUPABASE_URL=https://nfxcszcylpvtwzwfmgxd.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_Kw5oO7Nh4Tb09wUL8J9LuA_jhzWaWF8
   PORT=3000
   ```
4. Run it:
   ```sh
   node .output/server/index.mjs
   ```
5. Put it behind HTTPS (nginx/caddy or the host's built-in TLS) and point your domain at it.

**On Railway** specifically: connect your GitHub repo → set the 3 env vars above → start
command `node .output/server/index.mjs` → build command `bun install && bun run build`.

---

### Option 3 — Vercel / Netlify (needs a small config change)

These hosts expect their own adapter. It is doable but you must switch the Nitro adapter
(default is Cloudflare). If you are not comfortable editing config, use **Option 1 or 2**.
If you want Vercel, add a `nitro.config.ts` with `preset: 'vercel'` and the Vercel adapter
package (see the Nitro docs). Only do this if you understand it.

---

## 5. After deploying, verify everything

A final checklist — open your live URL in an incognito window:

- [ ] Home page loads (project info + team).
- [ ] **Register** an account (first one = admin). Confirm email if you enabled it.
- [ ] **Sign in** → you land on Dashboard.
- [ ] Go to **Administration** (`/admin`) — you should see Overview / Users / Activity log / Reports.
- [ ] As admin, **promote** a teammate account to Instructor (Administration → Users → + Instructor).
- [ ] Create a course (Course catalogue → New course), enroll as a student, upload a material, post an announcement.
- [ ] Create + publish a quiz, attempt it as a student, check the auto-graded result.
- [ ] Mark attendance (course → Attendance tab).
- [ ] Create a project group, add members, submit, evaluate.
- [ ] Check the notifications bell (top right) shows quiz-published / grade-posted messages.
- [ ] Supabase → Authentication → Users shows your signed-up accounts; Table Editor shows rows.

---

## 6. Quick reference

| Thing | Where to find it |
|---|---|
| Supabase dashboard | https://supabase.com/dashboard/project/nfxcszcylpvtwzwfmgxd |
| Project ID | `nfxcszcylpvtwzwfmgxd` |
| Database URL (for the app) | `https://nfxcszcylpvtwzwfmgxd.supabase.co` |
| Publishable key | `sb_publishable_Kw5oO7Nh4Tb09wUL8J9LuA_jhzWaWF8` |
| Database password | `UnOMdhcGbtgox2qsYQWe!a1` |
| Direct Postgres connection (psql / pgAdmin) | `postgresql://postgres.nfxcszcylpvtwzwfmgxd@aws-1-ap-south-1.pooler.supabase.com:6543/postgres` + the password above |
| Migrations (SQL files) | `supabase/migrations/*.sql` — already applied; if recreating, run both in order via SQL Editor |
| Build command | `bun install && bun run build` |
| Build output | `.output/` folder (the deployable app) |
| Cloudflare deploy | `cd .output/server && npx wrangler deploy` |
| Node deploy | `node .output/server/index.mjs` with the 3 env vars |

## 7. Common problems

- **"Missing Supabase environment variable(s)"** → the host doesn't have
  `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`. Add them (and the `VITE_` ones, then rebuild).
- **Tables don't exist / query errors** → the migrations were not applied. Run both files via
  Supabase → SQL Editor → Run.
- **Login redirects to wrong URL** → update Supabase → Authentication → URL Configuration
  to your deployed URL.
- **Uploads fail** → check the `course-files` bucket exists (Storage) and is public.
- **First account isn't admin** → if someone else already registered first, that account is the
  admin. Ask them to promote you on the Administration page.
- **`supabase db push` hangs / "start Docker"** → the CLI needs Docker running for `db push`.
  Docker isn't installed/running on this machine, so use the SQL Editor instead, or install
  Docker Desktop and start it.
