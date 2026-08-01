# Campus Connect Hub — Course Management System

A role-based **Course Management System** built with **TanStack Start (React 19)** and
**Supabase**. It supports students, instructors, department staff and administrators
across the full learning lifecycle: course catalogues, enrollments, study materials,
assignments, group projects, online quizzes, attendance tracking, reports and
administration.

- **University Institute of Technology, Burdwan University**
- **Paper:** PCC-IT651 Software Engineering Lab
- **Semester:** 6th · **Session:** 2023-27

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=flat)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white&style=flat)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&style=flat)
![TanStack Start](https://img.shields.io/badge/TanStack_Start-FF4154?logo=tanstack&logoColor=white&style=flat)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white&style=flat)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white&style=flat)

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Database Setup (Supabase)](#database-setup-supabase)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Team](#team)

---

## Features

### Administrator
- Overview dashboard with platform analytics
- User and role management (promote students to instructor / staff / admin)
- Activity log and audit trail
- Report generation with CSV export

### Instructor
- Course creation, editing and publishing
- Instructor allocation to courses
- Upload study materials and post announcements
- Assignment creation and grading
- Online quiz authoring (questions, scheduling, auto-grading)
- Attendance marking
- Group project evaluation (marks + feedback)

### Student
- Registration and course enrolment / drop
- Browse the course catalogue
- Access materials, announcements and assignments
- Submit assignments and attempt quizzes
- View per-course progress
- Join project groups and submit work

### Department Staff
- Scheduling and record management
- View reports and activity logs

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | TanStack Start (React 19) |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 4 + shadcn/ui components |
| Language | TypeScript |
| Backend / Database | Supabase (PostgreSQL, Auth, Storage, RLS) |
| HTTP server | Nitro (Cloudflare Workers preset) |
| Charts | Recharts |
| Forms / validation | React Hook Form + Zod |

---

## Architecture

```
 Browser  <----HTTP---->  TanStack Start / Nitro server (SSR)
                             |
                       Publishable key + RLS
                             |
                        Supabase Cloud
                    PostgreSQL  ·  Auth  ·  Storage
```

The app is a single deployable unit: a server-side-rendered React app that talks
directly to Supabase using the **publishable** key. Security is enforced by Supabase
**Row-Level Security (RLS)** policies in the database, so the client never needs a
secret key.

---

## Getting Started

### Prerequisites

- **Bun** (recommended) or Node.js 20+
- A free **Supabase** account (<https://supabase.com>)

Install Bun (Windows):

```powershell
powershell -c "irm bun.sh/install.ps1 | iex"
```

### 1. Clone the repository

```sh
git clone https://github.com/tanmayjoddar/course-management-system.git
cd course-management-system
```

### 2. Install dependencies

```sh
bun install
```

### 3. Configure Supabase (one time)

See [Database Setup](#database-setup-supabase) below — create your project, run the
two migration files, and enable email auth.

### 4. Set environment variables

Copy the template and fill in your own Supabase project values:

```sh
cp .env.example .env
```

The variables:

| Variable | Description |
|---|---|
| `SUPABASE_PROJECT_ID` | Your Supabase project ref |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Your project's publishable key (`sb_publishable_...`) |
| `VITE_SUPABASE_*` | Same values, consumed by the browser at build time |

> Never commit a `sb_secret_...` key. The app only uses the publishable key.

### 5. Run the development server

```sh
bun run dev
```

Open **http://localhost:5173**.

> **First account = Administrator.** Register the first account — the database
> trigger makes it an admin automatically. Every account after that registers as a
> **student**; the admin can then promote teammates on the Administration page
> (`/admin`).

### 6. Production build

```sh
bun run build          # builds to dist/ and .output/
bun run preview        # serves the production build locally
```

---

## Database Setup (Supabase)

1. Create a project at <https://supabase.com/dashboard> (free tier).
2. Open **SQL Editor** and run the migration files **in order**:
   - `supabase/migrations/20260731163259_c9dc32ec-8907-4f49-a0e4-8f8483d56211.sql`
     (core schema: users, courses, enrollments, quizzes, groups, ...)
   - `supabase/migrations/20260801000000_fill_dfd_gaps.sql`
     (activity logs, reports, attendance, project submissions, notifications,
     storage bucket, hardened signup trigger)
3. Enable email sign-up: **Authentication → Sign In / Up → Providers → Email**.
4. Set your site URL: **Authentication → URL Configuration** → your app URL.

Roles are handled via the `user_roles` table. The first registered account becomes
**admin**; admins grant instructor / staff roles from the UI.

---

## Available Scripts

| Script | Description |
|---|---|
| `bun run dev` | Start the development server (http://localhost:5173) |
| `bun run build` | Build the production bundle (Vite → Nitro) |
| `bun run preview` | Preview the production build |
| `bun run lint` | Run ESLint |
| `bun run format` | Format the codebase with Prettier |
| `bunx tsc --noEmit` | Type-check without emitting files |

---

## Project Structure

```
src/
├── routes/                  # TanStack Router file-based routes
│   ├── _authenticated/      # Pages requiring login
│   │   ├── admin.tsx        # Administration module
│   │   ├── dashboard.tsx    # Student dashboard
│   │   ├── courses/         # Catalogue + course workspace
│   │   └── quiz/            # Quiz attempt page
│   ├── auth.tsx             # Login / registration
│   └── index.tsx            # Landing page
├── components/              # React components (ui/ = shadcn primitives)
├── lib/                     # Auth context, activity logging, uploads
├── integrations/supabase/   # Supabase client + typed schema
└── styles.css               # Global styles (Tailwind)
supabase/
└── migrations/              # SQL schema + RLS policies
docs/
└── SRS.md                   # Software Requirements Specification
```

---

## Deployment

The build targets **Cloudflare Workers** by default (`nitro.config.ts`), and also runs
as a plain Node.js server. Full, beginner-friendly instructions (including the exact
Supabase keys and commands) are in **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

---

## Documentation

- **[DEPLOYMENT.md](./DEPLOYMENT.md)** — database setup + deployment guide
- **[docs/SRS.md](./docs/SRS.md)** — Software Requirements Specification

---

## Team

Project by the 6th-semester IT students of UIT, Burdwan University, session 2023-27:

- Ankita Ghosh (2023-3017)
- Vinit Kumar Sharma (2023-3018)
- Tanmay Joddar (2023-3020)
- Adrish Das (2023-3021)
- Neha Niyogi (2023-3022)

Under the guidance of **Mr. Dibyadeep Nandi**.
