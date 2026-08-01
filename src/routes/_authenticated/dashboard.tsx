import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ClipboardList, FileQuestion, Users, Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ROLE_LABEL } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Course Management System" },
      {
        name: "description",
        content:
          "Your personalised academic dashboard: courses, assignments, quizzes and announcements.",
      },
      { property: "og:title", content: "Dashboard — Course Management System" },
      {
        property: "og:description",
        content: "Track courses, pending assignments, quiz results and announcements.",
      },
    ],
  }),
  component: Dashboard,
});

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof BookOpen;
  label: string;
  value: number | string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 pt-6">
        <span className="mint-gradient grid size-11 place-items-center rounded-lg text-accent-foreground">
          <Icon className="size-5" />
        </span>
        <div>
          <p className="font-display text-2xl font-semibold leading-none">{value}</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Dashboard() {
  const { user, profile, role, hasRole } = useAuth();
  const uid = user?.id ?? "";

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", uid, role],
    enabled: !!uid,
    queryFn: async () => {
      const [enrollments, courses, assignments, attempts, announcements, submissions] =
        await Promise.all([
          supabase.from("enrollments").select("course_id, courses(*)").eq("student_id", uid),
          supabase.from("courses").select("*").order("code"),
          supabase.from("assignments").select("*, courses(code, title)").order("due_at"),
          supabase
            .from("quiz_attempts")
            .select("*, quizzes(course_id, title)")
            .eq("student_id", uid),
          supabase
            .from("announcements")
            .select("*, courses(code)")
            .order("created_at", { ascending: false })
            .limit(5),
          supabase.from("submissions").select("assignment_id, marks").eq("student_id", uid),
        ]);
      return {
        enrollments: enrollments.data ?? [],
        courses: courses.data ?? [],
        assignments: assignments.data ?? [],
        attempts: attempts.data ?? [],
        announcements: announcements.data ?? [],
        submissions: submissions.data ?? [],
      };
    },
  });

  const myCourseIds = new Set((data?.enrollments ?? []).map((e) => e.course_id));
  const teaching = (data?.courses ?? []).filter((c) => c.instructor_id === uid);
  const isStudent = hasRole("student");
  const submittedIds = new Set((data?.submissions ?? []).map((s) => s.assignment_id));
  const pending = (data?.assignments ?? []).filter(
    (a) => myCourseIds.has(a.course_id) && !submittedIds.has(a.id),
  );

  const progress = isStudent
    ? (data?.enrollments ?? [])
        .map((e) => {
          const cid = e.course_id;
          const courseAssignments = (data?.assignments ?? []).filter((a) => a.course_id === cid);
          const mySubs = (data?.submissions ?? []).filter((s) =>
            courseAssignments.some((a) => a.id === s.assignment_id),
          );
          const graded = mySubs.filter((s) => s.marks !== null);
          const avgGrade = graded.length
            ? Math.round(graded.reduce((sum, s) => sum + (s.marks ?? 0), 0) / graded.length)
            : null;
          const attempts = (data?.attempts ?? []).filter((a) => a.quizzes?.course_id === cid);
          const quizAvg = attempts.length
            ? Math.round(
                attempts.reduce(
                  (sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0),
                  0,
                ) / attempts.length,
              )
            : null;
          return {
            course: e.courses,
            total: courseAssignments.length,
            submitted: mySubs.length,
            avgGrade,
            quizAvg,
          };
        })
        .filter((p) => p.course)
    : [];

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">
            Welcome, {profile?.full_name?.split(" ")[0] || "there"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {role ? ROLE_LABEL[role] : "No role assigned"}
            {profile?.department ? ` · ${profile.department}` : ""}
            {profile?.identifier ? ` · ${profile.identifier}` : ""}
          </p>
        </div>
        <Button asChild>
          <Link to="/courses">Browse course catalogue</Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {isStudent ? (
              <>
                <StatCard icon={BookOpen} label="Enrolled courses" value={myCourseIds.size} />
                <StatCard icon={ClipboardList} label="Pending assignments" value={pending.length} />
                <StatCard
                  icon={FileQuestion}
                  label="Quizzes attempted"
                  value={data?.attempts.length ?? 0}
                />
                <StatCard
                  icon={Megaphone}
                  label="Announcements"
                  value={data?.announcements.length ?? 0}
                />
              </>
            ) : (
              <>
                <StatCard
                  icon={BookOpen}
                  label={hasRole("instructor") ? "Courses teaching" : "Total courses"}
                  value={hasRole("instructor") ? teaching.length : (data?.courses.length ?? 0)}
                />
                <StatCard
                  icon={ClipboardList}
                  label="Assignments"
                  value={data?.assignments.length ?? 0}
                />
                <StatCard
                  icon={Users}
                  label="Departments"
                  value={new Set((data?.courses ?? []).map((c) => c.department)).size}
                />
                <StatCard
                  icon={Megaphone}
                  label="Announcements"
                  value={data?.announcements.length ?? 0}
                />
              </>
            )}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>{isStudent ? "My courses" : "Courses"}</CardTitle>
                <CardDescription>
                  {isStudent
                    ? "Courses you are currently enrolled in."
                    : hasRole("instructor")
                      ? "Courses assigned to you."
                      : "All courses in the system."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {(isStudent
                  ? (data?.enrollments ?? []).map((e) => e.courses).filter(Boolean)
                  : hasRole("instructor")
                    ? teaching
                    : (data?.courses ?? [])
                ).map((c) =>
                  c ? (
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
                      <Badge variant="secondary">Sem {c.semester}</Badge>
                    </Link>
                  ) : null,
                )}
                {(isStudent ? myCourseIds.size === 0 : (data?.courses.length ?? 0) === 0) && (
                  <p className="text-sm text-muted-foreground">
                    Nothing here yet. Visit the catalogue to get started.
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              {isStudent && (
                <Card>
                  <CardHeader>
                    <CardTitle>Pending assignments</CardTitle>
                    <CardDescription>Not yet submitted.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {pending.length === 0 && (
                      <p className="text-sm text-muted-foreground">Nothing pending. Well done.</p>
                    )}
                    {pending.slice(0, 5).map((a) => (
                      <Link
                        key={a.id}
                        to="/courses/$courseId"
                        params={{ courseId: a.course_id }}
                        className="block rounded-lg border border-border px-4 py-3 text-sm hover:bg-secondary"
                      >
                        <p className="font-medium">{a.title}</p>
                        <p className="text-muted-foreground">
                          {a.courses?.code} ·{" "}
                          {a.due_at ? new Date(a.due_at).toLocaleDateString() : "No due date"}
                        </p>
                      </Link>
                    ))}
                  </CardContent>
                </Card>
              )}

              {isStudent && progress.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>My progress</CardTitle>
                    <CardDescription>
                      Per-course summaries — L2 3.2 academic output.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {progress.map((p) => (
                      <div
                        key={p.course.id}
                        className="rounded-lg border border-border px-4 py-3 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-medium">{p.course.title}</p>
                          <span className="text-xs text-muted-foreground">{p.course.code}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Assignments: {p.submitted}/{p.total} submitted
                          </span>
                          {p.avgGrade !== null && <span>Avg grade: {p.avgGrade}</span>}
                          {p.quizAvg !== null && <span>Quiz avg: {p.quizAvg}%</span>}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Announcements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(data?.announcements ?? []).length === 0 && (
                    <p className="text-sm text-muted-foreground">No announcements yet.</p>
                  )}
                  {(data?.announcements ?? []).map((n) => (
                    <div key={n.id} className="rounded-lg border border-border px-4 py-3 text-sm">
                      <p className="font-medium">{n.title}</p>
                      <p className="text-muted-foreground">{n.body}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {n.courses?.code ? `${n.courses.code} · ` : ""}
                        {new Date(n.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
