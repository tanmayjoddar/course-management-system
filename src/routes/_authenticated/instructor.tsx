import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  BookOpen,
  ClipboardList,
  Users,
  Megaphone,
  GraduationCap,
  CheckCircle2,
  Clock,
  TrendingUp,
  Plus,
  ArrowRight,
  FileQuestion,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/instructor")({
  head: () => ({
    meta: [
      { title: "Instructor Portal — Course Management System" },
      {
        name: "description",
        content:
          "Your instructor workspace: manage courses, grade assignments, track student progress.",
      },
    ],
  }),
  component: InstructorPortal,
});

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color = "teal",
}: {
  icon: typeof BookOpen;
  label: string;
  value: number | string;
  sub?: string;
  color?: "teal" | "amber" | "green" | "indigo";
}) {
  const colors = {
    teal: "mint-gradient",
    amber: "bg-warning/15",
    green: "bg-success/15",
    indigo: "bg-primary/10",
  };
  return (
    <Card>
      <CardContent className="flex items-center gap-4 pt-6">
        <span
          className={`${colors[color]} grid size-11 shrink-0 place-items-center rounded-xl text-accent-foreground`}
        >
          <Icon className="size-5" />
        </span>
        <div>
          <p className="font-display text-2xl font-semibold leading-none">{value}</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          {sub && <p className="mt-0.5 text-[11px] text-muted-foreground">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function InstructorPortal() {
  const { user, profile, hasRole, loading } = useAuth();
  const navigate = useNavigate();
  const uid = user?.id ?? "";

  // Redirect if not an instructor
  useEffect(() => {
    if (!loading && !hasRole("instructor", "admin", "staff")) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [loading, hasRole, navigate]);

  const { data, isLoading } = useQuery({
    queryKey: ["instructor-portal", uid],
    enabled: !!uid,
    queryFn: async () => {
      const [courses, assignments, submissions, enrollments, profiles, announcements, quizzes, attempts] =
        await Promise.all([
          supabase.from("courses").select("*").eq("instructor_id", uid).order("code"),
          supabase.from("assignments").select("*, courses(code, title)").order("due_at"),
          supabase.from("submissions").select("*, assignments(title, course_id, max_marks)"),
          supabase.from("enrollments").select("course_id, student_id"),
          supabase.from("profiles").select("id, full_name, identifier, email"),
          supabase
            .from("announcements")
            .select("*, courses(code)")
            .order("created_at", { ascending: false })
            .limit(5),
          supabase.from("quizzes").select("id, course_id, title"),
          supabase.from("quiz_attempts").select("quiz_id, score, total, student_id"),
        ]);
      return {
        courses: courses.data ?? [],
        assignments: assignments.data ?? [],
        submissions: submissions.data ?? [],
        enrollments: enrollments.data ?? [],
        profiles: profiles.data ?? [],
        announcements: announcements.data ?? [],
        quizzes: quizzes.data ?? [],
        attempts: attempts.data ?? [],
      };
    },
  });

  const myCourseIds = new Set((data?.courses ?? []).map((c) => c.id));
  const myAssignments = (data?.assignments ?? []).filter((a) => myCourseIds.has(a.course_id));

  // Submissions for my assignments
  const mySubmissions = (data?.submissions ?? []).filter((s) =>
    myAssignments.some((a) => a.id === s.assignment_id),
  );
  const ungradedSubmissions = mySubmissions.filter((s) => s.marks === null);
  const gradedSubmissions = mySubmissions.filter((s) => s.marks !== null);

  // Student counts per course
  const studentsPerCourse = (data?.enrollments ?? []).reduce<Record<string, number>>((acc, e) => {
    if (myCourseIds.has(e.course_id)) acc[e.course_id] = (acc[e.course_id] ?? 0) + 1;
    return acc;
  }, {});
  const totalStudents = new Set(
    (data?.enrollments ?? []).filter((e) => myCourseIds.has(e.course_id)).map((e) => e.student_id),
  ).size;

  // Quiz stats
  const myQuizIds = new Set(
    (data?.quizzes ?? []).filter((q) => myCourseIds.has(q.course_id)).map((q) => q.id),
  );
  const myAttempts = (data?.attempts ?? []).filter((a) => myQuizIds.has(a.quiz_id));

  const nameOf = (id: string | null) =>
    id ? ((data?.profiles ?? []).find((p) => p.id === id)?.full_name ?? "Unknown") : "—";

  if (loading || isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-6 py-10">
        <Skeleton className="h-24 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="mint-gradient grid size-9 place-items-center rounded-lg text-accent-foreground">
              <BookOpen className="size-4" />
            </span>
            <h1 className="text-3xl font-semibold">Instructor Portal</h1>
          </div>
          <p className="mt-1 text-muted-foreground">
            Welcome, {profile?.full_name?.split(" ")[0] || "Instructor"} ·{" "}
            {profile?.department ?? ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/courses">
              <Plus className="size-4" /> New course
            </Link>
          </Button>
          <Button asChild>
            <Link to="/courses">
              Browse catalogue <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={BookOpen}
          label="Courses teaching"
          value={(data?.courses ?? []).length}
          color="teal"
        />
        <StatCard
          icon={Users}
          label="Total students"
          value={totalStudents}
          sub="across all courses"
          color="indigo"
        />
        <StatCard
          icon={Clock}
          label="Pending grading"
          value={ungradedSubmissions.length}
          sub="submissions awaiting marks"
          color="amber"
        />
        <StatCard
          icon={CheckCircle2}
          label="Graded"
          value={gradedSubmissions.length}
          sub="submissions evaluated"
          color="green"
        />
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Left column */}
        <div className="space-y-6">
          {/* My Courses */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>My courses</CardTitle>
                  <CardDescription>Courses where you are the assigned instructor.</CardDescription>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to="/courses">View all</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {(data?.courses ?? []).length === 0 && (
                <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  <BookOpen className="mx-auto mb-2 size-8 text-muted-foreground/50" />
                  No courses assigned yet.
                  <br />
                  <Link to="/courses" className="text-primary underline-offset-4 hover:underline">
                    Browse the catalogue
                  </Link>{" "}
                  and assign yourself as instructor.
                </div>
              )}
              {(data?.courses ?? []).map((c) => (
                <Link
                  key={c.id}
                  to="/courses/$courseId"
                  params={{ courseId: c.id }}
                  className="flex items-center justify-between rounded-lg border border-border px-4 py-3 transition-colors hover:bg-secondary"
                >
                  <span>
                    <span className="font-medium">{c.title}</span>
                    <span className="ml-2 text-sm text-muted-foreground">{c.code}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      <Users className="mr-1 size-3" />
                      {studentsPerCourse[c.id] ?? 0} students
                    </Badge>
                    <Badge variant="outline">Sem {c.semester}</Badge>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Pending Grading */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="size-4 text-warning" />
                Pending grading
              </CardTitle>
              <CardDescription>
                Submissions waiting for marks — {ungradedSubmissions.length} total.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {ungradedSubmissions.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  🎉 All submissions have been graded!
                </p>
              )}
              {ungradedSubmissions.slice(0, 8).map((s) => {
                const assignment = myAssignments.find((a) => a.id === s.assignment_id);
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{assignment?.title ?? "Assignment"}</p>
                      <p className="text-xs text-muted-foreground">
                        {assignment?.courses?.code ?? "—"} · Submitted by{" "}
                        {nameOf(s.student_id)}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link
                        to="/courses/$courseId"
                        params={{ courseId: assignment?.course_id ?? "" }}
                      >
                        Grade
                      </Link>
                    </Button>
                  </div>
                );
              })}
              {ungradedSubmissions.length > 8 && (
                <p className="text-center text-xs text-muted-foreground">
                  +{ungradedSubmissions.length - 8} more — open each course to grade all.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Quiz Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileQuestion className="size-4 text-primary" />
                Quiz activity
              </CardTitle>
              <CardDescription>Attempts across your quizzes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(data?.quizzes ?? []).filter((q) => myCourseIds.has(q.course_id)).length === 0 && (
                <p className="text-sm text-muted-foreground">No quizzes created yet.</p>
              )}
              {(data?.quizzes ?? [])
                .filter((q) => myCourseIds.has(q.course_id))
                .map((q) => {
                  const qAttempts = myAttempts.filter((a) => a.quiz_id === q.id);
                  const avg =
                    qAttempts.length > 0
                      ? Math.round(
                          qAttempts.reduce(
                            (sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0),
                            0,
                          ) / qAttempts.length,
                        )
                      : null;
                  return (
                    <div
                      key={q.id}
                      className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm"
                    >
                      <p className="font-medium">{q.title}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{qAttempts.length} attempts</Badge>
                        {avg !== null && (
                          <Badge
                            variant={avg >= 60 ? "default" : "destructive"}
                            className="text-xs"
                          >
                            {avg}% avg
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
            </CardContent>
          </Card>

          {/* Announcements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="size-4 text-primary" />
                Recent announcements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(data?.announcements ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">No announcements yet.</p>
              )}
              {(data?.announcements ?? []).map((n) => (
                <div key={n.id} className="rounded-lg border border-border px-4 py-3 text-sm">
                  <p className="font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {n.courses?.code ? `${n.courses.code} · ` : ""}
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Performance snapshot */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="size-4 text-success" />
                Assignment performance
              </CardTitle>
              <CardDescription>Graded submission statistics.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {myAssignments.map((a) => {
                const subs = mySubmissions.filter((s) => s.assignment_id === a.id);
                const graded = subs.filter((s) => s.marks !== null);
                const avg =
                  graded.length > 0
                    ? Math.round(
                        graded.reduce((sum, s) => sum + (s.marks ?? 0), 0) / graded.length,
                      )
                    : null;
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{a.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.courses?.code} · {subs.length} submissions · {graded.length} graded
                      </p>
                    </div>
                    {avg !== null && (
                      <Badge variant="secondary">
                        {avg}/{a.max_marks} avg
                      </Badge>
                    )}
                  </div>
                );
              })}
              {myAssignments.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No assignments published yet. Open a course to create one.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Student roster preview */}
      {totalStudents > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="size-4 text-primary" />
              Enrolled students
            </CardTitle>
            <CardDescription>
              Students across all your courses — {totalStudents} unique.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(data?.courses ?? []).map((c) => {
                const enrolled = (data?.enrollments ?? []).filter((e) => e.course_id === c.id);
                return (
                  <Link
                    key={c.id}
                    to="/courses/$courseId"
                    params={{ courseId: c.id }}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm transition-colors hover:bg-secondary"
                  >
                    <span>
                      <p className="font-medium">{c.code}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{c.title}</p>
                    </span>
                    <Badge variant="secondary">{enrolled.length} students</Badge>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
