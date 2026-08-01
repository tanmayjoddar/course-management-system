import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/quiz/$quizId")({
  component: QuizPage,
});

function QuizPage() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Quiz</h1>
    </div>
  );
}
