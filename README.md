# Campus Connect Hub — Course Management System

A role-based **Course Management System** built with **TanStack Start (React 19)** and **Supabase**. It supports students, instructors, department staff, and administrators across the full learning lifecycle: course catalogues, enrollments, study materials, assignments, group projects, online quizzes, attendance tracking, reports, and administration.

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

## Tech Stack

This project is built using a modern, full-stack, type-safe architecture:

### Frontend & Routing
* **React (v19):** Core UI library for building component-based interfaces.
* **TanStack Start & TanStack Router:** Provides server-side rendering (SSR), API routes, and type-safe file-based routing.
* **TanStack Query (React Query):** Handles data fetching, caching, and state management.

### Backend & Database
* **Supabase (`@supabase/supabase-js`):** Serves as the Backend-as-a-Service (BaaS) providing:
  * **PostgreSQL:** Relational database for core data.
  * **Authentication:** User management integrated with database policies.
  * **Storage:** For uploading course materials and assignment submissions.
  * **Row-Level Security (RLS):** Secures data access directly at the database layer using the publishable key.

### Styling & UI Components
* **Tailwind CSS (v4):** Utility-first CSS framework for rapid styling (`@tailwindcss/vite`).
* **shadcn/ui (Radix UI):** Accessible, unstyled UI primitives (e.g., Dialog, Tabs, Popover) styled with Tailwind.
* **Lucide React:** Iconography.

### Tooling & Build
* **Vite (v8):** Fast build tool and development server.
* **TypeScript (v5.8):** Enforces static typing across the entire stack.
* **Zod:** Schema declaration and validation for forms and API endpoints.
* **React Hook Form:** Manages complex form state and validation.
* **Nitro:** The underlying server engine used by TanStack Start for deployment (currently configured with the Cloudflare Workers preset).

---

## Features

### Administrator
- Overview dashboard with platform analytics
- User and role management (promote students to instructor / staff / admin)
- Activity log and audit trail
- Report generation with CSV export

### Instructor
- Course creation, editing, and publishing
- Instructor allocation to courses
- Upload study materials and post announcements
- Assignment creation and grading
- Online quiz authoring (questions, scheduling, auto-grading)
- Attendance marking
- Group project evaluation (marks + feedback)

### Student
- Registration and course enrolment / drop
- Browse the course catalogue
- Access materials, announcements, and assignments
- Submit assignments and attempt quizzes
- View per-course progress
- Join project groups and submit work

### Department Staff
- Scheduling and record management
- View reports and activity logs

---

## Getting Started

### Prerequisites
- **Bun** (recommended) or Node.js 20+
- A free **Supabase** account (<https://supabase.com>)

### Installation & Setup

1. **Clone the repository:**
   ```sh
   git clone https://github.com/tanmayjoddar/course-management-system.git
   cd course-management-system
   ```

2. **Install dependencies:**
   ```sh
   bun install
   ```

3. **Configure Environment Variables:**
   Copy the `.env.example` file to `.env` and fill in your Supabase details (found in your Supabase project settings):
   ```sh
   cp .env.example .env
   ```

4. **Database Setup (Supabase):**
   * Create a project in the Supabase Dashboard.
   * Open the **SQL Editor** and run the following migrations in order:
     1. `supabase/migrations/20260731163259_c9dc32ec-8907-4f49-a0e4-8f8483d56211.sql`
     2. `supabase/migrations/20260801000000_fill_dfd_gaps.sql`
   * Enable Email Auth in **Authentication → Providers**.

5. **Run the development server:**
   ```sh
   bun run dev
   ```
   Open **http://localhost:5173**.
   *(Note: The first registered user automatically becomes the Administrator.)*

---

## Available Scripts

| Script | Description |
|---|---|
| `bun run dev` | Start the development server |
| `bun run build` | Build the production bundle |
| `bun run preview` | Preview the production build locally |
| `bun run lint` | Run ESLint |
| `bun run format` | Format the codebase with Prettier |
| `bunx tsc --noEmit` | Type-check without emitting files |


---

## Team

Project by the 6th-semester IT students of UIT, Burdwan University, session 2023-27:

- Ankita Ghosh (2023-3017)
- Vinit Kumar Sharma (2023-3018)
- Tanmay Joddar (2023-3020)
- Adrish Das (2023-3021)
- Neha Niyogi (2023-3022)

Under the guidance of **Mr. Dibyadeep Nandi**.
