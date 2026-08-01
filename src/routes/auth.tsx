import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  return (
    <div className="container mx-auto max-w-md px-4 py-8">
      <h1 className="text-2xl font-semibold">Sign in</h1>
    </div>
  );
}
