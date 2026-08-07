import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  Download,
  FileText,
  GraduationCap,
  Save,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ROLE_LABEL, type AppRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Course Management System" },
      {
        name: "description",
        content: "User and role management, system activity, analytics and reports.",
      },
    ],
  }),
  component: AdminPage,
});

const ROLES: AppRole[] = ["admin", "staff", "instructor", "student"];

function AdminPage() {
  const { hasRole, loading, user } = useAuth();
  const navigate = useNavigate();
  const allowed = hasRole("admin");

  useEffect(() => {
    if (!loading && !allowed) navigate({ to: "/dashboard", replace: true });
  }, [loading, allowed, navigate]);

  if (loading || !allowed) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-semibold">
            <ShieldCheck className="size-7 text-primary" /> Administration
          </h1>
          <p className="mt-1 text-muted-foreground">
            Accounts, roles, activity audit and analytics — the D1/D2/D3 stores of the system.
          </p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="mt-8">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="overview">
            <BarChart3 className="mr-1 size-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="users">
            <UserCog className="mr-1 size-4" /> Users
          </TabsTrigger>
          <TabsTrigger value="activity">
            <Activity className="mr-1 size-4" /> Activity log
          </TabsTrigger>
          <TabsTrigger value="reports">
            <FileText className="mr-1 size-4" /> Reports
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <OverviewTab />
        </TabsContent>
        <TabsContent value="users">
          <UsersTab actorId={user?.id ?? ""} isAdmin={hasRole("admin")} />
        </TabsContent>
        <TabsContent value="activity">
          <ActivityTab />
        </TabsContent>
        <TabsContent value="reports">
          <ReportsTab actorId={user?.id ?? ""} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

type OverviewData = {
  students: number;
  instructors: number;
  staff: number;
  admins: number;
  courses: number;
  enrollments: number;
  departments: number;
  courseFill: { code: string; enrolled: number; capacity: number }[];
  workload: { name: string; courses: number }[];
  quizPerf: { title: string; avg: number; attempts: number }[];
  grading: { graded: number; pending: number };
  attendanceRate: number;
};

function OverviewTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async (): Promise<OverviewData> => {
      const [courses, enrollments, roles, submissions, assignments, attempts, quizzes, attendance] =
        await Promise.all([
          supabase.from("courses").select("*"),
          supabase.from("enrollments").select("course_id, student_id"),
          supabase.from("user_roles").select("user_id, role"),
          supabase.from("submissions").select("assignment_id, marks"),
          supabase.from("assignments").select("id, course_id"),
          supabase.from("quiz_attempts").select("quiz_id, score, total"),
          supabase.from("quizzes").select("id, course_id, title"),
          supabase.from("attendance").select("status"),
        ]);
      const profs = await supabase.from("profiles").select("id, full_name, department");

      const rolesByUser = new Map<string, string[]>();
      (roles.data ?? []).forEach((r) => {
        rolesByUser.set(r.user_id, [...(rolesByUser.get(r.user_id) ?? []), r.role]);
      });
      const countRole = (r: AppRole) =>
        Array.from(rolesByUser.values()).filter((rs) => rs.includes(r)).length;

      const enrByCourse = new Map<string, number>();
      (enrollments.data ?? []).forEach((e) =>
        enrByCourse.set(e.course_id, (enrByCourse.get(e.course_id) ?? 0) + 1),
      );
      const fillCount = new Set(
        (enrollments.data ?? []).map((e) => `${e.course_id}:${e.student_id}`),
      ).size;

      const nameOf = (id: string | null) =>
        (profs.data ?? []).find((p) => p.id === id)?.full_name ?? "Unassigned";
      const workloadMap = new Map<string, number>();
      (courses.data ?? []).forEach((c) => {
        const key = c.instructor_id ?? "unassigned";
        workloadMap.set(key, (workloadMap.get(key) ?? 0) + 1);
      });

      const quizMap = new Map((quizzes.data ?? []).map((q) => [q.id, q]));
      const perfMap = new Map<string, { sum: number; n: number }>();
      (attempts.data ?? []).forEach((a) => {
        const cur = perfMap.get(a.quiz_id) ?? { sum: 0, n: 0 };
        cur.sum += a.total > 0 ? (a.score / a.total) * 100 : 0;
        cur.n += 1;
        perfMap.set(a.quiz_id, cur);
      });

      const assignCount = (assignments.data ?? []).length;
      const graded = (submissions.data ?? []).filter((s) => s.marks !== null).length;
      const total = (submissions.data ?? []).length;
      const att = (attendance.data ?? []).length;
      const present = (attendance.data ?? []).filter((a) => a.status === "present").length;

      return {
        students: countRole("student"),
        instructors: countRole("instructor"),
        staff: countRole("staff"),
        admins: countRole("admin"),
        courses: (courses.data ?? []).length,
        enrollments: fillCount,
        departments: new Set((courses.data ?? []).map((c) => c.department)).size,
        courseFill: (courses.data ?? [])
          .map((c) => ({
            code: c.code,
            enrolled: enrByCourse.get(c.id) ?? 0,
            capacity: c.capacity,
          }))
          .sort((a, b) => b.enrolled - a.enrolled)
          .slice(0, 10),
        workload: Array.from(workloadMap.entries())
          .map(([id, n]) => ({ name: nameOf(id === "unassigned" ? null : id), courses: n }))
          .sort((a, b) => b.courses - a.courses)
          .slice(0, 10),
        quizPerf: Array.from(perfMap.entries())
          .map(([id, v]) => ({
            title: quizMap.get(id)?.title ?? "Untitled",
            avg: v.n ? Math.round(v.sum / v.n) : 0,
            attempts: v.n,
          }))
          .sort((a, b) => b.avg - a.avg)
          .slice(0, 10),
        grading: { graded, pending: total - graded },
        attendanceRate: att ? Math.round((present / att) * 100) : 0,
      };
    },
  });

  if (isLoading) return <Skeleton className="h-80 rounded-xl" />;
  if (!data) return null;

  const statCards = [
    { label: "Students", value: data.students },
    { label: "Instructors", value: data.instructors },
    { label: "Department staff", value: data.staff },
    { label: "Administrators", value: data.admins },
    { label: "Courses", value: data.courses },
    { label: "Enrollments", value: data.enrollments },
    { label: "Departments", value: data.departments },
    { label: "Attendance rate", value: `${data.attendanceRate}%` },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className="text-2xl font-semibold">{s.value}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">
                {s.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Course enrolment vs capacity</CardTitle>
            <CardDescription>D1 course monitoring — fill rate per course.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.courseFill.length === 0 ? (
              <p className="text-sm text-muted-foreground">No courses yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.courseFill}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="code" tick={{ fontSize: 11 }} interval={0} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="enrolled" radius={[4, 4, 0, 0]}>
                      {data.courseFill.map((c, i) => (
                        <Cell key={i} fill={c.enrolled >= c.capacity ? "#ef4444" : "#10b981"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Instructor workload</CardTitle>
            <CardDescription>Courses per instructor.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.workload.length === 0 ? (
              <p className="text-sm text-muted-foreground">No instructors assigned.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.workload} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="courses" fill="#6366f1" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quiz performance</CardTitle>
            <CardDescription>Average score (%) per quiz — D3 analytics.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.quizPerf.length === 0 ? (
              <p className="text-sm text-muted-foreground">No quiz attempts recorded.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quiz</TableHead>
                    <TableHead className="text-right">Avg %</TableHead>
                    <TableHead className="text-right">Attempts</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.quizPerf.map((q) => (
                    <TableRow key={q.title}>
                      <TableCell>{q.title}</TableCell>
                      <TableCell className="text-right font-medium">{q.avg}%</TableCell>
                      <TableCell className="text-right">{q.attempts}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Grading completion</CardTitle>
            <CardDescription>Assignment submissions evaluated by instructors.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm">
              <span>Evaluated</span>
              <Badge variant="secondary">{data.grading.graded}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm">
              <span>Awaiting evaluation</span>
              <Badge>{data.grading.pending}</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function UsersTab({ actorId, isAdmin }: { actorId: string; isAdmin: boolean }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const [profiles, roles] = await Promise.all([
        supabase.from("profiles").select("*").order("full_name"),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      const rolesByUser = new Map<string, string[]>();
      (roles.data ?? []).forEach((r) =>
        rolesByUser.set(r.user_id, [...(rolesByUser.get(r.user_id) ?? []), r.role]),
      );
      return { profiles: profiles.data ?? [], rolesByUser };
    },
  });

  const setRole = useMutation({
    mutationFn: async ({
      userId,
      role,
      remove,
    }: {
      userId: string;
      role: AppRole;
      remove?: boolean;
    }) => {
      if (remove) {
        const { error } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", userId)
          .eq("role", role);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
        if (error) throw error;
      }
      void logActivity(actorId, remove ? "role_revoked" : "role_granted", "user", userId, { role });
    },
    onSuccess: () => {
      toast.success("Role updated");
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from("profiles").delete().eq("id", userId);
      if (error) throw error;
      void logActivity(actorId, "account_removed", "user", userId);
    },
    onSuccess: () => {
      toast.success("Account removed");
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Skeleton className="h-80 rounded-xl" />;

  const profiles = (data?.profiles ?? [])
    .filter((p) => filter === "all" || (data?.rolesByUser.get(p.id) ?? []).includes(filter))
    .filter((p) => p.id !== actorId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["all", ...ROLES].map((r) => (
            <Button
              key={r}
              size="sm"
              variant={filter === r ? "default" : "outline"}
              onClick={() => setFilter(r)}
            >
              {r === "all" ? "All" : ROLE_LABEL[r as AppRole]}
            </Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Signups default to Student; the first account bootstraps as Administrator.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Roles</TableHead>
                {isAdmin && <TableHead className="w-56">Manage roles</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {profiles.map((p) => {
                const rs = data?.rolesByUser.get(p.id) ?? [];
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2 font-medium">
                        <GraduationCap className="size-4 text-muted-foreground" />
                        {p.full_name}
                      </div>
                      <p className="text-xs text-muted-foreground">{p.identifier ?? "—"}</p>
                    </TableCell>
                    <TableCell>{p.email}</TableCell>
                    <TableCell>{p.department ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {rs.map((r) => (
                          <Badge key={r} variant="secondary">
                            {ROLE_LABEL[r as AppRole]}
                          </Badge>
                        ))}
                        {rs.length === 0 && (
                          <span className="text-sm text-muted-foreground">None</span>
                        )}
                      </div>
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1">
                          {ROLES.map((r) =>
                            rs.includes(r) ? (
                              <Button
                                key={r}
                                size="sm"
                                variant="ghost"
                                disabled={setRole.isPending}
                                onClick={() =>
                                  setRole.mutate({ userId: p.id, role: r, remove: true })
                                }
                              >
                                −{" "}
                                {ROLE_LABEL[r]
                                  .replace("Department ", "")
                                  .replace("Administrator", "Admin")}
                              </Button>
                            ) : (
                              <Button
                                key={r}
                                size="sm"
                                variant="outline"
                                disabled={setRole.isPending}
                                onClick={() => setRole.mutate({ userId: p.id, role: r })}
                              >
                                +{" "}
                                {ROLE_LABEL[r]
                                  .replace("Department ", "")
                                  .replace("Administrator", "Admin")}
                              </Button>
                            ),
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={removeUser.isPending}
                            onClick={() => removeUser.mutate(p.id)}
                          >
                            Remove
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
              {profiles.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 5 : 4} className="text-sm text-muted-foreground">
                    No accounts match this filter.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function ActivityTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-activity"],
    queryFn: async () => {
      const [logs, profiles] = await Promise.all([
        supabase
          .from("activity_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("profiles").select("id, full_name"),
      ]);
      const nameOf = new Map((profiles.data ?? []).map((p) => [p.id, p.full_name]));
      return { logs: logs.data ?? [], nameOf };
    },
  });

  if (isLoading) return <Skeleton className="h-80 rounded-xl" />;

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.logs ?? []).map((l) => (
              <TableRow key={l.id}>
                <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                  {new Date(l.created_at).toLocaleString()}
                </TableCell>
                <TableCell>{data?.nameOf.get(l.actor_id ?? "") ?? "System"}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{l.action}</Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {l.entity_type}
                  {l.entity_id ? ` · ${l.entity_id.slice(0, 8)}` : ""}
                </TableCell>
                <TableCell className="max-w-md truncate text-sm text-muted-foreground">
                  {JSON.stringify(l.meta ?? {})}
                </TableCell>
              </TableRow>
            ))}
            {(data?.logs ?? []).length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-sm text-muted-foreground">
                  No activity recorded yet. Actions begin logging automatically as users work.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function ReportsTab({ actorId }: { actorId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-reports"],
    queryFn: async () => {
      const [reports, courses, enrollments, submissions] = await Promise.all([
        supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("courses").select("id, code, title, capacity"),
        supabase.from("enrollments").select("course_id"),
        supabase.from("submissions").select("marks"),
      ]);
      return {
        reports: reports.data ?? [],
        courses: courses.data ?? [],
        enrollments: enrollments.data ?? [],
        submissions: submissions.data ?? [],
      };
    },
  });

  const generate = useMutation({
    mutationFn: async () => {
      const analytics = await queryAnalyticsPayload();
      const title = `Analytics snapshot ${new Date().toLocaleDateString()}`;
      const { error } = await supabase.from("reports").insert({
        title,
        report_type: "analytics",
        payload: analytics,
        created_by: actorId,
      });
      if (error) throw error;
      void logActivity(actorId, "report_generated", "reports", undefined, { title });
    },
    onSuccess: () => {
      toast.success("Report archived");
      void qc.invalidateQueries({ queryKey: ["admin-reports"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reports").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-reports"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Skeleton className="h-80 rounded-xl" />;

  function exportCsv() {
    const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
    const rows: string[] = ["Category,Metric,Value"];
    (data?.courses ?? []).forEach((c) => {
      const enr = (data?.enrollments ?? []).filter((e) => e.course_id === c.id).length;
      rows.push(`${esc("Courses")},${esc(`${c.code} (${c.title})`)},${esc(`${enr}/${c.capacity} enrolled`)}`);
    });
    const graded = (data?.submissions ?? []).filter((s) => s.marks !== null).length;
    rows.push(`${esc("Submissions")},${esc("Graded")},${esc(String(graded))}`);
    rows.push(`${esc("Submissions")},${esc("Total")},${esc(String((data?.submissions ?? []).length))}`);
    const lastReport = data?.reports?.[0];
    if (lastReport?.payload) {
      let p: Record<string, unknown>;
      try {
        const raw = lastReport.payload;
        p = typeof raw === "string" ? JSON.parse(raw) : (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {});
      } catch {
        p = {};
      }
      if (p["quiz_attempts"] !== undefined) rows.push(`${esc("Quizzes")},${esc("Total attempts")},${esc(String(p["quiz_attempts"]))}`);
      if (p["attendance_present"] !== undefined) rows.push(`${esc("Attendance")},${esc("Present")},${esc(String(p["attendance_present"]))}`);
      if (p["attendance_total"] !== undefined) rows.push(`${esc("Attendance")},${esc("Total sessions")},${esc(String(p["attendance_total"]))}`);
      const roles = p["roles"] && typeof p["roles"] === "object" ? (p["roles"] as Record<string, unknown>) : {};
      Object.entries(roles).forEach(([role, count]) => {
        rows.push(`${esc("Roles")},${esc(role)},${esc(String(count ?? 0))}`);
      });
    }
    const csv = rows.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cms-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    void logActivity(actorId, "report_exported", "reports");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => generate.mutate()} disabled={generate.isPending}>
          <Save className="mr-1 size-4" /> Archive analytics snapshot
        </Button>
        <Button variant="outline" onClick={exportCsv}>
          <Download className="mr-1 size-4" /> Export CSV
        </Button>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Created</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.reports ?? []).map((r) => {
                function downloadSnapshot() {
                  let p: Record<string, unknown>;
                  try {
                    const raw = r.payload;
                    p = typeof raw === "string" ? JSON.parse(raw) : (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {});
                  } catch {
                    p = {};
                  }
                  const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
                  const rows: string[] = ["Category,Metric,Value"];
                  const courses = Array.isArray(p["courses"]) ? (p["courses"] as Array<Record<string, unknown>>) : [];
                  courses.forEach((c) => {
                    rows.push(`${esc("Courses")},${esc(String(c["code"] ?? ""))},${esc(`${c["enrolled"] ?? 0}/${c["capacity"] ?? 0} enrolled`)}`);
                  });
                  const roles = p["roles"] && typeof p["roles"] === "object" ? (p["roles"] as Record<string, unknown>) : {};
                  Object.entries(roles).forEach(([role, count]) => {
                    rows.push(`${esc("Roles")},${esc(role)},${esc(String(count ?? 0))}`);
                  });
                  rows.push(`${esc("Submissions")},${esc("Graded")},${esc(String(p["submissions_graded"] ?? 0))}`);
                  rows.push(`${esc("Submissions")},${esc("Total")},${esc(String(p["submissions_total"] ?? 0))}`);
                  rows.push(`${esc("Quizzes")},${esc("Total attempts")},${esc(String(p["quiz_attempts"] ?? 0))}`);
                  rows.push(`${esc("Attendance")},${esc("Present")},${esc(String(p["attendance_present"] ?? 0))}`);
                  rows.push(`${esc("Attendance")},${esc("Total sessions")},${esc(String(p["attendance_total"] ?? 0))}`);
                  if (p["generated_at"]) rows.push(`${esc("Meta")},${esc("Generated at")},${esc(new Date(String(p["generated_at"])).toLocaleString())}`);
                  const csv = rows.join("\r\n");
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `snapshot-${new Date(r.created_at).toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.title}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{r.report_type}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(r.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="sm" variant="ghost" onClick={downloadSnapshot}>
                        <Download className="mr-1 size-3" /> Download
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove.mutate(r.id)}
                        disabled={remove.isPending}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(data?.reports ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-sm text-muted-foreground">
                    No archived reports yet. Generate one from the button above.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

async function queryAnalyticsPayload() {
  const [courses, enrollments, roles, submissions, attempts, attendance] = await Promise.all([
    supabase.from("courses").select("*"),
    supabase.from("enrollments").select("course_id"),
    supabase.from("user_roles").select("role"),
    supabase.from("submissions").select("marks"),
    supabase.from("quiz_attempts").select("score, total"),
    supabase.from("attendance").select("status"),
  ]);
  const fill = new Map<string, number>();
  (enrollments.data ?? []).forEach((e) => fill.set(e.course_id, (fill.get(e.course_id) ?? 0) + 1));
  return {
    generated_at: new Date().toISOString(),
    courses: (courses.data ?? []).map((c) => ({
      code: c.code,
      title: c.title,
      enrolled: fill.get(c.id) ?? 0,
      capacity: c.capacity,
    })),
    roles: (roles.data ?? []).reduce<Record<string, number>>((acc, r) => {
      acc[r.role] = (acc[r.role] ?? 0) + 1;
      return acc;
    }, {}),
    submissions_graded: (submissions.data ?? []).filter((s) => s.marks !== null).length,
    submissions_total: (submissions.data ?? []).length,
    quiz_attempts: (attempts.data ?? []).length,
    attendance_present: (attendance.data ?? []).filter((a) => a.status === "present").length,
    attendance_total: (attendance.data ?? []).length,
  };
}
