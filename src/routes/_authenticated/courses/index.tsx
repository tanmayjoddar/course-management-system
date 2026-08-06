import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/courses/")({
  head: () => ({
    meta: [
      { title: "Course catalogue — Course Management System" },
      {
        name: "description",
        content:
          "Browse the course catalogue, view details and enroll in courses for the semester.",
      },
      { property: "og:title", content: "Course catalogue — Course Management System" },
      {
        property: "og:description",
        content: "All courses offered this session, with credits, semester and instructor.",
      },
    ],
  }),
  component: CoursesPage,
});

const courseSchema = z.object({
  code: z.string().trim().min(2).max(20),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(1000).optional(),
  department: z.string().trim().min(2).max(100),
  credits: z.coerce.number().int().min(1).max(12),
  semester: z.coerce.number().int().min(1).max(10),
  capacity: z.coerce.number().int().min(1).max(500),
});

function CoursesPage() {
  const { user, hasRole } = useAuth();
  const uid = user?.id ?? "";
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const canCreate = hasRole("admin", "staff", "instructor");

  const { data, isLoading } = useQuery({
    queryKey: ["courses", uid],
    queryFn: async () => {
      const [courses, enrollments, profiles] = await Promise.all([
        supabase.from("courses").select("*").order("code"),
        supabase.from("enrollments").select("course_id, student_id"),
        supabase.from("profiles").select("id, full_name"),
      ]);
      return {
        courses: courses.data ?? [],
        enrollments: enrollments.data ?? [],
        profiles: profiles.data ?? [],
      };
    },
  });

  const enroll = useMutation({
    mutationFn: async (courseId: string) => {
      const { error } = await supabase
        .from("enrollments")
        .insert({ course_id: courseId, student_id: uid });
      if (error) throw error;
    },
    onSuccess: (_data, courseId) => {
      toast.success("Enrollment confirmed");
      void logActivity(uid, "course_enrolled", "course", courseId);
      void qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const drop = useMutation({
    mutationFn: async (courseId: string) => {
      const { error } = await supabase
        .from("enrollments")
        .delete()
        .eq("course_id", courseId)
        .eq("student_id", uid);
      if (error) throw error;
    },
    onSuccess: (_data, courseId) => {
      toast.success("Enrollment removed");
      void logActivity(uid, "course_dropped", "course", courseId);
      void qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createCourse = useMutation({
    mutationFn: async (values: z.infer<typeof courseSchema>) => {
      const { error } = await supabase.from("courses").insert({
        code: values.code,
        title: values.title,
        description: values.description ?? null,
        department: values.department,
        credits: values.credits,
        semester: values.semester,
        capacity: values.capacity,
        instructor_id: hasRole("instructor", "admin", "staff") ? uid : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Course created");
      setOpen(false);
      void logActivity(uid, "course_created", "course");
      void qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const courses = (data?.courses ?? []).filter((c) =>
    `${c.code} ${c.title} ${c.department}`.toLowerCase().includes(q.toLowerCase()),
  );
  const nameOf = (id: string | null) =>
    id ? ((data?.profiles ?? []).find((p) => p.id === id)?.full_name ?? "—") : "Not assigned";
  const countFor = (id: string) =>
    (data?.enrollments ?? []).filter((e) => e.course_id === id).length;
  const isEnrolled = (id: string) =>
    (data?.enrollments ?? []).some((e) => e.course_id === id && e.student_id === uid);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Course catalogue</h1>
          <p className="mt-1 text-muted-foreground">
            {courses.length} course{courses.length === 1 ? "" : "s"} offered this session.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search courses"
              className="pl-9"
              maxLength={80}
            />
          </div>
          {canCreate && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-4" /> New course
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = courseSchema.safeParse(
                      Object.fromEntries(new FormData(e.currentTarget)),
                    );
                    if (!parsed.success) {
                      toast.error(parsed.error.issues[0]?.message ?? "Check the course details");
                      return;
                    }
                    createCourse.mutate(parsed.data);
                  }}
                >
                  <DialogHeader>
                    <DialogTitle>Create course</DialogTitle>
                    <DialogDescription>
                      A unique course code is generated into the catalogue immediately.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="code">Course code</Label>
                        <Input id="code" name="code" required placeholder="PCC-IT651" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <Input
                          id="department"
                          name="department"
                          required
                          defaultValue="Information Technology"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Input id="title" name="title" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea id="description" name="description" maxLength={1000} />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="credits">Credits</Label>
                        <Input id="credits" name="credits" type="number" defaultValue={4} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="semester">Semester</Label>
                        <Input id="semester" name="semester" type="number" defaultValue={6} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="capacity">Capacity</Label>
                        <Input id="capacity" name="capacity" type="number" defaultValue={60} />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button disabled={createCourse.isPending}>Create course</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <Card key={c.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{c.code}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {countFor(c.id)}/{c.capacity} enrolled
                  </span>
                </div>
                <CardTitle className="pt-2 text-lg">{c.title}</CardTitle>
                <CardDescription className="line-clamp-3">
                  {c.description || "No description provided."}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <p className="text-xs text-muted-foreground">
                  {c.department} · Sem {c.semester} · {c.credits} credits
                </p>
                <p className="text-xs text-muted-foreground">
                  Instructor: {nameOf(c.instructor_id)}
                </p>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm" className="flex-1">
                    <Link to="/courses/$courseId" params={{ courseId: c.id }}>
                      Open
                    </Link>
                  </Button>
                  {hasRole("student") &&
                    (isEnrolled(c.id) ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => drop.mutate(c.id)}
                        disabled={drop.isPending}
                      >
                        Drop
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => enroll.mutate(c.id)}
                        disabled={enroll.isPending || countFor(c.id) >= c.capacity}
                      >
                        Enroll
                      </Button>
                    ))}
                </div>
              </CardContent>
            </Card>
          ))}
          {courses.length === 0 && (
            <p className="text-sm text-muted-foreground">No courses match your search.</p>
          )}
        </div>
      )}
    </div>
  );
}
