import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/courses/$courseId")({
  component: CoursePage,
});

function CoursePage() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Course</h1>
    </div>
  );
}
