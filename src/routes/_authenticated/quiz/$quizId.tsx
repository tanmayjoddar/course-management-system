import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Clock, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/quiz/$quizId")({
  head: () => ({
    meta: [
      { title: "Online examination — Course Management System" },
      {
        name: "description",
        content:
          "Timed objective online quiz with automatic evaluation for UIT Burdwan University courses.",
      },
    ],
  }),
  component: QuizPage,
});

type Question = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  marks: number;
  position: number;
};

function QuizPage() {
  const { quizId } = Route.useParams();
  const { user, hasRole } = useAuth();
  const uid = user?.id ?? "";
  const qc = useQueryClient();
  const storageKey = useMemo(() => `cms-quiz-${quizId}-${uid}`, [quizId, uid]);

  const { data, isLoading } = useQuery({
    queryKey: ["quiz", quizId, uid],
    queryFn: async () => {
      const [quiz, questions, attempts] = await Promise.all([
        supabase.from("quizzes").select("*").eq("id", quizId).maybeSingle(),
        supabase.from("quiz_questions").select("*").eq("quiz_id", quizId).order("position"),
        supabase.from("quiz_attempts").select("*").eq("quiz_id", quizId),
      ]);
      const course = quiz.data
        ? await supabase.from("courses").select("*").eq("id", quiz.data.course_id).maybeSingle()
        : null;
      const profiles = await supabase.from("profiles").select("id, full_name, identifier");
      return {
        quiz: quiz.data,
        course: course?.data ?? null,
        questions: (questions.data ?? []).map((q) => ({
          ...q,
          options: Array.isArray(q.options) ? (q.options as string[]) : [],
        })) as Question[],
        attempts: attempts.data ?? [],
        profiles: profiles.data ?? [],
      };
    },
  });

  const quiz = data?.quiz;
  const canManage =
    !!data?.course && (hasRole("admin", "staff") || data.course.instructor_id === uid);
  const myAttempt = (data?.attempts ?? []).find((a) => a.student_id === uid);
  const totalMarks = useMemo(
    () => (data?.questions ?? []).reduce((s, q) => s + q.marks, 0),
    [data?.questions],
  );

  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? "{}") as Record<string, number>;
    } catch {
      return {};
    }
  });
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Quiz availability window (D12 — scheduled & published only).
  const availability = useMemo(() => {
    if (!quiz) return { status: "loading" as const };
    if (!quiz.is_published) return { status: "unpublished" as const };
    if (!quiz.scheduled_at) return { status: "open" as const };
    const start = new Date(quiz.scheduled_at).getTime();
    const end = start + quiz.duration_minutes * 60_000;
    const now = Date.now();
    if (now < start) return { status: "scheduled" as const, start };
    if (now > end) return { status: "expired" as const, end };
    return { status: "open" as const };
  }, [quiz]);

  // Autosave: persist answers as the student works so a refresh never loses them.
  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(storageKey, JSON.stringify(answers));
  }, [answers, storageKey]);

  useEffect(() => {
    if (!started || secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [started, secondsLeft]);

  const invalidate = () => void qc.invalidateQueries({ queryKey: ["quiz", quizId] });

  const submitAttempt = async (auto = false) => {
    if (!data) return;
    const score = data.questions.reduce(
      (s, q) => (answers[q.id] === q.correct_index ? s + q.marks : s),
      0,
    );
    const { error } = await supabase.from("quiz_attempts").insert({
      quiz_id: quizId,
      student_id: uid,
      answers,
      score,
      total: totalMarks,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    localStorage.removeItem(storageKey);
    setStarted(false);
    void logActivity(uid, "quiz_attempted", "quiz", quizId, { score, total: totalMarks, auto });
    toast.success(
      auto ? "Time up — answers submitted" : `Submitted. Score: ${score}/${totalMarks}`,
    );
    invalidate();
  };

  useEffect(() => {
    if (started && secondsLeft === 0) void submitAttempt(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, started]);

  const savedCount = useMemo(() => Object.keys(answers).length, [answers]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-6 py-10">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="text-2xl font-semibold">Quiz not found</h1>
        <Button asChild className="mt-6">
          <Link to="/courses">Back to courses</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link
        to="/courses/$courseId"
        params={{ courseId: quiz.course_id }}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {data?.course?.code ?? "Course"}
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">{quiz.title}</h1>
          <p className="mt-1 text-muted-foreground">
            {data?.questions.length ?? 0} questions · {totalMarks} marks · {quiz.duration_minutes}{" "}
            minutes
          </p>
        </div>
        <Badge variant={quiz.is_published ? "default" : "secondary"}>
          {quiz.is_published ? "Published" : "Draft"}
        </Badge>
      </div>

      {/* Instructor question builder */}
      {canManage && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-base">Question bank</CardTitle>
            <CardDescription>
              Objective questions with four options; the correct option is auto-evaluated.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(data?.questions ?? []).map((q, i) => (
              <div key={q.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">
                    {i + 1}. {q.question}
                  </p>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={async () => {
                      const { error } = await supabase
                        .from("quiz_questions")
                        .delete()
                        .eq("id", q.id);
                      if (error) {
                        toast.error(error.message);
                        return;
                      }
                      toast.success("Question removed");
                      invalidate();
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {q.options.map((o, oi) => (
                    <li key={oi} className={oi === q.correct_index ? "text-primary" : undefined}>
                      {String.fromCharCode(65 + oi)}. {o}
                      {oi === q.correct_index ? " ✓" : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <form
              className="space-y-3 rounded-lg border border-dashed border-border p-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const question = String(fd.get("question") ?? "").trim();
                const options = [0, 1, 2, 3].map((i) => String(fd.get(`opt${i}`) ?? "").trim());
                const correct = Number(fd.get("correct") ?? 0);
                const marks = Number(fd.get("marks") ?? 1);
                if (question.length < 3 || options.some((o) => !o)) {
                  toast.error("Fill the question and all four options");
                  return;
                }
                const { error } = await supabase.from("quiz_questions").insert({
                  quiz_id: quizId,
                  question,
                  options,
                  correct_index: correct,
                  marks,
                  position: (data?.questions.length ?? 0) + 1,
                });
                if (error) {
                  toast.error(error.message);
                  return;
                }
                form.reset();
                toast.success("Question added");
                invalidate();
              }}
            >
              <Input name="question" placeholder="Question text" required maxLength={400} />
              <div className="grid gap-2 sm:grid-cols-2">
                {[0, 1, 2, 3].map((i) => (
                  <Input
                    key={i}
                    name={`opt${i}`}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    required
                    maxLength={200}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  name="correct"
                  defaultValue="0"
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {[0, 1, 2, 3].map((i) => (
                    <option key={i} value={i}>
                      Correct: {String.fromCharCode(65 + i)}
                    </option>
                  ))}
                </select>
                <Input
                  name="marks"
                  type="number"
                  defaultValue={1}
                  min={1}
                  max={20}
                  className="w-24"
                />
                <Button size="sm">Add question</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Student attempt */}
      {hasRole("student") && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-base">Your attempt</CardTitle>
            <CardDescription>
              One attempt per student. The paper submits automatically when time ends. Answers are
              autosaved locally.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {myAttempt ? (
              <div className="rounded-lg border border-border p-4">
                <p className="text-2xl font-semibold">
                  {myAttempt.score}/{myAttempt.total}
                </p>
                <p className="text-sm text-muted-foreground">
                  Submitted {new Date(myAttempt.submitted_at).toLocaleString()}
                </p>
              </div>
            ) : availability.status === "unpublished" ? (
              <p className="text-sm text-muted-foreground">This quiz has not been published yet.</p>
            ) : availability.status === "scheduled" ? (
              <p className="text-sm text-muted-foreground">
                This quiz opens on {new Date(availability.start).toLocaleString()} and closes{" "}
                {quiz.duration_minutes} minutes later.
              </p>
            ) : availability.status === "expired" ? (
              <p className="text-sm text-muted-foreground">
                This quiz closed at {new Date(availability.end).toLocaleString()}.
              </p>
            ) : !started ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  onClick={() => {
                    if ((data?.questions.length ?? 0) === 0) {
                      toast.error("No questions have been added yet");
                      return;
                    }
                    setSecondsLeft(quiz.duration_minutes * 60);
                    setStarted(true);
                  }}
                >
                  Start quiz
                </Button>
                {savedCount > 0 && (
                  <Button variant="outline" onClick={() => setStarted(true)}>
                    Resume ({savedCount} saved answer{savedCount === 1 ? "" : "s"})
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <p className="inline-flex items-center gap-2 rounded-md bg-secondary px-3 py-1.5 text-sm font-medium">
                  <Clock className="size-4" />
                  {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                  {String(secondsLeft % 60).padStart(2, "0")}
                </p>
                {(data?.questions ?? []).map((q, i) => (
                  <div key={q.id} className="rounded-lg border border-border p-4">
                    <p className="font-medium">
                      {i + 1}. {q.question}{" "}
                      <span className="text-xs text-muted-foreground">({q.marks} marks)</span>
                    </p>
                    <RadioGroup
                      className="mt-3"
                      value={answers[q.id]?.toString() ?? ""}
                      onValueChange={(v) => setAnswers((a) => ({ ...a, [q.id]: Number(v) }))}
                    >
                      {q.options.map((o, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <RadioGroupItem value={String(oi)} id={`${q.id}-${oi}`} />
                          <Label htmlFor={`${q.id}-${oi}`} className="font-normal">
                            {o}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                ))}
                <Button onClick={() => void submitAttempt(false)}>Submit paper</Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Results for staff */}
      {canManage && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-base">Results ({data?.attempts.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data?.attempts ?? []).map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm">
                <span>
                  {(data?.profiles ?? []).find((p) => p.id === a.student_id)?.full_name ??
                    "Student"}
                </span>
                <span className="font-medium">
                  {a.score}/{a.total}
                </span>
              </div>
            ))}
            {(data?.attempts ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No attempts recorded yet.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
