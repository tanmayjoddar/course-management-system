# Campus Connect Hub

### Course Management System

A full-stack, role-based **Course Management System** built with **React 19 + TypeScript** and **Supabase**. Designed for colleges and universities to manage the entire learning lifecycle — from course creation to grading.

**University Institute of Technology, Burdwan University**
**Paper:** PCC-IT651 Software Engineering Lab
**Semester:** 6th · **Session:** 2023–27

![React](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=white&style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript_5-3178C6?logo=typescript&logoColor=white&style=flat-square)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?logo=vite&logoColor=white&style=flat-square)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white&style=flat-square)

---

## Overview

Campus Connect Hub is a centralized platform that replaces manual/paper-based course management with a digital system. It provides dedicated portals for four user roles — **Admin**, **Staff**, **Instructor**, and **Student** — each with specific permissions enforced at the database level.

### Key Highlights

- **4 User Roles** with distinct permissions (Admin, Staff, Instructor, Student)
- **14 Database Tables** with relational integrity
- **Row-Level Security (RLS)** — authorization enforced at the database level
- **Real-time Analytics** with charts and CSV export
- **Activity Logging** — complete audit trail of all user actions
- **Zero Custom Backend** — Supabase handles everything (database, auth, API, storage)

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **UI** | React 19 | Component-based interface |
| **Language** | TypeScript 5 | Type safety across entire stack |
| **Routing** | TanStack Router | File-based, type-safe navigation |
| **State** | TanStack Query | Server data fetching, caching, sync |
| **Styling** | Tailwind CSS 4 | Utility-first CSS |
| **Components** | shadcn/ui + Radix UI | Accessible, pre-built UI primitives |
| **Charts** | Recharts | Analytics visualizations |
| **Icons** | Lucide React | Consistent iconography |
| **Backend** | Supabase | Database + Auth + API + Storage |
| **Database** | PostgreSQL | Relational data storage |
| **Security** | RLS Policies | Database-level access control |
| **Build** | Vite 8 + Nitro | Dev server + production bundler |
| **Deploy** | Cloudflare Workers | Serverless edge hosting |
| **Packages** | Bun | Fast package manager |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                             │
│  React 19 + TypeScript + TanStack Router + TanStack Query   │
│  shadcn/ui + Tailwind CSS + Recharts                        │
└─────────────────────┬───────────────────────────────────────┘
                      │ Supabase Client (JS SDK)
                      │ Every query includes JWT token
┌─────────────────────▼───────────────────────────────────────┐
│                      SUPABASE                               │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  PostgreSQL  │  │  Auth (JWT)  │  │  Storage (Files) │  │
│  │  14 tables   │  │  Email/Pass  │  │  Course materials │  │
│  │  RLS policies│  │  Sessions    │  │  Submissions      │  │
│  └─────────────┘  └──────────────┘  └──────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              PostgREST API (Auto-generated)          │  │
│  │  GET /rest/v1/courses  │  POST /rest/v1/enrollments  │  │
│  │  RLS policies enforced on every request              │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### How Data Flows

1. **User clicks a button** → React component calls `useQuery` or `useMutation`
2. **TanStack Query** sends request to Supabase client
3. **Supabase client** attaches JWT token and sends to Supabase API
4. **PostgREST** translates to SQL query
5. **RLS policies** check permissions (is this user allowed?)
6. **PostgreSQL** executes query and returns results
7. **Supabase client** returns data to React component
8. **TanStack Query** caches the result and updates UI

---

## Database Schema

### 14 Tables

| Table | Records | Purpose |
|-------|---------|---------|
| `profiles` | Users | Name, email, department |
| `user_roles` | Roles | Maps users to admin/instructor/student/staff |
| `courses` | Courses | Code, title, capacity, assigned instructor |
| `enrollments` | Mappings | Student ↔ Course (many-to-many) |
| `course_materials` | Files | PDFs, links, uploaded by instructor |
| `assignments` | Tasks | Title, deadline, max marks |
| `submissions` | Work | Student assignment submissions + grades |
| `quizzes` | Tests | Quiz definitions |
| `quiz_questions` | Questions | MCQ questions with options |
| `quiz_attempts` | Results | Student scores and answers |
| `attendance` | Records | Present / Absent / Late per student per day |
| `timetable` | Schedule | Class times, rooms, days |
| `activity_logs` | Audit | Who did what, when |
| `reports` | Snapshots | Archived analytics data |

### Relationships

```
profiles (1) ──── (N) user_roles
profiles (1) ──── (N) courses
courses  (1) ──── (N) enrollments
courses  (1) ──── (N) course_materials
courses  (1) ──── (N) assignments
courses  (1) ──── (N) quizzes
courses  (1) ──── (N) attendance
courses  (1) ──── (N) timetable
assignments (1) ── (N) submissions
quizzes   (1) ── (N) quiz_questions
quizzes   (1) ── (N) quiz_attempts
```

---

## Features by Role

### Admin Portal

| Feature | Description |
|---------|-------------|
| **User Management** | Assign/change/remove roles for any user |
| **Activity Logs** | View complete audit trail of system actions |
| **Analytics Dashboard** | Real-time charts (enrollment, grades, attendance) |
| **Reports** | Archive analytics snapshots, export as CSV |

### Staff Portal

| Feature | Description |
|---------|-------------|
| **Timetable** | Create/manage class schedules (day, time, room) |
| **Instructor Allocation** | Assign instructors to unassigned courses |
| **Student Records** | View all enrollments, manage student data |

### Instructor Portal

| Feature | Description |
|---------|-------------|
| **My Courses** | Courses assigned to this instructor |
| **Materials** | Upload PDFs, links, files for each course |
| **Assignments** | Create tasks with deadlines and max marks |
| **Submissions** | View and grade student work |
| **Attendance** | Mark present/absent/late for enrolled students |
| **Quizzes** | Create MCQ quizzes, view attempts and scores |

### Student Portal

| Feature | Description |
|---------|-------------|
| **Dashboard** | Overview of enrolled courses, upcoming deadlines |
| **Course Catalog** | Browse and enroll in available courses |
| **Materials** | View/download study materials |
| **Assignments** | Submit files/links before deadline |
| **Quizzes** | Take quizzes, view scores |
| **Grades** | View marks for all submissions |
| **Attendance** | View own attendance records |

---

## Security

### Three-Layer Protection

1. **Authentication** — Supabase Auth with JWT tokens
2. **Authorization** — Role-based access (admin/staff/instructor/student)
3. **Database Security** — Row-Level Security (RLS) policies

### Example: RLS Policy

```sql
-- Only the instructor of a course can update grades
CREATE POLICY "Instructor grades submissions"
ON submissions FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM courses
    WHERE courses.id = submissions.course_id
    AND courses.instructor_id = auth.uid()
  )
);
```

Even if someone bypasses the frontend, the database rejects unauthorized queries.

---

## Getting Started

### Prerequisites

- **Bun** (recommended) or Node.js 20+
- A free **[Supabase](https://supabase.com)** account

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/tanmayjoddar/course-management-system.git
cd course-management-system

# 2. Install dependencies
bun install

# 3. Configure environment
cp .env.example .env
# Edit .env with your Supabase credentials

# 4. Set up database
# Open Supabase SQL Editor and run:
#   supabase/migrations/20260731163259_*.sql
#   supabase/migrations/20260801000000_*.sql

# 5. Start development server
bun run dev
```

Open **http://localhost:5173**

> The first registered user automatically becomes the Administrator.

---

## Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` | Start development server |
| `bun run build` | Build for production |
| `bun run preview` | Preview production build |
| `bun run lint` | Run ESLint |
| `bun run format` | Format with Prettier |
| `bunx tsc --noEmit` | Type-check without emit |

---

## Project Structure

```
src/
├── routes/
│   ├── __root.tsx              Root layout (meta, fonts)
│   ├── index.tsx               Landing page
│   ├── auth.tsx                Login / Register
│   └── _authenticated/         Protected routes
│       ├── admin.tsx           Admin portal
│       ├── dashboard.tsx       Student dashboard
│       ├── instructor.tsx      Instructor portal
│       ├── staff.tsx           Staff portal
│       └── courses/
│           ├── index.tsx       Course catalog
│           └── $courseId.tsx   Course detail
├── components/
│   ├── SiteHeader.tsx          Navigation header
│   └── ui/                     shadcn/ui components
├── lib/
│   ├── auth.tsx                Auth context + useAuth
│   ├── activity.tsx            Activity logging
│   └── supabase/               Client + types
└── integrations/
    └── supabase/
        ├── client.ts           Supabase initialization
        └── types.ts            Auto-generated types
```

---

## SRS Requirements Mapping

| SRS ID | Requirement | Implementation |
|--------|-------------|----------------|
| R-1:1 | Admin manages users | Admin → Users tab → role assignment |
| R-2:1 | Instructor manages content | Instructor → Materials/Assignments tabs |
| R-2:2 | Instructor marks attendance | Course → Attendance tab (instructor + staff) |
| R-3:1 | Student enrolls in courses | Course catalog → Enroll button |
| R-4:1 | Staff handles scheduling | Staff → Timetable + Instructor Allocation |
| R-5:1 | System analytics | Admin → Analytics tab (Recharts) |
| R-6:1 | Activity logging | `activity_logs` table + Activity tab |

---

## Limitations & Future Scope

### Current Limitations
- Single instructor per course (per SRS, can be extended)
- No real-time collaboration (chat, live sessions)
- No file versioning for course materials
- No email/SMS notification system
- No offline support (PWA)

### Future Enhancements
- Real-time chat between students and instructors
- Push notifications for deadlines
- File versioning for materials
- Plagiarism detection
- AI-powered analytics (predict at-risk students)
- Mobile app (React Native)
- Multi-language support
- Parent portal

---

## Team

**6th Semester IT Students — UIT, Burdwan University (2023–27)**

| Name | Roll No |
|------|---------|
| Ankita Ghosh | 2023-3017 |
| Vinit Kumar Sharma | 2023-3018 |
| Tanmay Joddar | 2023-3020 |
| Adrish Das | 2023-3021 |
| Neha Niyogi | 2023-3022 |

Under the guidance of **Mr. Dibyadeep Nandi**
