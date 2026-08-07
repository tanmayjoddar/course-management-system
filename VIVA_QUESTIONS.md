# Course Management System — Viva Voce Preparation

---

## 1. PROJECT OVERVIEW

### Q1: What is this project about?
**Answer:** A full-stack **Course Management System (CMS)** for colleges/universities. It handles course creation, enrollment, assignments, quizzes, grading, attendance, timetable scheduling, and analytics — with role-based access for Admin, Staff, Instructor, and Student.

### Q2: What problem does it solve?
**Answer:** Replaces manual/paper-based course management with a centralized digital platform where:
- **Admin** manages users, roles, and system analytics
- **Staff** handles timetable scheduling and instructor allocation
- **Instructor** creates courses, uploads materials, grades assignments, marks attendance
- **Student** enrolls in courses, views materials, submits assignments, takes quizzes, tracks progress

### Q3: What is the tech stack?
**Answer:**

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19 + TypeScript |
| **Routing** | TanStack Router (file-based, type-safe) |
| **Server State** | TanStack Query (React Query) |
| **UI Components** | shadcn/ui (Radix UI + Tailwind CSS) |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **Backend** | Supabase (PostgreSQL + Auth + RLS) |
| **Build Tool** | Vite + Nitro |
| **Deployment** | Cloudflare Workers |
| **Package Manager** | Bun |
| **Language** | TypeScript (full stack) |

### Q4: What does each technology do in this project?
**Answer:**

| Technology | What it does (simple) |
|-----------|----------------------|
| **React 19** | Builds the user interface — every page, button, form is a React component |
| **TypeScript** | Adds type safety to JavaScript — catches errors before they happen (e.g., passing string where number expected) |
| **TanStack Router** | Handles page navigation — file structure defines routes (`courses/$courseId.tsx` = `/courses/:id`) |
| **TanStack Query** | Manages server data — fetches from Supabase, caches results, auto-refetches when data changes |
| **shadcn/ui** | Pre-built UI components (buttons, cards, tables, dialogs) — saves time, looks professional |
| **Radix UI** | Powers shadcn/ui under the hood — handles accessibility (keyboard nav, screen readers) |
| **Tailwind CSS** | Utility-first CSS framework — style components with class names like `className="bg-blue-500 p-4"` |
| **Recharts** | Creates charts/graphs for the analytics dashboard (bar charts, pie charts) |
| **Lucide React** | Icon library — provides icons like `GraduationCap`, `BookOpen`, `Download` used throughout the app |
| **Supabase** | Backend-as-a-service — provides database, authentication, file storage, and auto-generated API |
| **PostgreSQL** | The actual database — stores all data (users, courses, grades, attendance) in structured tables |
| **RLS** | Row Level Security — database-level rules that control who can read/write which rows |
| **Vite** | Frontend build tool — bundles React code for production, handles hot reload during development |
| **Nitro** | Server build tool — bundles the app for Cloudflare Workers deployment |
| **Cloudflare Workers** | Hosting platform — runs the app on servers worldwide (fast loading for all users) |
| **Bun** | Package manager + runtime — installs dependencies (`bun install`) and runs scripts (`bun run dev`) |
| **JWT** | JSON Web Token — authentication token stored in browser, proves user identity on every request |

---

## 2. DATABASE DESIGN

### Q4: How many tables are in the database?
**Answer:** **14 tables:**

| # | Table | Purpose |
|---|-------|---------|
| 1 | `profiles` | User profiles (name, email, department) |
| 2 | `user_roles` | Role assignments (admin/instructor/student/staff) |
| 3 | `courses` | Course details (code, title, capacity, instructor) |
| 4 | `enrollments` | Student-course enrollment mapping |
| 5 | `course_materials` | Uploaded study materials (files, links) |
| 6 | `assignments` | Assignment definitions (title, deadline, max marks) |
| 7 | `submissions` | Student assignment submissions |
| 8 | `quizzes` | Quiz definitions |
| 9 | `quiz_questions` | Individual quiz questions (MCQ) |
| 10 | `quiz_attempts` | Student quiz attempts and scores |
| 11 | `attendance` | Daily attendance records |
| 12 | `timetable` | Class schedule entries |
| 13 | `activity_logs` | Audit trail of all user actions |
| 14 | `reports` | Archived analytics snapshots |

### Q5: What are the relationships between tables?
**Answer:**

```
profiles (1) ──── (N) user_roles          [one user, many roles]
profiles (1) ──── (N) courses             [one instructor, many courses]
courses  (1) ──── (N) enrollments         [one course, many students]
courses  (1) ──── (N) course_materials    [one course, many materials]
courses  (1) ──── (N) assignments         [one course, many assignments]
courses  (1) ──── (N) quizzes             [one course, many quizzes]
courses  (1) ──── (N) attendance          [one course, many attendance records]
courses  (1) ──── (N) timetable           [one course, many schedule entries]
assignments (1) ── (N) submissions        [one assignment, many submissions]
quizzes   (1) ── (N) quiz_questions       [one quiz, many questions]
quizzes   (1) ── (N) quiz_attempts        [one quiz, many attempts]
enrollments is a junction table between profiles and courses (many-to-many)
```

### Q6: What is the `enrollments` table and why is it needed?
**Answer:** It's a **junction table** for the many-to-many relationship between students and courses. A student can enroll in many courses, and a course can have many students. The table stores:
- `student_id` (references profiles)
- `course_id` (references courses)
- `enrolled_at` (timestamp)
- Unique constraint prevents duplicate enrollment

### Q7: Why is `instructor_id` on the `courses` table instead of a separate mapping?
**Answer:** Per the SRS, each course has **exactly one instructor**. A separate junction table would be unnecessary overhead. The foreign key `courses.instructor_id → profiles.id` directly links them. If multiple instructors per course were needed later, we'd add a `course_instructors` junction table.

### Q8: What is the `activity_logs` table?
**Answer:** An **audit trail** that records every user action in the system. Columns:
- `actor_id` — who performed the action
- `action` — what was done (e.g., `course_created`, `grade_updated`, `enrollment_added`)
- `entity_type` — which table was affected
- `entity_id` — which specific record
- `metadata` — additional context (JSON)
- `created_at` — when it happened

**Use case:** Admin can see "Who changed this grade?" or "When did this student enroll?"

---

## 3. MIGRATIONS

### Q9: What are database migrations?
**Answer:** Migrations are **versioned SQL files** that track every change to the database schema. Each migration is a `.sql` file that:
- Creates/alters tables, columns, indexes
- Is applied once (Supabase tracks which migrations have run)
- Can be rolled back if needed
- Stored in `supabase/migrations/` folder

### Q10: How many migrations does this project have?
**Answer:**
- **Migration 1** (`20260731163259...sql`): Initial schema — creates all 14 tables, indexes, and basic RLS policies
- **Migration 2** (`20260801000000...sql`): Adds missing RLS policies for admin write access on `user_roles`

### Q11: How do migrations work in Supabase?
**Answer:**
1. Write SQL in `supabase/migrations/` folder
2. Run `supabase db push` or apply via Supabase SQL Editor
3. Supabase tracks applied migrations in `_supabase_migrations` table
4. Each migration runs **once** — never re-applied
5. Changes are **irreversible** unless you write a down migration

### Q12: What was the initial migration?
**Answer:** It created:
- All 14 tables with proper data types and constraints
- Foreign key relationships between tables
- Indexes on frequently queried columns (`user_id`, `course_id`, `instructor_id`)
- Basic RLS policies (SELECT for authenticated users)
- Trigger function for auto-creating profiles on user signup

### Q13: What was the second migration for?
**Answer:** Fixed missing RLS policies. The initial migration only granted SELECT on `user_roles`. The second migration added INSERT, UPDATE, DELETE policies so admins could manage roles. This is a common pattern — initial schema often needs policy refinements.

---

## 4. BACKEND (SUPABASE)

### Q14: How does the backend work?
**Answer:** There is **no custom backend server**. Supabase provides:
- **PostgreSQL Database** — stores all data
- **PostgREST API** — auto-generated REST API from table schema
- **Auth** — JWT-based authentication
- **RLS** — row-level security policies enforce authorization
- **Storage** — file uploads (course materials, submissions)

Every frontend query goes through:
```
React Component → Supabase Client → Supabase API → RLS Check → PostgreSQL
```

### Q15: How does Supabase generate an API?
**Answer:** Supabase uses **PostgREST** which introspects the PostgreSQL schema:
- Each table gets CRUD endpoints automatically
- `supabase.from("courses").select("*")` → `GET /rest/v1/courses?select=*`
- `supabase.from("courses").insert({...})` → `POST /rest/v1/courses`
- RLS policies are applied server-side — the API never bypasses them

### Q16: What is the Supabase client?
**Answer:** A JavaScript library that wraps the REST API:
```typescript
import { createClient } from "@supabase/supabase-js";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```
- Uses **publishable key** (not secret key) — safe for frontend
- Automatically attaches JWT to every request
- Handles token refresh, session management

### Q17: What is the difference between `anon` key and `service_role` key?
**Answer:**
| | Anon Key | Service Role Key |
|--|---------|-----------------|
| Used by | Frontend | Backend/Server |
| RLS | **Enforced** | **Bypassed** |
| Security | Safe to expose | Never expose to client |

In this system, frontend uses only the anon key. RLS ensures data security.

---

## 5. AUTHENTICATION & AUTHORIZATION

### Q18: How does authentication work?
**Answer:**
1. User enters email + password on login page
2. Supabase Auth verifies credentials against `auth.users` table
3. Returns JWT (access_token + refresh_token)
4. Token stored in browser (via Supabase client)
5. Every subsequent request includes the JWT
6. `useAuth()` hook provides user info and role checks

### Q19: What are the 4 roles in the system?
**Answer:**
| Role | Code | Permissions |
|------|------|------------|
| **Admin** | R-1 | User management, role assignment, system analytics, reports |
| **Instructor** | R-2 | Course content, assignments, grading, attendance marking |
| **Student** | R-3 | Course enrollment, material access, assignment submission, quiz taking |
| **Staff** | R-4 | Timetable scheduling, instructor allocation, student records, attendance |

### Q20: How does `hasRole()` work?
**Answer:**
- On login, `useAuth()` fetches user's roles from `user_roles` table
- `hasRole("admin")` checks if "admin" exists in the roles array
- Used for **conditional rendering**: `{hasRole("admin") && <AdminPanel />}`
- **Important:** This is client-side only — real security comes from RLS

### Q21: Can a user have multiple roles?
**Answer:** Yes. The `user_roles` table stores one row per role per user. A professor could be both `instructor` and `staff`. `hasRole()` checks if **any** of the user's roles match the required role.

### Q22: What is RLS?
**Answer:** **Row Level Security** is a PostgreSQL feature that restricts which rows a user can access. Every query (SELECT/INSERT/UPDATE/DELETE) is checked against defined policies. Even if frontend code is bypassed, the database rejects unauthorized queries.

### Q23: Give an example of an RLS policy.
**Answer:**
```sql
-- Only the instructor of a course can update attendance
CREATE POLICY "Instructor updates attendance"
ON attendance FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM courses
    WHERE courses.id = attendance.course_id
    AND courses.instructor_id = auth.uid()
  )
);
```
If the current user (`auth.uid()`) is not the instructor of that course, the UPDATE is rejected.

---

## 6. FRONTEND

### Q24: How is the frontend structured?
**Answer:**
```
src/
├── routes/
│   ├── __root.tsx              → Root layout (meta tags, font, favicon)
│   ├── index.tsx               → Landing page
│   ├── auth.tsx                → Login/Register page
│   └── _authenticated/         → Protected routes (requires login)
│       ├── admin.tsx           → Admin portal (4 tabs)
│       ├── dashboard.tsx       → Student dashboard
│       ├── instructor.tsx      → Instructor portal
│       ├── staff.tsx           → Staff portal
│       ├── courses/
│       │   ├── index.tsx       → Course list
│       │   └── $courseId.tsx   → Single course page (materials, assignments, attendance, grades, quizzes)
│       └── reports.tsx         → Reports page
├── components/
│   ├── SiteHeader.tsx          → Navigation header
│   └── ui/                     → shadcn/ui components
├── lib/
│   ├── auth.tsx                → Auth context + useAuth hook
│   ├── activity.tsx            → Activity logging helper
│   └── supabase/               → Supabase client + types
└── integrations/
    └── supabase/
        ├── client.ts           → Supabase client initialization
        └── types.ts            → Auto-generated TypeScript types
```

### Q25: What is TanStack Router?
**Answer:** A **type-safe, file-based routing** library for React.
- File structure = route structure (no manual route config)
- `_authenticated/` = layout route that wraps protected pages
- `$courseId.tsx` = dynamic route (like `:id` in Express)
- Full TypeScript inference for params, search params, loader data
- Built-in loading states and error boundaries

### Q26: What is TanStack Query?
**Answer:** A **server state management** library that handles:
- **Fetching** — `useQuery({ queryKey, queryFn })`
- **Caching** — data cached by queryKey, reused across components
- **Background refetch** — stale data refreshed automatically
- **Mutations** — `useMutation({ mutationFn, onSuccess })`
- **Invalidation** — `invalidateQueries()` forces refetch after mutations

Without it, you'd need manual `useState` + `useEffect` + loading/error handling for every API call.

### Q27: What is `queryKey`?
**Answer:** A unique identifier for cached data. Example: `["courses"]` or `["course", courseId]`.
- When queryKey changes → refetch happens automatically
- After a mutation → `invalidateQueries({ queryKey: ["courses"] })` marks cache as stale
- Ensures UI stays in sync with database

### Q28: What UI component library is used?
**Answer:** **shadcn/ui** — built on Radix UI primitives + Tailwind CSS.
- Components: Button, Card, Table, Tabs, Badge, Dialog, Input, Toast, Skeleton
- All **unstyled by default** — styled via Tailwind classes
- Accessible by default (ARIA attributes, keyboard navigation)
- Not a dependency — components are copied into the project

---

## 7. HOW EACH PORTAL WORKS

### Q29: What does the Admin portal do?
**Answer:** 4 tabs:
1. **Users** — Assign/change/remove roles for any user
2. **Activity** — View system-wide activity logs (who did what, when)
3. **Analytics** — Charts showing enrollment rates, role distribution, submission stats
4. **Reports** — Archive analytics snapshots, export as CSV

### Q30: What does the Staff portal do?
**Answer:**
1. **Timetable** — Create/manage class schedules (course, day, time, room)
2. **Instructor Allocation** — Assign instructors to unassigned courses
3. **Student Records** — View all enrolled students, manage enrollments

### Q31: What does the Instructor portal do?
**Answer:**
1. **My Courses** — Courses where `instructor_id = current_user`
2. **Materials** — Upload PDFs, links, files for each course
3. **Assignments** — Create assignments with deadlines and max marks
4. **Submissions** — View and grade student submissions
5. **Attendance** — Mark present/absent/late for enrolled students
6. **Quizzes** — Create quizzes with MCQ questions, view attempts

### Q32: What does the Student portal do?
**Answer:**
1. **Dashboard** — Overview of enrolled courses, upcoming deadlines
2. **Course Catalog** — Browse and enroll in available courses
3. **Materials** — View/download study materials
4. **Assignments** — Submit files/links before deadline
5. **Quizzes** — Take quizzes, view scores
6. **Grades** — View marks for all submissions
7. **Attendance** — View own attendance records

---

## 8. KEY FEATURES IN DETAIL

### Q33: How does course enrollment work?
**Answer:**
1. Student browses available courses (filtered by capacity)
2. Clicks "Enroll" → `INSERT INTO enrollments (student_id, course_id)`
3. **Duplicate check:** Unique constraint prevents double enrollment
4. **Capacity check:** RLS or trigger verifies `enrolled_count < capacity`
5. Student can drop course → `DELETE` their enrollment record

### Q34: How does attendance marking work?
**Answer:**
1. Instructor/Staff opens course → Attendance tab
2. System fetches enrolled students from `enrollments` table
3. For each student: select `present` / `absent` / `late`
4. On submit: bulk `INSERT` or `UPDATE` to `attendance` table
5. **RLS:** Only instructor of that course + staff can mark attendance

### Q35: How does grading work?
**Answer:**
1. Instructor opens course → Submissions tab
2. Views all student submissions for each assignment
3. Enters marks (out of max marks defined in assignment)
4. `UPDATE submissions SET marks = ? WHERE id = ?`
5. Student sees updated grade on their dashboard

### Q36: How does the quiz system work?
**Answer:**
1. Instructor creates quiz → adds MCQ questions with correct answers
2. Quiz stored in `quizzes` + `quiz_questions` tables
3. Student takes quiz → selects answers
4. Auto-grading: compare answers with correct ones, calculate score
5. Score stored in `quiz_attempts` table

---

## 9. DEPLOYMENT

### Q37: How is the app deployed?
**Answer:**
- **Build:** `bun run build` → Nitro bundles the app
- **Target:** Cloudflare Workers (serverless edge deployment)
- **Config:** `nitro.config.ts` sets `preset: "cloudflare-workers"`
- **Environment:** Supabase URL + anon key stored in Cloudflare env vars

### Q38: What is Nitro?
**Answer:** A build tool that bundles the app for different deployment targets. It:
- Processes the Vite-built frontend
- Generates serverless functions for Cloudflare Workers
- Handles asset optimization and code splitting
- Manages environment variables

### Q39: What is Cloudflare Workers?
**Answer:** A **serverless compute platform** that runs code at the edge (closest to users). Instead of a traditional server:
- Code runs in V8 isolates (lightweight, fast)
- Automatic scaling (handles any traffic)
- Global distribution (low latency worldwide)
- Pay-per-request pricing

---

## 10. SECURITY

### Q40: How is data secured?
**Answer:** **Three layers:**
1. **Authentication:** Supabase Auth (JWT tokens)
2. **Authorization:** Role-based (admin/staff/instructor/student)
3. **Database Security:** RLS policies enforced at PostgreSQL level

Even if someone bypasses the frontend, RLS prevents unauthorized database access.

### Q41: What prevents a student from changing another student's grade?
**Answer:** RLS policy on `submissions` table:
```sql
-- Only instructor of the course can update marks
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
Student's JWT doesn't match `instructor_id` → UPDATE rejected by database.

### Q42: What prevents unauthorized API access?
**Answer:**
- Supabase client uses **publishable key** (not secret key)
- Every request includes user's JWT
- RLS policies check `auth.uid()` against table data
- No direct database connection from frontend
- All queries go through Supabase API layer

---

## 11. SOFTWARE ENGINEERING CONCEPTS

### Q43: What is SQL vs NoSQL?
**Answer:**
- **SQL (PostgreSQL):** Structured tables, relationships, ACID transactions, complex queries
- **NoSQL (MongoDB):** Flexible documents, eventual consistency, horizontal scaling
- This system uses **SQL** because: relational data, need for RLS, complex joins

### Q44: What is ACID?
**Answer:** Database transaction properties:
- **Atomicity:** All or nothing (transaction either completes fully or not at all)
- **Consistency:** Data always valid (constraints, foreign keys maintained)
- **Isolation:** Concurrent transactions don't interfere with each other
- **Durability:** Committed data survives system crashes

### Q45: What is the N+1 query problem?
**Answer:** Fetching a list (1 query) then individual items (N queries). Example:
```
-- Bad (N+1): 1 query for courses + N queries for instructors
courses.forEach(c => fetchInstructor(c.instructor_id))

-- Good (single query with JOIN)
supabase.from("courses").select("*, profiles!instructor_id(full_name)")
```

### Q46: What is frontend vs backend validation?
**Answer:**
- **Frontend:** User experience (instant feedback, form validation)
- **Backend/RLS:** Actual security (enforced at database level)
- Frontend validation can be bypassed (browser dev tools) — RLS cannot

### Q47: What is optimistic update?
**Answer:** Updating UI **before** server confirms the change. Provides instant feedback. If server fails, revert to previous state. Not heavily used in this system (most mutations wait for server response).

### Q48: What is the difference between `useQuery` and `useMutation`?
**Answer:**
| | `useQuery` | `useMutation` |
|--|-----------|---------------|
| Purpose | Fetch/read data | Create/update/delete |
| Trigger | Auto on mount | Manual (button click) |
| Caching | Yes | No (but can invalidate queries) |
| Loading state | Built-in | Built-in |

---

## 12. LIMITATIONS & FUTURE SCOPE

### Q49: What are the current limitations?
**Answer:**
1. **Single instructor per course** (per SRS, but could extend)
2. **No real-time collaboration** (could add Supabase Realtime)
3. **No file versioning** (uploaded materials are static)
4. **No notification system** (email/SMS for deadlines)
5. **No offline support** (could add service worker/PWA)
6. **Limited analytics** (could add time-based trends, predictions)

### Q50: What features could be added in future?
**Answer:**
- **Real-time chat** between students and instructors
- **Push notifications** for deadlines and announcements
- **File versioning** for course materials
- **Plagiarism detection** for assignments
- **AI-powered analytics** (predict at-risk students)
- **Mobile app** (React Native or Flutter)
- **Multi-language support**
- **Parent portal** (view student progress)

---

## 13. SRS REQUIREMENTS MAPPING

### Q51: How does the system implement role-based requirements from SRS?
**Answer:**

| SRS Requirement | Implementation |
|----------------|----------------|
| R-1:1 (Admin manages users) | Admin portal → Users tab → role assignment |
| R-2:1 (Instructor manages content) | Instructor portal → Materials/Assignments tabs |
| R-2:2 (Instructor marks attendance) | Course page → Attendance tab (instructor + staff only) |
| R-3:1 (Student enrolls in courses) | Course catalog → Enroll button |
| R-4:1 (Staff handles scheduling) | Staff portal → Timetable + Instructor Allocation tabs |
| R-5:1 (System analytics) | Admin portal → Analytics tab (charts) |
| R-6:1 (Activity logging) | `activity_logs` table + Activity tab |

---

## 14. QUICK REFERENCE

| Term | Meaning |
|------|---------|
| RLS | Row Level Security — database-level access control |
| JWT | JSON Web Token — authentication token |
| R-1:1 | SRS requirement reference (Role 1, Requirement 1) |
| TanStack Query | Server state management library |
| TanStack Router | Type-safe file-based routing |
| Supabase | Open-source Firebase alternative (PostgreSQL + Auth + API) |
| PostgREST | Automatic REST API from PostgreSQL schema |
| Nitro | Build tool for serverless deployment |
| shadcn/ui | UI component library (Radix + Tailwind) |
| queryKey | Unique identifier for cached data |
| invalidateQueries | Force refetch of cached data |
| hasRole() | Client-side role check function |
| auth.uid() | Current user's UUID (used in RLS policies) |
| actorId | Current user's UUID (used for activity logging) |
