import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { ArrowLeft, Plus, Trash2, Pencil, Upload } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { logActivity, notifyMany, notifyUser, uploadFile, type LogMeta } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/courses/$courseId")({
  head: () => ({
    meta: [
      { title: "Course workspace — Course Management System" },
      {
        name: "description",
        content:
          "Course materials, assignments, submissions, grades, quizzes, project groups and timetable.",
      },
    ],
  }),
  component: CourseWorkspace,
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ATTENDANCE = ["present", "absent", "late"] as const;

function CourseWorkspace() {
  const { courseId } = Route.useParams();
  const { user, hasRole } = useAuth();
  const uid = user?.id ?? "";
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["course", courseId, uid],
    queryFn: async () => {
      const [
        course,
        materials,
        assignments,
        submissions,
        quizzes,
        groups,
        members,
        schedules,
        announcements,
        enrollments,
        profiles,
        roles,
        attendance,
        projectSubs,
      ] = await Promise.all([
        supabase.from("courses").select("*").eq("id", courseId).maybeSingle(),
        supabase.from("materials").select("*").eq("course_id", courseId).order("created_at"),
        supabase.from("assignments").select("*").eq("course_id", courseId).order("due_at"),
        supabase.from("submissions").select("*"),
        supabase.from("quizzes").select("*").eq("course_id", courseId).order("created_at"),
        supabase.from("project_groups").select("*").eq("course_id", courseId).order("name"),
        supabase.from("group_members").select("*"),
        supabase.from("schedules").select("*").eq("course_id", courseId).order("day_of_week"),
        supabase
          .from("announcements")
          .select("*")
          .eq("course_id", courseId)
          .order("created_at", { ascending: false }),
        supabase.from("enrollments").select("*").eq("course_id", courseId),
        supabase.from("profiles").select("id, full_name, email, identifier"),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("attendance").select("*").eq("course_id", courseId),
        supabase.from("project_submissions").select("*").eq("course_id", courseId),
      ]);
      return {
        course: course.data,
        materials: materials.data ?? [],
        assignments: assignments.data ?? [],
        submissions: submissions.data ?? [],
        quizzes: quizzes.data ?? [],
        groups: groups.data ?? [],
        members: members.data ?? [],
        schedules: schedules.data ?? [],
        announcements: announcements.data ?? [],
        enrollments: enrollments.data ?? [],
        profiles: profiles.data ?? [],
        roles: roles.data ?? [],
        attendance: attendance.data ?? [],
        projectSubs: projectSubs.data ?? [],
      };
    },
  });

  const course = data?.course;
  const canManage = !!course && (hasRole("admin", "staff") || course.instructor_id === uid);
  const enrolled = (data?.enrollments ?? []).some((e) => e.student_id === uid);
  const nameOf = (id: string | null) =>
    id ? ((data?.profiles ?? []).find((p) => p.id === id)?.full_name ?? "Unknown") : "—";
  const instructorOptions = (data?.profiles ?? []).filter((p) =>
    (data?.roles ?? []).some((r) => r.user_id === p.id && r.role === "instructor"),
  );
  const [editOpen, setEditOpen] = useState(false);
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));

  const invalidate = () => void qc.invalidateQueries({ queryKey: ["course", courseId] });
  const audit = (action: string, entity?: string, id?: string, meta?: LogMeta) =>
    void logActivity(uid, action, entity, id, meta);
  const run = (fn: () => Promise<{ error: unknown }>, msg: string, action?: string) => async () => {
    const { error } = await fn();
    if (error) {
      toast.error((error as { message?: string }).message ?? "Action failed");
      return;
    }
    toast.success(msg);
    if (action) audit(action, "course", courseId);
    invalidate();
  };

  const enrollMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("enrollments")
        .insert({ course_id: courseId, student_id: uid });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Enrollment confirmed");
      notifyUser(
        uid,
        "Enrollment confirmed",
        `You are now enrolled in ${course?.title ?? "the course"}`,
        `/courses/${courseId}`,
      );
      audit("course_enrolled", "course", courseId);
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateCourse = useMutation({
    mutationFn: async (values: {
      title: string;
      description: string;
      department: string;
      credits: number;
      semester: number;
      capacity: number;
      instructor_id: string | null;
    }) => {
      const { error } = await supabase.from("courses").update(values).eq("id", courseId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Course updated");
      setEditOpen(false);
      audit("course_updated", "course", courseId);
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteCourse = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("courses").delete().eq("id", courseId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Course deleted");
      audit("course_deleted", "course", courseId);
      navigate({ to: "/courses" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-6 py-10">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="text-2xl font-semibold">Course not found</h1>
        <Button asChild className="mt-6">
          <Link to="/courses">Back to catalogue</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Catalogue
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="secondary">{course.code}</Badge>
          <h1 className="mt-2 text-3xl font-semibold">{course.title}</h1>
          <p className="mt-1 text-muted-foreground">
            {course.department} · Sem {course.semester} · {course.credits} credits · Instructor:{" "}
            {nameOf(course.instructor_id)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasRole("student") && !enrolled && (
            <Button onClick={() => enrollMut.mutate()} disabled={enrollMut.isPending}>
              Enroll in this course
            </Button>
          )}
          {canManage && !course.instructor_id && hasRole("instructor") && (
            <Button
              variant="outline"
              onClick={run(
                async () =>
                  supabase.from("courses").update({ instructor_id: uid }).eq("id", courseId),
                "You are now the instructor",
                "instructor_self_assigned",
              )}
            >
              Assign myself as instructor
            </Button>
          )}
          {canManage && (
            <>
              <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Pencil className="size-4" /> Edit
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit course</DialogTitle>
                    <DialogDescription>
                      Update course details; staff can also allocate the instructor (D4).
                    </DialogDescription>
                  </DialogHeader>
                  <form
                    className="grid gap-4 py-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      const parsed = z
                        .object({
                          title: z.string().trim().min(3).max(150),
                          description: z.string().trim().max(1000),
                          department: z.string().trim().min(2).max(100),
                          credits: z.coerce.number().int().min(1).max(12),
                          semester: z.coerce.number().int().min(1).max(10),
                          capacity: z.coerce.number().int().min(1).max(500),
                          instructor_id: z.string(),
                        })
                        .safeParse(Object.fromEntries(fd));
                      if (!parsed.success) {
                        toast.error(parsed.error.issues[0]?.message ?? "Check the course details");
                        return;
                      }
                      updateCourse.mutate({
                        ...parsed.data,
                        instructor_id: parsed.data.instructor_id || null,
                      });
                    }}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        name="title"
                        defaultValue={course.title}
                        required
                        maxLength={150}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        name="description"
                        defaultValue={course.description ?? ""}
                        maxLength={1000}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <Input
                          id="department"
                          name="department"
                          defaultValue={course.department}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="credits">Credits</Label>
                        <Input
                          id="credits"
                          name="credits"
                          type="number"
                          defaultValue={course.credits}
                          min={1}
                          max={12}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="semester">Semester</Label>
                        <Input
                          id="semester"
                          name="semester"
                          type="number"
                          defaultValue={course.semester}
                          min={1}
                          max={10}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="capacity">Capacity</Label>
                        <Input
                          id="capacity"
                          name="capacity"
                          type="number"
                          defaultValue={course.capacity}
                          min={1}
                          max={500}
                        />
                      </div>
                    </div>
                    {hasRole("admin", "staff") && (
                      <div className="space-y-2">
                        <Label htmlFor="instructor_id">Instructor</Label>
                        <select
                          id="instructor_id"
                          name="instructor_id"
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                          defaultValue={course.instructor_id ?? ""}
                        >
                          <option value="">Unassigned</option>
                          {instructorOptions.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.full_name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <DialogFooter>
                      <Button disabled={updateCourse.isPending}>Save changes</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
              <Button
                variant="destructive"
                onClick={() => {
                  if (window.confirm("Delete this course and all its data?")) deleteCourse.mutate();
                }}
                disabled={deleteCourse.isPending}
              >
                <Trash2 className="size-4" /> Delete
              </Button>
            </>
          )}
        </div>
      </div>

      {course.description && (
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {course.description}
        </p>
      )}

      <Tabs defaultValue="materials" className="mt-8">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="materials">Materials</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
          <TabsTrigger value="groups">Groups</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
        </TabsList>

        {/* MATERIALS */}
        <TabsContent value="materials" className="space-y-4">
          {canManage && (
          <Card>
              <CardHeader>
                <CardTitle className="text-base">Upload material</CardTitle>
                <CardDescription>Lecture notes, slides or reference links.</CardDescription>
              </CardHeader>
              <CardContent>
                <MaterialForm courseId={courseId} onSaved={() => { audit("material_added", "material"); invalidate(); }} />
              </CardContent>
            </Card>

          )}
          <div className="grid gap-3">
            {(data?.materials ?? []).map((m) => (
              <div key={m.id} className="surface flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="font-medium">{m.title}</p>
                  <p className="text-sm text-muted-foreground">{m.description}</p>
                  {m.url && (
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-sm text-primary underline-offset-4 hover:underline"
                    >
                      Open resource
                    </a>
                  )}
                </div>
                {canManage && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={run(
                      async () => supabase.from("materials").delete().eq("id", m.id),
                      "Material removed",
                      "material_removed",
                    )}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {(data?.materials ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No materials uploaded yet.</p>
            )}
          </div>
        </TabsContent>

        {/* ASSIGNMENTS */}
        <TabsContent value="assignments" className="space-y-4">
          {canManage && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Create assignment</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const fd = new FormData(form);
                    const title = String(fd.get("title") ?? "").trim();
                    const due = String(fd.get("due_at") ?? "");
                    const max = Number(fd.get("max_marks") ?? 100);
                    if (title.length < 3) {
                      toast.error("Enter an assignment title");
                      return;
                    }
                    const { error } = await supabase.from("assignments").insert({
                      course_id: courseId,
                      title,
                      description: String(fd.get("description") ?? "").trim() || null,
                      due_at: due ? new Date(due).toISOString() : null,
                      max_marks: Number.isFinite(max) ? max : 100,
                    });
                    if (error) {
                      toast.error(error.message);
                      return;
                    }
                    form.reset();
                    toast.success("Assignment published");
                    audit("assignment_created", "assignment");
                    invalidate();
                  }}
                >
                  <Input name="title" placeholder="Assignment title" required maxLength={150} />
                  <Input name="due_at" type="datetime-local" />
                  <Input name="max_marks" type="number" defaultValue={100} min={1} max={500} />
                  <Button type="submit">
                    <Plus className="size-4" />
                  </Button>
                  <Textarea
                    name="description"
                    placeholder="Instructions"
                    className="sm:col-span-4"
                    maxLength={1000}
                  />
                </form>
              </CardContent>
            </Card>
          )}

          {(data?.assignments ?? []).map((a) => {
            const subs = (data?.submissions ?? []).filter((s) => s.assignment_id === a.id);
            const mine = subs.find((s) => s.student_id === uid);
            return (
              <Card key={a.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{a.title}</CardTitle>
                    <span className="text-xs text-muted-foreground">
                      Due {a.due_at ? new Date(a.due_at).toLocaleString() : "—"} · {a.max_marks}{" "}
                      marks
                    </span>
                  </div>
                  {a.description && <CardDescription>{a.description}</CardDescription>}
                </CardHeader>
                <CardContent className="space-y-4">
                  {hasRole("student") && enrolled && (
                    <div className="rounded-lg border border-border p-4">
                      {mine ? (
                        <div className="text-sm">
                          <p className="font-medium">Submitted</p>
                          <p className="text-muted-foreground">{mine.content}</p>
                          {mine.file_url && (
                            <a
                              href={mine.file_url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="mt-1 inline-block text-primary underline-offset-4 hover:underline"
                            >
                              View attachment
                            </a>
                          )}
                          <p className="mt-2">
                            {mine.marks === null ? (
                              <Badge variant="secondary">Awaiting evaluation</Badge>
                            ) : (
                              <Badge>
                                {mine.marks}/{a.max_marks}
                              </Badge>
                            )}
                          </p>
                          {mine.feedback && (
                            <p className="mt-2 text-muted-foreground">Feedback: {mine.feedback}</p>
                          )}
                        </div>
                      ) : (
                        <form
                          className="space-y-3"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            const content = String(fd.get("content") ?? "").trim();
                            const fileUrl = String(fd.get("file_url") ?? "").trim();
                            const file = fd.get("file") as File | null;
                            if (!content && !fileUrl && (!file || file.size === 0)) {
                              toast.error("Add your answer, a file link or a file");
                              return;
                            }
                            if (a.due_at && new Date(a.due_at) < new Date()) {
                              toast.error("The deadline for this assignment has passed");
                              return;
                            }
                            let url = fileUrl || null;
                            if (file && file.size > 0) {
                              const { url: upUrl, error: upErr } = await uploadFile(
                                `submissions/${courseId}/${Date.now()}-${file.name}`,
                                file,
                              );
                              if (upErr) {
                                toast.error(upErr);
                                return;
                              }
                              url = upUrl;
                            }
                            const { error } = await supabase.from("submissions").insert({
                              assignment_id: a.id,
                              student_id: uid,
                              content: content || null,
                              file_url: url,
                            });
                            if (error) {
                              toast.error(error.message);
                              return;
                            }
                            toast.success("Submission received");
                            audit("assignment_submitted", "submission", a.id);
                            invalidate();
                          }}
                        >
                          <Textarea
                            name="content"
                            placeholder="Your answer / notes"
                            maxLength={2000}
                          />
                          <div className="flex flex-wrap items-center gap-3">
                            <Input name="file_url" placeholder="Link to file (optional)" />
                            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm text-muted-foreground">
                              <Upload className="size-4" />
                              <input name="file" type="file" className="hidden" />
                              Upload file
                            </label>
                            <Button size="sm">Submit assignment</Button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}

                  {canManage && (
                    <div>
                      <p className="mb-2 text-sm font-medium">Submissions ({subs.length})</p>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Answer</TableHead>
                            <TableHead className="w-52">Grade</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {subs.map((s) => (
                            <TableRow key={s.id}>
                              <TableCell>{nameOf(s.student_id)}</TableCell>
                              <TableCell className="max-w-sm text-sm text-muted-foreground">
                                {s.content}
                                {s.file_url && (
                                  <a
                                    href={s.file_url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="ml-1 text-primary underline-offset-4 hover:underline"
                                  >
                                    file
                                  </a>
                                )}
                              </TableCell>
                              <TableCell>
                                <form
                                  className="flex gap-2"
                                  onSubmit={async (e) => {
                                    e.preventDefault();
                                    const fd = new FormData(e.currentTarget);
                                    const marks = Number(fd.get("marks"));
                                    if (
                                      !Number.isFinite(marks) ||
                                      marks < 0 ||
                                      marks > a.max_marks
                                    ) {
                                      toast.error(`Marks must be between 0 and ${a.max_marks}`);
                                      return;
                                    }
                                    const { error } = await supabase
                                      .from("submissions")
                                      .update({
                                        marks,
                                        feedback: String(fd.get("feedback") ?? "").trim() || null,
                                        graded_at: new Date().toISOString(),
                                      })
                                      .eq("id", s.id);
                                    if (error) {
                                      toast.error(error.message);
                                      return;
                                    }
                                    notifyUser(
                                      s.student_id,
                                      "Assignment graded",
                                      `Your submission for "${a.title}" scored ${marks}/${a.max_marks}`,
                                      `/courses/${courseId}`,
                                    );
                                    audit("submission_graded", "submission", s.id, {
                                      marks,
                                      max: a.max_marks,
                                    });
                                    toast.success("Grade recorded");
                                    invalidate();
                                  }}
                                >
                                  <Input
                                    name="marks"
                                    type="number"
                                    className="w-20"
                                    defaultValue={s.marks ?? ""}
                                  />
                                  <Input
                                    name="feedback"
                                    placeholder="Feedback"
                                    defaultValue={s.feedback ?? ""}
                                  />
                                  <Button size="sm" variant="outline">
                                    Save
                                  </Button>
                                </form>
                              </TableCell>
                            </TableRow>
                          ))}
                          {subs.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={3} className="text-sm text-muted-foreground">
                                No submissions yet.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
          {(data?.assignments ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">No assignments published yet.</p>
          )}
        </TabsContent>

        {/* QUIZZES */}
        <TabsContent value="quizzes" className="space-y-4">
          {canManage && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Create quiz</CardTitle>
                <CardDescription>
                  Add questions after creating it, then publish for students.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const fd = new FormData(form);
                    const title = String(fd.get("title") ?? "").trim();
                    if (title.length < 3) {
                      toast.error("Enter a quiz title");
                      return;
                    }
                    const scheduled = String(fd.get("scheduled_at") ?? "");
                    const { error } = await supabase.from("quizzes").insert({
                      course_id: courseId,
                      title,
                      duration_minutes: Number(fd.get("duration_minutes") ?? 15),
                      scheduled_at: scheduled ? new Date(scheduled).toISOString() : null,
                    });
                    if (error) {
                      toast.error(error.message);
                      return;
                    }
                    form.reset();
                    toast.success("Quiz created");
                    audit("quiz_created", "quiz");
                    invalidate();
                  }}
                >
                  <Input name="title" placeholder="Quiz title" required maxLength={150} />
                  <Input
                    name="duration_minutes"
                    type="number"
                    defaultValue={15}
                    min={1}
                    max={180}
                  />
                  <Input name="scheduled_at" type="datetime-local" />
                  <Button type="submit">
                    <Plus className="size-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-3">
            {(data?.quizzes ?? []).map((q) => (
              <div
                key={q.id}
                className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{q.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {q.duration_minutes} min ·{" "}
                    {q.scheduled_at ? new Date(q.scheduled_at).toLocaleString() : "Anytime"} ·{" "}
                    {q.is_published ? "Published" : "Draft"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {canManage && (
                    <label className="flex items-center gap-2 text-sm">
                      <Switch
                        checked={q.is_published}
                        onCheckedChange={async (v) => {
                          const { error } = await supabase
                            .from("quizzes")
                            .update({ is_published: v })
                            .eq("id", q.id);
                          if (error) {
                            toast.error(error.message);
                            return;
                          }
                          if (v) {
                            notifyMany(
                              (data?.enrollments ?? []).map((e) => e.student_id),
                              "Quiz published",
                              `"${q.title}" is now available`,
                              `/quiz/${q.id}`,
                            );
                            audit("quiz_published", "quiz", q.id);
                          }
                          toast.success(v ? "Quiz published" : "Quiz unpublished");
                          invalidate();
                        }}
                      />
                      Publish
                    </label>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate({ to: "/quiz/$quizId", params: { quizId: q.id } })}
                  >
                    {canManage ? "Manage" : "Attempt"}
                  </Button>
                </div>
              </div>
            ))}
            {(data?.quizzes ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No quizzes yet.</p>
            )}
          </div>
        </TabsContent>

        {/* GROUPS */}
        <TabsContent value="groups" className="space-y-4">
          {canManage && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Create project group</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-3 sm:grid-cols-[1fr_2fr_auto]"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const fd = new FormData(form);
                    const name = String(fd.get("name") ?? "").trim();
                    if (!name) {
                      toast.error("Enter a group name");
                      return;
                    }
                    const { error } = await supabase.from("project_groups").insert({
                      course_id: courseId,
                      name,
                      topic: String(fd.get("topic") ?? "").trim() || null,
                    });
                    if (error) {
                      toast.error(error.message);
                      return;
                    }
                    form.reset();
                    toast.success("Group created");
                    audit("group_created", "group");
                    invalidate();
                  }}
                >
                  <Input name="name" placeholder="Group name" required maxLength={80} />
                  <Input name="topic" placeholder="Project topic" maxLength={200} />
                  <Button type="submit">
                    <Plus className="size-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {(data?.groups ?? []).map((g) => {
              const gm = (data?.members ?? []).filter((m) => m.group_id === g.id);
              const subs = (data?.projectSubs ?? []).filter((s) => s.group_id === g.id);
              const isMember = gm.some((m) => m.student_id === uid);
              return (
                <Card key={g.id}>
                  <CardHeader>
                    <CardTitle className="text-base">{g.name}</CardTitle>
                    <CardDescription>{g.topic || "Topic not assigned"}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <ul className="space-y-1 text-sm">
                      {gm.map((m) => (
                        <li key={m.id} className="flex items-center justify-between">
                          {nameOf(m.student_id)}
                          {canManage && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={run(
                                async () => supabase.from("group_members").delete().eq("id", m.id),
                                "Member removed",
                                "group_member_removed",
                              )}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </li>
                      ))}
                      {gm.length === 0 && (
                        <li className="text-muted-foreground">No members yet.</li>
                      )}
                    </ul>
                    {canManage && (
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const form = e.currentTarget;
                          const studentId = String(new FormData(form).get("student_id") ?? "");
                          if (!studentId) return;
                          const { error } = await supabase
                            .from("group_members")
                            .insert({ group_id: g.id, student_id: studentId });
                          if (error) {
                            toast.error(error.message);
                            return;
                          }
                          form.reset();
                          toast.success("Student added to group");
                          audit("group_member_added", "group", g.id, { student_id: studentId });
                          invalidate();
                        }}
                      >
                        <select
                          name="student_id"
                          className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                          defaultValue=""
                        >
                          <option value="" disabled>
                            Select enrolled student
                          </option>
                          {(data?.enrollments ?? []).map((e) => (
                            <option key={e.id} value={e.student_id}>
                              {nameOf(e.student_id)}
                            </option>
                          ))}
                        </select>
                        <Button size="sm" variant="outline">
                          Add
                        </Button>
                      </form>
                    )}

                    {/* D10 — project submissions */}
                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="text-sm font-medium">Submissions ({subs.length})</p>
                      {subs.map((s) => (
                        <div key={s.id} className="rounded-lg border border-border p-3 text-sm">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium">{s.title}</p>
                            {canManage && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={run(
                                  async () =>
                                    supabase.from("project_submissions").delete().eq("id", s.id),
                                  "Submission removed",
                                  "project_submission_removed",
                                )}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            )}
                          </div>
                          {s.content && <p className="mt-1 text-muted-foreground">{s.content}</p>}
                          {s.file_url && (
                            <a
                              href={s.file_url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="mt-1 inline-block text-primary underline-offset-4 hover:underline"
                            >
                              Attachment
                            </a>
                          )}
                          {s.progress && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Progress: {s.progress}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-muted-foreground">
                            By {nameOf(s.submitted_by)} ·{" "}
                            {new Date(s.submitted_at).toLocaleString()}
                          </p>
                          {s.marks !== null ? (
                            <p className="mt-1">
                              <Badge>{s.marks}/100</Badge>
                              {s.feedback && (
                                <span className="ml-2 text-muted-foreground">{s.feedback}</span>
                              )}
                            </p>
                          ) : canManage ? (
                            <form
                              className="mt-2 flex gap-2"
                              onSubmit={async (e) => {
                                e.preventDefault();
                                const fd = new FormData(e.currentTarget);
                                const marks = Number(fd.get("marks"));
                                if (!Number.isFinite(marks) || marks < 0 || marks > 100) {
                                  toast.error("Marks must be between 0 and 100");
                                  return;
                                }
                                const { error } = await supabase
                                  .from("project_submissions")
                                  .update({
                                    marks,
                                    feedback: String(fd.get("feedback") ?? "").trim() || null,
                                    evaluated_at: new Date().toISOString(),
                                  })
                                  .eq("id", s.id);
                                if (error) {
                                  toast.error(error.message);
                                  return;
                                }
                                notifyUser(
                                  s.submitted_by,
                                  "Project evaluated",
                                  `Your group submission "${s.title}" scored ${marks}/100`,
                                  `/courses/${courseId}`,
                                );
                                audit("project_evaluated", "project_submission", s.id, { marks });
                                toast.success("Evaluation recorded");
                                invalidate();
                              }}
                            >
                              <Input name="marks" type="number" className="w-20" />
                              <Input name="feedback" placeholder="Feedback" />
                              <Button size="sm" variant="outline">
                                Grade
                              </Button>
                            </form>
                          ) : (
                            <Badge variant="secondary">Awaiting evaluation</Badge>
                          )}
                        </div>
                      ))}
                      {(hasRole("student") && isMember) || canManage ? (
                        <form
                          className="space-y-2 rounded-lg border border-dashed border-border p-3"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const form = e.currentTarget;
                            const fd = new FormData(form);
                            const title = String(fd.get("title") ?? "").trim();
                            if (title.length < 3) {
                              toast.error("Enter a submission title");
                              return;
                            }
                            const file = fd.get("file") as File | null;
                            let url = String(fd.get("file_url") ?? "").trim() || null;
                            if (file && file.size > 0) {
                              const { url: upUrl, error: upErr } = await uploadFile(
                                `projects/${courseId}/${Date.now()}-${file.name}`,
                                file,
                              );
                              if (upErr) {
                                toast.error(upErr);
                                return;
                              }
                              url = upUrl;
                            }
                            const { error } = await supabase.from("project_submissions").insert({
                              course_id: courseId,
                              group_id: g.id,
                              submitted_by: uid,
                              title,
                              content: String(fd.get("content") ?? "").trim() || null,
                              file_url: url,
                              progress: String(fd.get("progress") ?? "").trim() || null,
                            });
                            if (error) {
                              toast.error(error.message);
                              return;
                            }
                            form.reset();
                            toast.success("Submission recorded");
                            audit("project_submitted", "project_submission", g.id);
                            invalidate();
                          }}
                        >
                          <Input
                            name="title"
                            placeholder="Submission title"
                            required
                            maxLength={150}
                          />
                          <Textarea name="content" placeholder="Summary / notes" maxLength={2000} />
                          <div className="flex flex-wrap items-center gap-3">
                            <Input name="file_url" placeholder="Link (optional)" />
                            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm text-muted-foreground">
                              <Upload className="size-4" />
                              <input name="file" type="file" className="hidden" />
                              Upload file
                            </label>
                          </div>
                          <Input
                            name="progress"
                            placeholder="Progress update (e.g. 60% done)"
                            maxLength={200}
                          />
                          <Button size="sm">Submit</Button>
                        </form>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {(data?.groups ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No project groups created yet.</p>
            )}
          </div>
        </TabsContent>

        {/* ATTENDANCE (D6) */}
        <TabsContent value="attendance" className="space-y-4">
          {canManage && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Mark attendance</CardTitle>
                <CardDescription>Record a status per student for a given date.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4 flex items-center gap-3">
                  <Input
                    type="date"
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    className="w-44"
                  />
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Roll no.</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data?.enrollments ?? []).map((e) => {
                      const rec = (data?.attendance ?? []).find(
                        (a) => a.student_id === e.student_id && a.date === attDate,
                      );
                      return (
                        <AttendanceRow
                          key={e.id}
                          courseId={courseId}
                          studentId={e.student_id}
                          studentName={nameOf(e.student_id)}
                          identifier={
                            (data?.profiles ?? []).find((p) => p.id === e.student_id)?.identifier ??
                            "—"
                          }
                          date={attDate}
                          current={rec?.status ?? "present"}
                          actorId={uid}
                          onSaved={invalidate}
                        />
                      );
                    })}
                    {(data?.enrollments ?? []).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-sm text-muted-foreground">
                          No students enrolled yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
          {!canManage && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">My attendance</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Present:{" "}
                  {
                    (data?.attendance ?? []).filter(
                      (a) => a.student_id === uid && a.status === "present",
                    ).length
                  }{" "}
                  · Absent:{" "}
                  {
                    (data?.attendance ?? []).filter(
                      (a) => a.student_id === uid && a.status === "absent",
                    ).length
                  }{" "}
                  · Late:{" "}
                  {
                    (data?.attendance ?? []).filter(
                      (a) => a.student_id === uid && a.status === "late",
                    ).length
                  }
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* SCHEDULE */}
        <TabsContent value="schedule" className="space-y-4">
          {canManage && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Add class slot</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const fd = new FormData(form);
                    const { error } = await supabase.from("schedules").insert({
                      course_id: courseId,
                      day_of_week: Number(fd.get("day_of_week") ?? 1),
                      start_time: String(fd.get("start_time") ?? "10:00"),
                      end_time: String(fd.get("end_time") ?? "11:00"),
                      room: String(fd.get("room") ?? "").trim() || null,
                    });
                    if (error) {
                      toast.error(error.message);
                      return;
                    }
                    form.reset();
                    toast.success("Slot added");
                    audit("schedule_added", "schedule");
                    invalidate();
                  }}
                >
                  <select
                    name="day_of_week"
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                    defaultValue="1"
                  >
                    {DAYS.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <Input name="start_time" type="time" defaultValue="10:00" />
                  <Input name="end_time" type="time" defaultValue="11:00" />
                  <Input name="room" placeholder="Room" maxLength={50} />
                  <Button type="submit">
                    <Plus className="size-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Day</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Room</TableHead>
                {canManage && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.schedules ?? []).map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{DAYS[s.day_of_week] ?? "—"}</TableCell>
                  <TableCell>
                    {s.start_time} – {s.end_time}
                  </TableCell>
                  <TableCell>{s.room ?? "—"}</TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={run(
                          async () => supabase.from("schedules").delete().eq("id", s.id),
                          "Slot removed",
                          "schedule_removed",
                        )}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {(data?.schedules ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-sm text-muted-foreground">
                    No timetable entries yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        {/* STUDENTS */}
        <TabsContent value="students">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Roll no.</TableHead>
                <TableHead>Enrolled on</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.enrollments ?? []).map((e) => {
                const p = (data?.profiles ?? []).find((x) => x.id === e.student_id);
                return (
                  <TableRow key={e.id}>
                    <TableCell>{p?.full_name ?? "Unknown"}</TableCell>
                    <TableCell>{p?.identifier ?? "—"}</TableCell>
                    <TableCell>{new Date(e.enrolled_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                );
              })}
              {(data?.enrollments ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-sm text-muted-foreground">
                    No students enrolled yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        {/* ANNOUNCEMENTS */}
        <TabsContent value="announcements" className="space-y-4">
          {canManage && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Post announcement</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  className="space-y-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const fd = new FormData(form);
                    const title = String(fd.get("title") ?? "").trim();
                    if (!title) {
                      toast.error("Enter a title");
                      return;
                    }
                    const { error } = await supabase.from("announcements").insert({
                      course_id: courseId,
                      title,
                      body: String(fd.get("body") ?? "").trim(),
                      created_by: uid,
                    });
                    if (error) {
                      toast.error(error.message);
                      return;
                    }
                    notifyMany(
                      (data?.enrollments ?? []).map((e) => e.student_id),
                      "New announcement",
                      title,
                      `/courses/${courseId}`,
                    );
                    form.reset();
                    toast.success("Announcement posted");
                    audit("announcement_posted", "announcement");
                    invalidate();
                  }}
                >
                  <Input name="title" placeholder="Title" required maxLength={150} />
                  <Textarea name="body" placeholder="Message" maxLength={1000} />
                  <Button size="sm">Post</Button>
                </form>
              </CardContent>
            </Card>
          )}
          <div className="grid gap-3">
            {(data?.announcements ?? []).map((n) => (
              <div key={n.id} className="surface px-4 py-3">
                <p className="font-medium">{n.title}</p>
                <p className="text-sm text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
            ))}
            {(data?.announcements ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No announcements for this course.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AttendanceRow({
  courseId,
  studentId,
  studentName,
  identifier,
  date,
  current,
  actorId,
  onSaved,
}: {
  courseId: string;
  studentId: string;
  studentName: string;
  identifier: string;
  date: string;
  current: string;
  actorId: string;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<string>(current);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const { error } = await supabase
      .from("attendance")
      .upsert(
        { course_id: courseId, student_id: studentId, date, status, marked_by: actorId },
        { onConflict: "course_id,student_id,date" },
      );
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Attendance saved");
    void logActivity(actorId, "attendance_recorded", "attendance", studentId, { date, status });
    onSaved();
  }

  return (
    <TableRow>
      <TableCell>{studentName}</TableCell>
      <TableCell>{identifier}</TableCell>
      <TableCell>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-8 rounded-md border border-input bg-background px-2 text-sm"
        >
          {ATTENDANCE.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </TableCell>
      <TableCell className="text-right">
        <Button size="sm" variant="outline" onClick={save} disabled={busy}>
           Save
        </Button>
      </TableCell>
    </TableRow>
  );
}

// ─── Material Form ─────────────────────────────────────────────────────────

function MaterialForm({
  courseId,
  onSaved,
}: {
  courseId: string;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const title = String(fd.get("title") ?? "").trim();
    const description = String(fd.get("description") ?? "").trim();
    const urlInput = String(fd.get("url") ?? "").trim();
    const file = fd.get("file") as File | null;

    if (title.length < 2) {
      toast.error("Enter a title (at least 2 characters)");
      return;
    }

    setBusy(true);
    let url: string | null = urlInput || null;

    if (file && file.size > 0) {
      const { url: upUrl, error: upErr } = await uploadFile(
        `materials/${courseId}/${Date.now()}-${file.name}`,
        file,
      );
      if (upErr) {
        setBusy(false);
        if (upErr.toLowerCase().includes("bucket")) {
          toast.error(
            'Storage bucket missing. Go to Supabase → Storage → New bucket → name it "course-files" and enable Public access.',
            { duration: 10000 },
          );
        } else {
          toast.error(`Upload failed: ${upErr}`);
        }
        return;
      }
      url = upUrl;
    }

    const { error } = await supabase.from("materials").insert({
      course_id: courseId,
      title,
      description: description || null,
      url,
    });

    setBusy(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    form.reset();
    setFileName(null);
    toast.success("Material added!");
    onSaved();
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Title *</label>
          <Input name="title" placeholder="e.g. Lecture 1 Notes" required maxLength={150} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Description</label>
          <Input name="description" placeholder="Short description (optional)" maxLength={500} />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Link URL</label>
        <Input name="url" placeholder="https://… (leave blank if uploading a file)" maxLength={500} />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Or upload a file</label>
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-dashed border-input px-4 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
          <Upload className="size-4 shrink-0" />
          <span className="truncate">{fileName ?? "Click to select file…"}</span>
          <input
            name="file"
            type="file"
            className="hidden"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          />
        </label>
      </div>
      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        <Plus className="mr-1 size-4" />
        {busy ? "Saving…" : "Add material"}
      </Button>
    </form>
  );
}
