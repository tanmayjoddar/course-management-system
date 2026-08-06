import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Building,
  CalendarDays,
  Clock,
  DoorOpen,
  GraduationCap,
  Library,
  Pencil,
  Plus,
  Save,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export const Route = createFileRoute("/_authenticated/staff")({
  head: () => ({
    meta: [
      { title: "Department Portal — Course Management System" },
      {
        name: "description",
        content:
          "Department Staff portal: manage class schedules, allocate instructors, and maintain student records.",
      },
    ],
  }),
  component: StaffPage,
});

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function StaffPage() {
  const { hasRole, loading, user } = useAuth();
  const navigate = useNavigate();
  const allowed = hasRole("staff");

  useEffect(() => {
    if (!loading && !allowed) navigate({ to: "/dashboard", replace: true });
  }, [loading, allowed, navigate]);

  if (loading || !allowed) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-semibold">
            <Building className="size-7 text-amber-500" />
            Department Portal
          </h1>
          <p className="mt-1 text-muted-foreground">
            Manage class schedules, allocate instructors, and maintain departmental records.
          </p>
        </div>
        <Badge variant="secondary" className="text-sm">
          Department Staff
        </Badge>
      </div>

      <Tabs defaultValue="timetable" className="mt-2">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="timetable">
            <CalendarDays className="mr-1 size-4" /> Timetable
          </TabsTrigger>
          <TabsTrigger value="instructors">
            <UserCheck className="mr-1 size-4" /> Instructor Allocation
          </TabsTrigger>
          <TabsTrigger value="records">
            <Users className="mr-1 size-4" /> Student Records
          </TabsTrigger>
        </TabsList>

        <TabsContent value="timetable" className="mt-6">
          <TimetableTab actorId={user?.id ?? ""} />
        </TabsContent>
        <TabsContent value="instructors" className="mt-6">
          <InstructorAllocationTab actorId={user?.id ?? ""} />
        </TabsContent>
        <TabsContent value="records" className="mt-6">
          <StudentRecordsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── Timetable Tab ────────────────────────────────────────────────────────────

type ScheduleRow = {
  id: string;
  course_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
  courses: { code: string; title: string; department: string } | null;
};

function TimetableTab({ actorId }: { actorId: string }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ScheduleRow | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["staff-schedules"],
    queryFn: async () => {
      const [schedulesRes, coursesRes] = await Promise.all([
        supabase
          .from("schedules")
          .select("*, courses(code, title, department)")
          .order("day_of_week")
          .order("start_time"),
        supabase.from("courses").select("id, code, title, department").order("code"),
      ]);
      return {
        schedules: (schedulesRes.data ?? []) as ScheduleRow[],
        courses: coursesRes.data ?? [],
      };
    },
  });

  const deleteSchedule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("schedules").delete().eq("id", id);
      if (error) throw error;
      void logActivity(actorId, "schedule_deleted", "schedule", id);
    },
    onSuccess: () => {
      toast.success("Class removed from timetable");
      void qc.invalidateQueries({ queryKey: ["staff-schedules"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Skeleton className="h-80 rounded-xl" />;

  // Group by day
  const byDay = new Map<number, ScheduleRow[]>();
  (data?.schedules ?? []).forEach((s) => {
    byDay.set(s.day_of_week, [...(byDay.get(s.day_of_week) ?? []), s]);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Class Schedule</h2>
          <p className="text-sm text-muted-foreground">
            Create and update class timetables for all courses.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          <Plus className="mr-1 size-4" /> Add Class Slot
        </Button>
      </div>

      {showForm && (
        <ScheduleForm
          courses={data?.courses ?? []}
          initial={editing}
          actorId={actorId}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditing(null);
            void qc.invalidateQueries({ queryKey: ["staff-schedules"] });
          }}
        />
      )}

      {[1, 2, 3, 4, 5, 6].map((day) => {
        const slots = byDay.get(day) ?? [];
        if (slots.length === 0) return null;
        return (
          <div key={day}>
            <h3 className="mb-3 flex items-center gap-2 text-base font-medium text-muted-foreground">
              <CalendarDays className="size-4" />
              {DAYS[day - 1]}
            </h3>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <Clock className="mr-1 inline size-3.5" /> Time
                      </TableHead>
                      <TableHead>
                        <Library className="mr-1 inline size-3.5" /> Course
                      </TableHead>
                      <TableHead>
                        <DoorOpen className="mr-1 inline size-3.5" /> Room
                      </TableHead>
                      <TableHead>Dept</TableHead>
                      <TableHead className="w-24" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {slots.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-sm">
                          {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">
                            {s.courses?.code ?? "—"} · {s.courses?.title ?? "—"}
                          </p>
                        </TableCell>
                        <TableCell>{s.room ?? "—"}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{s.courses?.department ?? "—"}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
                                setEditing(s);
                                setShowForm(true);
                              }}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              disabled={deleteSchedule.isPending}
                              onClick={() => deleteSchedule.mutate(s.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        );
      })}

      {(data?.schedules ?? []).length === 0 && !showForm && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <CalendarDays className="size-10 text-muted-foreground/40" />
            <p className="text-muted-foreground">No class slots scheduled yet.</p>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="mr-1 size-4" /> Schedule First Class
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ─── Schedule Form ────────────────────────────────────────────────────────────

function ScheduleForm({
  courses,
  initial,
  actorId,
  onClose,
  onSaved,
}: {
  courses: { id: string; code: string; title: string }[];
  initial: ScheduleRow | null;
  actorId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [courseId, setCourseId] = useState(initial?.course_id ?? "");
  const [day, setDay] = useState(initial?.day_of_week ?? 1);
  const [start, setStart] = useState(initial?.start_time?.slice(0, 5) ?? "09:00");
  const [end, setEnd] = useState(initial?.end_time?.slice(0, 5) ?? "10:00");
  const [room, setRoom] = useState(initial?.room ?? "");
  const [busy, setBusy] = useState(false);

  async function handleSave() {
    if (!courseId) {
      toast.error("Please select a course");
      return;
    }
    if (start >= end) {
      toast.error("End time must be after start time");
      return;
    }
    setBusy(true);
    const payload = {
      course_id: courseId,
      day_of_week: day,
      start_time: start,
      end_time: end,
      room: room || null,
    };
    let error;
    if (initial) {
      ({ error } = await supabase.from("schedules").update(payload).eq("id", initial.id));
      if (!error) void logActivity(actorId, "schedule_updated", "schedule", initial.id, payload);
    } else {
      ({ error } = await supabase.from("schedules").insert(payload));
      if (!error) void logActivity(actorId, "schedule_created", "schedule", undefined, payload);
    }
    setBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(initial ? "Schedule updated!" : "Class slot added!");
      onSaved();
    }
  }

  const inputCls =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <Card className="border-2 border-primary/20 bg-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <span>{initial ? "Edit Class Slot" : "Add New Class Slot"}</span>
          <Button size="icon" variant="ghost" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </CardTitle>
        <CardDescription>
          Set the day, time, room, and course for this class slot.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5 lg:col-span-1">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Course
            </label>
            <select
              className={inputCls}
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">— Select course —</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Day of Week
            </label>
            <select
              className={inputCls}
              value={day}
              onChange={(e) => setDay(Number(e.target.value))}
            >
              {DAYS.map((d, i) => (
                <option key={i} value={i + 1}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Room / Classroom
            </label>
            <input
              className={inputCls}
              type="text"
              placeholder="e.g. Room 301"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Start Time
            </label>
            <input
              className={inputCls}
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              End Time
            </label>
            <input
              className={inputCls}
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <Button onClick={handleSave} disabled={busy}>
            <Save className="mr-1 size-4" />
            {busy ? "Saving…" : initial ? "Update Slot" : "Add to Timetable"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Instructor Allocation Tab ────────────────────────────────────────────────

function InstructorAllocationTab({ actorId }: { actorId: string }) {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["staff-instructor-alloc"],
    queryFn: async () => {
      const [coursesRes, roleRows] = await Promise.all([
        supabase
          .from("courses")
          .select("id, code, title, department, semester, instructor_id")
          .order("code"),
        supabase.from("user_roles").select("user_id").eq("role", "instructor"),
      ]);
      const instructorIds = (roleRows.data ?? []).map((r) => r.user_id);
      const profilesRes =
        instructorIds.length > 0
          ? await supabase
              .from("profiles")
              .select("id, full_name, department")
              .in("id", instructorIds)
          : { data: [] };
      const profileMap = new Map(
        (profilesRes.data ?? []).map((p) => [p.id, p]),
      );
      return {
        courses: coursesRes.data ?? [],
        instructors: instructorIds.map((uid) => ({
          id: uid,
          name: profileMap.get(uid)?.full_name ?? "Unknown",
          dept: profileMap.get(uid)?.department ?? "—",
        })),
      };
    },
  });

  const assign = useMutation({
    mutationFn: async ({
      courseId,
      instructorId,
    }: {
      courseId: string;
      instructorId: string | null;
    }) => {
      const { error } = await supabase
        .from("courses")
        .update({ instructor_id: instructorId })
        .eq("id", courseId);
      if (error) throw error;
      void logActivity(actorId, "instructor_assigned", "course", courseId, { instructorId });
    },
    onSuccess: () => {
      toast.success("Instructor allocation updated");
      void qc.invalidateQueries({ queryKey: ["staff-instructor-alloc"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Skeleton className="h-80 rounded-xl" />;

  const instructorMap = new Map(
    (data?.instructors ?? []).map((i) => [i.id, i.name]),
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Instructor Allocation</h2>
        <p className="text-sm text-muted-foreground">
          Assign instructors to courses. Changes are saved immediately.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead>Current Instructor</TableHead>
                <TableHead className="w-64">Assign Instructor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.courses ?? []).map((course) => (
                <TableRow key={course.id}>
                  <TableCell>
                    <p className="font-medium">{course.code}</p>
                    <p className="text-xs text-muted-foreground">{course.title}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{course.department}</Badge>
                  </TableCell>
                  <TableCell>Sem {course.semester}</TableCell>
                  <TableCell>
                    {course.instructor_id ? (
                      <span className="flex items-center gap-1 text-sm">
                        <UserCheck className="size-3.5 text-primary" />
                        {instructorMap.get(course.instructor_id) ?? "Unknown"}
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Unassigned</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <select
                      className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      value={course.instructor_id ?? ""}
                      disabled={assign.isPending}
                      onChange={(e) =>
                        assign.mutate({
                          courseId: course.id,
                          instructorId: e.target.value || null,
                        })
                      }
                    >
                      <option value="">— Unassign —</option>
                      {(data?.instructors ?? []).map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name} ({i.dept})
                        </option>
                      ))}
                    </select>
                  </TableCell>
                </TableRow>
              ))}
              {(data?.courses ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-sm text-muted-foreground">
                    No courses found. Create courses first.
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

// ─── Student Records Tab ──────────────────────────────────────────────────────

function StudentRecordsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["staff-student-records"],
    queryFn: async () => {
      // Profiles and enrollments are readable by all authenticated users.
      // user_roles is RLS-restricted (own row only unless admin/staff policy applied).
      // Strategy: fetch all profiles + enrollments + courses, then find all
      // profiles that have at least one enrollment → those are the students.
      const [profilesRes, enrollmentsRes, coursesRes] = await Promise.all([
        supabase.from("profiles").select("id, full_name, email, department, identifier"),
        supabase.from("enrollments").select("student_id, course_id, status"),
        supabase.from("courses").select("id, code, title"),
      ]);

      const courseMap = new Map((coursesRes.data ?? []).map((c) => [c.id, c]));
      const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));

      // Build enrollment map
      const enrollMap = new Map<string, { code: string; title: string; status: string }[]>();
      (enrollmentsRes.data ?? []).forEach((e) => {
        const c = courseMap.get(e.course_id);
        if (!c) return;
        enrollMap.set(e.student_id, [
          ...(enrollMap.get(e.student_id) ?? []),
          { code: c.code, title: c.title, status: e.status },
        ]);
      });

      // All unique student_ids from enrollments
      const enrolledStudentIds = Array.from(new Set((enrollmentsRes.data ?? []).map((e) => e.student_id)));

      // Also try reading user_roles for students — may be blocked by RLS,
      // but if the admin applied the updated policy it will work.
      const roleRows = await supabase.from("user_roles").select("user_id").eq("role", "student");
      const roleStudentIds = (roleRows.data ?? []).map((r) => r.user_id);

      // Union both sources: enrolled students + role-tagged students
      const allStudentIds = Array.from(new Set([...enrolledStudentIds, ...roleStudentIds]));

      return {
        students: allStudentIds
          .map((uid) => {
            const p = profileMap.get(uid);
            return {
              id: uid,
              full_name: p?.full_name ?? "—",
              email: p?.email ?? "—",
              department: p?.department ?? "—",
              identifier: p?.identifier ?? "—",
              enrollments: enrollMap.get(uid) ?? [],
            };
          })
          .sort((a, b) => a.full_name.localeCompare(b.full_name)),
        totalEnrollments: (enrollmentsRes.data ?? []).length,
      };
    },
  });


  const [expanded, setExpanded] = useState<string | null>(null);

  if (isLoading) return <Skeleton className="h-80 rounded-xl" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Departmental Student Records</h2>
        <p className="text-sm text-muted-foreground">
          View all registered students and their course enrollments.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <GraduationCap className="mr-1 inline size-3.5" /> Student
                </TableHead>
                <TableHead>Roll / ID</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Enrolled Courses</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.students ?? []).map((s) => (
                <>
                  <TableRow key={s.id}>
                    <TableCell>
                      <p className="font-medium">{s.full_name}</p>
                      <p className="text-xs text-muted-foreground">{s.email}</p>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{s.identifier}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{s.department}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge>{s.enrollments.length} course{s.enrollments.length !== 1 ? "s" : ""}</Badge>
                    </TableCell>
                    <TableCell>
                      {s.enrollments.length > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                        >
                          {expanded === s.id ? "Hide" : "View"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                  {expanded === s.id && (
                    <TableRow key={`${s.id}-exp`}>
                      <TableCell colSpan={5} className="bg-secondary/30 p-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Enrolled Courses
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {s.enrollments.map((e) => (
                            <span
                              key={e.code}
                              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs"
                            >
                              <span className="font-mono font-medium">{e.code}</span>
                              <span className="text-muted-foreground">— {e.title}</span>
                              <Badge
                                variant={e.status === "enrolled" ? "default" : "secondary"}
                                className="ml-1 text-[10px]"
                              >
                                {e.status}
                              </Badge>
                            </span>
                          ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))}
              {(data?.students ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-sm text-muted-foreground">
                    No students registered yet.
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
