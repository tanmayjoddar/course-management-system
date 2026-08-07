# Course Management System — Probable Interview Questions

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Database Design](#database-design)
3. [Authentication & Authorization](#authentication--authorization)
4. [Row Level Security (RLS)](#row-level-security-rls)
5. [TanStack Router](#tanstack-router)
6. [TanStack Query](#tanstack-query)
7. [Supabase](#supabase)
8. [Frontend & React](#frontend--react)
9. [State Management & Data Flow](#state-management--data-flow)
10. [Feature-Specific Questions](#feature-specific-questions)
11. [Software Engineering Concepts](#software-engineering-concepts)

---

## System Architecture

### Q1: What is the overall architecture of this system?

**Answer:** It's a **client-side rendered SPA** with a **serverless backend** using Supabase.

- **Frontend:** React 19 + TypeScript, TanStack Router, TanStack Query
- **Backend:** Supabase (PostgreSQL database, Auth, Row Level Security)
- **Deployment:** Cloudflare Workers (via Nitro build preset)
- **No custom API server** — all logic lives in the database (RLS policies, SQL functions)

### Q2: Why did you choose Supabase over a custom backend?

**Answer:**
- **Built-in Auth** — no need to write login/register logic
- **Row Level Security** — authorization enforced at database level, not just frontend
- **Realtime** — available for future features (live attendance, chat)
- **Auto-generated API** — Supabase client generates typed queries from DB schema
- **Free tier** — sufficient for a college project

### Q3: What is the role of Nitro in this project?

**Answer:** Nitro is the build tool that bundles the app for deployment targets. In this project, it's configured for **Cloudflare Workers** (serverless edge deployment). It handles:
- Asset bundling
- Server-side rendering (if needed)
- Environment variable management

---

## Database Design

### Q4: What are the main tables in your database?

**Answer:**

| Table | Purpose |
|-------|---------|
| `profiles` | User profile data (name, email, department) |
| `user_roles` | Maps users to roles (admin, instructor, student, staff) |
| `courses` | Course details (code, title, capacity, instructor) |
| `enrollments` | Student-course enrollment records |
| `course_materials` | Uploaded study materials (files, links) |
| `assignments` | Assignment definitions (title, deadline, marks) |
| `submissions` | Student assignment submissions |
| `quizzes` | Quiz definitions |
| `quiz_questions` | Individual quiz questions |
| `quiz_attempts` | Student quiz attempts and scores |
| `attendance` | Daily attendance records |
| `timetable` | Class schedule entries |
| `activity_logs` | Audit trail of all user actions |
| `reports` | Archived analytics snapshots |

### Q5: What is the relationship between `user_roles` and `profiles`?

**Answer:**
- `profiles.id` = `auth.users.id` (Supabase auth table)
- `user_roles.user_id` → references `profiles.id`
- **One user can have multiple roles** (stored as separate rows)
- Example: A user can be both `instructor` and `staff`

### Q6: Why is `instructor_id` stored on the `courses` table instead of a separate instructor-course mapping?

**Answer:**
- In this system, **each course has exactly one instructor** (per SRS requirement)
- A many-to-many table would be overkill
- If we needed multiple instructors per course, we'd use a junction table like `course_instructors`
- Current design simplifies queries — `SELECT * FROM courses WHERE instructor_id = ?`

### Q7: What is the `activity_logs` table and why is it needed?

**Answer:**
- Stores an **audit trail** of all user actions (login, enrollment, grade updates, etc.)
- Columns: `actor_id`, `action`, `entity_type`, `entity_id`, `metadata`, `created_at`
- **Use cases:**
  - Admin monitoring ("Who changed this grade?")
  - Debugging ("When did this student enroll?")
  - Security ("Any unauthorized access attempts?")

---

## Authentication & Authorization

### Q8: How does authentication work in this system?

**Answer:**
- Uses **Supabase Auth** (JWT-based)
- User signs in → Supabase returns `access_token` and `refresh_token`
- Tokens stored in browser (localStorage/cookies via Supabase client)
- `useAuth()` hook provides: `user`, `loading`, `hasRole()`
- **No custom backend** — Supabase handles session management

### Q9: What is the difference between Authentication and Authorization?

**Answer:**
- **Authentication** = "Who are you?" (login, identity verification)
- **Authorization** = "What can you do?" (role-based permissions)
- In this system:
  - Auth: Supabase Auth (email/password)
  - Authz: Role-based (admin > staff > instructor > student) enforced via RLS

### Q10: How does `hasRole()` work?

**Answer:**
- The `useAuth()` hook fetches the user's roles from `user_roles` table on login
- `hasRole("admin")` checks if the user has that role in the roles array
- Used in components: `{hasRole("admin") && <AdminPanel />}`
- **Client-side only** — real security comes from RLS policies

### Q11: Can a user have multiple roles? How is that handled?

**Answer:**
- Yes — `user_roles` stores one row per role per user
- Example: A professor might be `instructor` + `staff`
- `hasRole()` checks if ANY of the user's roles match the required role
- UI: Different tabs/sections shown based on role

---

## Row Level Security (RLS)

### Q12: What is Row Level Security and why is it important?

**Answer:**
- **RLS** = database-level access control (PostgreSQL feature)
- Every `SELECT`, `INSERT`, `UPDATE`, `DELETE` is checked against a policy
- **Even if frontend code is bypassed**, the database rejects unauthorized queries
- Example: A student cannot update another student's grades — RLS blocks it

### Q13: Give an example of an RLS policy in your system.

**Answer:**
```sql
-- Only the instructor of a course can update attendance
CREATE POLICY "Instructor updates attendance"
ON attendance
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM courses
    WHERE courses.id = attendance.course_id
    AND courses.instructor_id = auth.uid()
  )
);
```
**Logic:** The `USING` clause runs on every UPDATE. If the current user (`auth.uid()`) is not the instructor of that course, the update is rejected.

### Q14: What happens if you forget to add an RLS policy?

**Answer:**
- If RLS is **enabled** on a table with **no policies**, the table is **completely inaccessible** (default deny)
- If RLS is **disabled**, the table is **fully accessible** to all authenticated users
- **Best practice:** Enable RLS on all tables, add explicit policies for each operation

### Q15: Why do you have separate policies for SELECT, INSERT, UPDATE, DELETE?

**Answer:**
- Different roles have different permissions per operation
- Example for `courses` table:
  - **SELECT:** Everyone (students need to see courses)
  - **INSERT:** Only admin/staff (create new courses)
  - **UPDATE:** Only instructor of that course + admin
  - **DELETE:** Only admin
- Granular control = better security

### Q16: How does the `auth.uid()` function work in RLS?

**Answer:**
- `auth.uid()` returns the **UUID of the currently authenticated user**
- Supabase injects this from the JWT token
- Used in RLS policies to check ownership
- Example: `USING (user_id = auth.uid())` — only allow access to own data

---

## TanStack Router

### Q17: What is TanStack Router and why did you choose it?

**Answer:**
- **Type-safe routing** for React (replaces React Router)
- **File-based routing** — file structure = route structure
- **Nested layouts** — `_authenticated/` layout wraps protected routes
- **Loader functions** — fetch data before rendering (optional)
- **Search params validation** — type-safe URL query parameters

### Q18: What does the `_authenticated` folder prefix mean?

**Answer:**
- The `_` prefix means it's a **layout route** (not a navigable page)
- `_authenticated/` wraps all child routes with auth protection
- Inside this layout:
  - Checks if user is logged in
  - Redirects to `/auth` if not
  - Provides auth context to all child components
- Example structure:
  ```
  _authenticated/
    admin.tsx        → /admin
    dashboard.tsx    → /dashboard
    courses/
      index.tsx      → /courses
      $courseId.tsx  → /courses/:id
  ```

### Q19: What is `$courseId.tsx` and what does `$` mean?

**Answer:**
- `$` = **dynamic route parameter** (like `:id` in Express)
- `$courseId.tsx` matches `/courses/abc-123`
- The param is accessed via `useParams()` hook
- Example: `const { courseId } = useParams()`
- TanStack Router **validates params at compile time** (type-safe)

### Q20: What is the difference between TanStack Router and React Router?

**Answer:**
| Feature | React Router | TanStack Router |
|---------|-------------|-----------------|
| Type safety | Limited | Full (inferred types) |
| File-based routing | Manual config | Automatic |
| Search params | String only | Type-validated |
| Nested layouts | Manual | Built-in |
| Loading states | Basic | Built-in loaders |
| Devtools | Basic | Rich inspection |

---

## TanStack Query

### Q21: What is TanStack Query (React Query) and why use it?

**Answer:**
- **Server state management** library for React
- Handles: **fetching, caching, deduplication, background refetching, pagination**
- **Without Query:** Manual `useState` + `useEffect` + loading/error states
- **With Query:** `useQuery({ queryKey: [...], queryFn: () => supabase... })`
- Automatically handles loading, error, cache invalidation, stale data

### Q22: What is `queryKey` and why does it matter?

**Answer:**
- `queryKey` = unique identifier for cached data
- Example: `["courses"]` or `["course", courseId]`
- **When queryKey changes** → refetch happens automatically
- **On mutation success** → `invalidateQueries({ queryKey: ["courses"] })` refetches stale data
- Ensures UI is always in sync with database

### Q23: What is the difference between `useQuery` and `useMutation`?

**Answer:**
| | `useQuery` | `useMutation` |
|--|-----------|---------------|
| Purpose | Fetch/read data | Create/update/delete data |
| Trigger | Auto on mount | Manual (on button click) |
| Caching | Yes | No (but can invalidate queries) |
| Example | `useQuery({ queryKey: ["courses"], queryFn: fetchCourses })` | `useMutation({ mutationFn: createCourse })` |

### Q24: What is `invalidateQueries` and when do you use it?

**Answer:**
- Tells React Query that cached data is **stale** and needs refetching
- Used after mutations (create/update/delete) to keep UI in sync
- Example:
  ```ts
  const createCourse = useMutation({
    mutationFn: (data) => supabase.from("courses").insert(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      // This refetches the courses list so the new course appears
    }
  });
  ```

### Q25: What happens when `queryKey` contains a variable like `courseId`?

**Answer:**
- Query is **per-variable** — each unique courseId has its own cache entry
- Example: `["course", "abc"]` and `["course", "xyz"]` are separate cached entries
- When `courseId` changes (navigation), React Query automatically:
  1. Shows cached data for new ID (if available)
  2. Fetches fresh data in background
  3. Updates UI when data arrives

---

## Supabase

### Q26: What is Supabase and what does it provide?

**Answer:**
- **Open-source Firebase alternative** built on PostgreSQL
- Provides:
  - **Database** — PostgreSQL with real-time capabilities
  - **Auth** — Email/password, OAuth, magic links
  - **Storage** — File uploads (images, documents)
  - **Edge Functions** — Serverless Deno functions
  - **Realtime** — Live data subscriptions
  - **Auto-generated API** — REST/GraphQL from table schema

### Q27: How does the Supabase client connect to the database?

**Answer:**
- Client uses **publishable key** (not secret key)
- Every query goes through Supabase API → checks RLS → executes SQL
- The user's JWT is attached to every request
- **No direct database connection** from frontend — all via API layer
- Example:
  ```ts
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("instructor_id", user.id);
  ```

### Q28: What is the difference between `select("*")` and `select("id, title")`?

**Answer:**
- `select("*")` — fetches all columns (slower, more data transfer)
- `select("id, title")` — fetches only specified columns (faster, less data)
- **Performance:** Always select only columns you need
- **RLS still applies** — even with `*`, only accessible rows are returned

### Q29: How do file uploads work in Supabase?

**Answer:**
- Use `supabase.storage.from("bucket").upload(path, file)`
- Files stored in Supabase Storage (S3-compatible)
- Access via public URL or signed URL
- In this system: course materials, assignment submissions, profile pictures

---

## Frontend & React

### Q30: What is the component structure of the admin portal?

**Answer:**
```
admin.tsx
├── AdminPage (main layout with Tabs)
│   ├── UsersTab (role management)
│   ├── ActivityTab (activity logs)
│   ├── AnalyticsTab (charts + stats)
│   └── ReportsTab (archive + export)
├── queryAnalyticsPayload() (fetches all stats)
└── exportCsv() (generates CSV)
```

### Q31: What is the difference between controlled and uncontrolled components?

**Answer:**
- **Controlled:** Form value managed by React state (`useState`)
  - `<Input value={name} onChange={(e) => setName(e.target.value)} />`
- **Uncontrolled:** Form value managed by DOM (ref)
  - `<input ref={inputRef} />`
- In this system: Most forms are **controlled** (React state)

### Q32: What are the UI components used (shadcn/ui)?

**Answer:**
- Built on **Radix UI** primitives + **Tailwind CSS**
- Components used: `Button`, `Card`, `Table`, `Tabs`, `Badge`, `Dialog`, `Input`, `Toast`, `Skeleton`
- All are **unstyled** by default — styled via Tailwind classes
- Accessible by default (ARIA attributes, keyboard navigation)

### Q33: Why use `useEffect` for data fetching instead of just calling fetch in render?

**Answer:**
- Calling fetch in render causes **infinite re-renders** (fetch → state change → re-render → fetch again)
- `useEffect` runs **after render** and can have dependency array
- Better: Use `useQuery` (TanStack Query) which handles this automatically
- `useQuery` also provides caching, deduplication, background refetch

### Q34: What is the purpose of `useQueryClient` in mutations?

**Answer:**
- `useQueryClient()` gives access to the QueryClient instance
- After mutation, call `invalidateQueries()` to mark cached data as stale
- This triggers automatic refetch of affected queries
- Example: After creating a course, invalidate `["courses"]` to refresh the list

---

## State Management & Data Flow

### Q35: How is authentication state managed?

**Answer:**
- `useAuth()` hook provides:
  - `user` — current Supabase user object
  - `loading` — whether auth state is being determined
  - `hasRole(role)` — check if user has specific role
- Context provided at `_authenticated` layout level
- All child components access via `useAuth()`

### Q36: Where does the `actorId` come from and why is it passed around?

**Answer:**
- `actorId` = `user.id` (current user's UUID)
- Used for:
  - **RLS policies** — Supabase uses `auth.uid()` automatically
  - **Activity logging** — `logActivity(actorId, action, entity)`
  - **Creating records** — `created_by: actorId`
- Passed as prop to avoid multiple `useAuth()` calls in the same component

### Q37: What is the difference between local state and server state?

**Answer:**
| | Local State | Server State |
|--|------------|--------------|
| Source | `useState` in component | Database (via API) |
| Example | `const [isOpen, setIsOpen] = useState(false)` | `const { data: courses } = useQuery(...)` |
| Sync | Manual | Automatic (React Query) |
| Sharing | Props/context | Query cache |

### Q38: How does optimistic update work?

**Answer:**
- Update UI **before** server confirms the change
- If server fails → revert to previous state
- Provides instant feedback (feels faster)
- Example: Marking attendance — checkbox toggles immediately, then syncs
- In Supabase: Not heavily used (most mutations wait for server response)

---

## Feature-Specific Questions

### Q39: How does the attendance system work?

**Answer:**
1. **Instructor/Staff** opens course → Attendance tab
2. Fetches enrolled students via `enrollments` table
3. For each student: select `present`/`absent`/`late`
4. On submit: bulk `INSERT` or `UPDATE` to `attendance` table
5. **RLS:** Only instructor of that course + staff can mark attendance
6. **SRS compliance:** Per R-2:2 (instructor) and R-4:1 (staff)

### Q40: How does the grading system work?

**Answer:**
1. **Instructor** opens a course → selects an assignment
2. Views all submissions for that assignment
3. Enters marks for each submission
4. On save: `UPDATE submissions SET marks = ? WHERE id = ?`
5. **RLS:** Only instructor of the course can update marks
6. Student views grades via their dashboard

### Q41: How does the quiz system work?

**Answer:**
1. **Instructor** creates quiz with questions (MCQ/short answer)
2. Quiz stored in `quizzes` + `quiz_questions` tables
3. **Student** takes quiz → answers stored in `quiz_attempts`
4. Auto-grading for MCQ (score calculated in query)
5. **Time limit:** Optional (start time + duration stored)
6. **RLS:** Students can only see published quizzes, instructors can manage

### Q42: How does the timetable/scheduling feature work?

**Answer:**
1. **Staff** creates timetable entries (course, day, time, room)
2. Stored in `timetable` table
3. **Conflict detection:** Check for overlapping entries (same room/time)
4. **Students** view timetable filtered by their enrolled courses
5. **Instructors** view timetable filtered by their assigned courses
6. **SRS:** Per R-4:1 (staff handles scheduling)

### Q43: How does the course enrollment process work?

**Answer:**
1. Student views available courses (`courses` table)
2. Clicks "Enroll" → `INSERT INTO enrollments (student_id, course_id)`
3. **Capacity check:** `enrolled_count < capacity` (enforced via RLS or trigger)
4. **Duplicate check:** Cannot enroll twice (unique constraint)
5. **RLS:** Any student can insert their own enrollment
6. **Drop:** Student can unenroll (DELETE their enrollment)

### Q44: How does the analytics dashboard work?

**Answer:**
- `queryAnalyticsPayload()` fetches from multiple tables in parallel:
  - `courses` + `enrollments` → enrollment rates
  - `user_roles` → role distribution
  - `submissions` → grading stats
  - `quiz_attempts` → quiz performance
  - `attendance` → attendance rates
- Displayed as charts (Recharts: BarChart, PieChart)
- **Archive:** Save snapshot as JSON to `reports` table
- **Export:** Generate CSV from current data

### Q45: How does the instructor portal show "My Courses"?

**Answer:**
- Query: `SELECT * FROM courses WHERE instructor_id = ?`
- `instructor_id` is set when:
  1. Course is created by an instructor (auto-assigned)
  2. Admin/staff assigns an instructor to a course
  3. Instructor self-assigns (if course has no instructor)
- **RLS:** Instructor can only see/update their own courses

---

## Software Engineering Concepts

### Q46: What is the difference between SQL and NoSQL? Which one does this system use?

**Answer:**
- **SQL (PostgreSQL):** Structured tables, relationships, ACID transactions
- **NoSQL (MongoDB):** Flexible documents, eventual consistency
- This system uses **SQL** (PostgreSQL via Supabase)
- **Why:** Relational data (users → courses → enrollments), need for RLS, complex queries

### Q47: What is ACID and why does it matter?

**Answer:**
- **Atomicity:** All or nothing (transaction either completes fully or not at all)
- **Consistency:** Data always valid (constraints, foreign keys)
- **Isolation:** Concurrent transactions don't interfere
- **Durability:** Committed data survives crashes
- **Why important:** Grade updates, enrollment, attendance — must be reliable

### Q48: What is the N+1 query problem and how do you avoid it?

**Answer:**
- **N+1:** Fetching a list (1 query) then individual items (N queries)
- Example: Fetch courses, then for each course fetch instructor name
- **Solution:** Use `JOIN` or `select()` with related tables
  ```ts
  // Bad (N+1)
  courses.forEach(c => fetchInstructor(c.instructor_id))
  
  // Good (single query)
  supabase.from("courses").select("*, profiles!instructor_id(full_name)")
  ```

### Q49: What is the difference between frontend and backend validation?

**Answer:**
| | Frontend | Backend (RLS/DB) |
|--|---------|-----------------|
| Purpose | UX (instant feedback) | Security (actual protection) |
| Bypassed? | Yes (browser dev tools) | No (enforced at DB level) |
| Example | "Email is required" (client-side) | `NOT NULL` constraint (database) |

**In this system:** Frontend validation = user experience, RLS = actual security

### Q50: What are the limitations of this system?

**Answer:**
1. **No real-time collaboration** (could add Supabase Realtime)
2. **No file versioning** (uploaded materials are static)
3. **Limited analytics** (could add more charts, time-based trends)
4. **No notification system** (email/SMS for deadlines)
5. **No offline support** (could add service worker/PWA)
6. **Single instructor per course** (per SRS, but could extend)

---

## Quick Reference — Key Terms

| Term | Meaning |
|------|---------|
| RLS | Row Level Security — database-level access control |
| JWT | JSON Web Token — authentication token |
| R-1:1 | SRS requirement reference (Role 1, Requirement 1) |
| TanStack Query | Server state management library |
| TanStack Router | Type-safe file-based routing |
| Supabase | Open-source Firebase alternative |
| queryKey | Unique identifier for cached data |
| invalidateQueries | Force refetch of cached data |
| hasRole() | Client-side role check function |
| actorId | Current user's UUID (for logging) |
