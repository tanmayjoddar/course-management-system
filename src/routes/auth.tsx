import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { GraduationCap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Course Management System" },
      {
        name: "description",
        content:
          "Sign in or register to access courses, assignments, grades and quizzes in the Course Management System.",
      },
      { property: "og:title", content: "Sign in — Course Management System" },
      {
        property: "og:description",
        content: "Secure role-based access for students, instructors, staff and administrators.",
      },
    ],
  }),
  component: AuthPage,
});

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(6, "Password must be at least 6 characters").max(72),
});

const signUpSchema = signInSchema.extend({
  full_name: z.string().trim().min(2, "Enter your full name").max(100),
  identifier: z.string().trim().max(50).optional(),
  department: z.string().trim().max(100).optional(),
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard", replace: true });
  }, [user, loading, navigate]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signInSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid details");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.user) void logActivity(data.user.id, "login", "auth");
    toast.success("Welcome back");
    navigate({ to: "/dashboard" });
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid details");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: parsed.data.full_name,
          identifier: parsed.data.identifier ?? "",
          department: parsed.data.department ?? "",
        },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data.session) {
      toast.success("Account created — check your email to confirm before signing in.");
      return;
    }
    if (data.user) void logActivity(data.user.id, "register", "auth");
    toast.success("Account created");
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 md:grid-cols-[1fr_1.05fr] md:py-24">
      <div className="self-center">
        <span className="grid size-11 place-items-center rounded-xl bg-ink text-ink-foreground">
          <GraduationCap className="size-5" />
        </span>
        <h1 className="mt-5 text-3xl font-semibold">Access your academic workspace</h1>
        <p className="mt-3 text-muted-foreground">
          Students, instructors, department staff and administrators each get a workspace matched to
          their responsibilities.
        </p>
        <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
          <li>· Enroll in courses and track progress</li>
          <li>· Submit assignments and attempt quizzes</li>
          <li>· Manage courses, grades and timetables</li>
        </ul>
        <p className="mt-6 text-sm">
          <Link to="/" className="text-primary underline-offset-4 hover:underline">
            Back to home
          </Link>
        </p>
      </div>

      <Card className="surface">
        <CardHeader>
          <CardTitle>Course Management System</CardTitle>
          <CardDescription>Sign in with your institute email address.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Register</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form className="space-y-4" onSubmit={handleSignIn}>
                <div className="space-y-2">
                  <Label htmlFor="si-email">Email</Label>
                  <Input id="si-email" name="email" type="email" required maxLength={255} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="si-password">Password</Label>
                  <Input id="si-password" name="password" type="password" required maxLength={72} />
                </div>
                <Button className="w-full" disabled={busy}>
                  {busy ? "Signing in…" : "Sign in"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form className="space-y-4" onSubmit={handleSignUp}>
                <div className="space-y-2">
                  <Label htmlFor="su-name">Full name</Label>
                  <Input id="su-name" name="full_name" required maxLength={100} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="su-id">Roll / Employee no.</Label>
                    <Input id="su-id" name="identifier" maxLength={50} placeholder="2023-3017" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-dept">Department</Label>
                    <Input
                      id="su-dept"
                      name="department"
                      maxLength={100}
                      placeholder="Information Technology"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  New accounts register as <strong>Student</strong>. Instructor, staff and
                  administrator roles are granted by an administrator after signup.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="su-email">Email</Label>
                  <Input id="su-email" name="email" type="email" required maxLength={255} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="su-password">Password</Label>
                  <Input
                    id="su-password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    maxLength={72}
                  />
                </div>
                <Button className="w-full" disabled={busy}>
                  {busy ? "Creating account…" : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
