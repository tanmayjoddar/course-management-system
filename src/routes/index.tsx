import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  ClipboardCheck,
  Users,
  CalendarClock,
  ShieldCheck,
  FileQuestion,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Course Management System — UIT, Burdwan University" },
      {
        name: "description",
        content:
          "A role-based platform for course enrollment, learning materials, assignments, grading, project groups and online quizzes.",
      },
      { property: "og:title", content: "Course Management System — UIT, Burdwan University" },
      {
        property: "og:description",
        content:
          "Enroll in courses, submit assignments, attempt quizzes and track academic progress in one place.",
      },
    ],
  }),
  component: Index,
});

const MODULES = [
  {
    icon: ShieldCheck,
    title: "Administrator",
    body: "Manage user accounts, assign roles and monitor enrollment and workload across departments.",
  },
  {
    icon: BookOpen,
    title: "Instructor",
    body: "Create courses, upload lecture material, publish assignments and record grades with feedback.",
  },
  {
    icon: ClipboardCheck,
    title: "Student",
    body: "Browse the catalogue, enroll, submit assignments, attempt quizzes and track progress.",
  },
  {
    icon: CalendarClock,
    title: "Department Staff",
    body: "Build class timetables, allocate instructors and maintain departmental records.",
  },
  {
    icon: Users,
    title: "Project Groups",
    body: "Form teams, assign project topics and monitor collaborative submissions.",
  },
  {
    icon: FileQuestion,
    title: "Examination",
    body: "Schedule online quizzes with auto-evaluated objective questions and instant scores.",
  },
];

function Index() {
  const { user } = useAuth();

  return (
    <>
      <section className="hero-gradient relative overflow-hidden text-ink-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1.15fr_1fr] md:py-28">
          <div>
            <Badge className="bg-ink-foreground/15 text-ink-foreground hover:bg-ink-foreground/20">
              PCC-IT651 · Software Engineering Lab
            </Badge>
            <h1 className="mt-5 text-4xl font-bold leading-[1.05] md:text-6xl">
              Course Management System
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-foreground/80 md:text-lg">
              One centralised platform for enrollment, learning materials, assignments, grading,
              project groups and online examinations — built around the roles of the department.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link to={user ? "/dashboard" : "/auth"}>
                  {user ? "Go to dashboard" : "Get started"}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              {user && (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
                >
                  <Link to="/courses">Browse courses</Link>
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 self-center">
            {[
              { k: "Roles supported", v: "4" },
              { k: "Core modules", v: "6" },
              { k: "Auto-graded quizzes", v: "Yes" },
              { k: "Access control", v: "Row-level" },
            ].map((s) => (
              <div
                key={s.k}
                className="rounded-xl border border-ink-foreground/15 bg-ink-foreground/5 p-5"
              >
                <p className="font-display text-2xl font-semibold">{s.v}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-ink-foreground/60">{s.k}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-semibold">Functional modules</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Every requirement from the specification maps to a working module with its own permissions
          and screens.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <Card key={m.title} className="transition-shadow hover:shadow-[var(--shadow-lift)]">
              <CardHeader>
                <span className="mint-gradient grid size-10 place-items-center rounded-lg text-accent-foreground">
                  <m.icon className="size-5" />
                </span>
                <CardTitle className="pt-2 text-lg">{m.title}</CardTitle>
                <CardDescription>{m.body}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-secondary/50">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-16 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Project team</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              6th Semester, Information Technology · Under the guidance of Mr. Dibyadeep Nandi
            </p>
          </div>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {[
              "Ankita Ghosh — 2023-3017",
              "Vinit Kumar Sharma — 2023-3018",
              "Tanmay Joddar — 2023-3020",
              "Adrish Das — 2023-3021",
              "Neha Niyogi — 2023-3022",
            ].map((m) => (
              <li key={m} className="surface px-4 py-3">
                {m}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
