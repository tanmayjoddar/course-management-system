import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { GraduationCap, BookOpen, ShieldCheck, CalendarClock, ChevronRight, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AppRole } from "@/lib/auth";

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
  role: z.enum(["student", "instructor", "staff", "admin"], {
    errorMap: () => ({ message: "Select a role" }),
  }),
  identifier: z.string().trim().max(50).optional(),
  department: z.string().trim().max(100).optional(),
});

const ROLE_OPTIONS: { value: AppRole; label: string; description: string; icon: typeof BookOpen }[] = [
  {
    value: "student",
    label: "Student",
    description: "Enroll in courses, submit assignments, attempt quizzes",
    icon: GraduationCap,
  },
  {
    value: "instructor",
    label: "Instructor",
    description: "Manage courses, upload materials, grade submissions",
    icon: BookOpen,
  },
  {
    value: "staff",
    label: "Department Staff",
    description: "Build timetables, allocate instructors, manage records",
    icon: CalendarClock,
  },
  {
    value: "admin",
    label: "Administrator",
    description: "Full system access: users, roles, reports, analytics",
    icon: ShieldCheck,
  },
];

/** After login, fetch the user's primary role and navigate to the right portal.
 *  Falls back to user_metadata.requested_role when user_roles is empty
 *  (happens when Supabase email-confirmation is enabled — the role upsert
 *  during signup is skipped because there's no session yet).
 */
async function redirectByRole(
  userId: string,
  navigate: ReturnType<typeof useNavigate>,
  requestedRole?: AppRole,
) {
  // 1. If a role was passed directly (just registered with live session), use it.
  let role: AppRole | null = requestedRole ?? null;

  // 2. Otherwise query user_roles table.
  if (!role) {
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .order("role") // deterministic ordering
      .limit(1)
      .maybeSingle();
    role = (roleRow?.role as AppRole) ?? null;
  }

  // 3. If STILL no role (email-confirmation flow: role was never upserted),
  //    read from user_metadata.requested_role and bootstrap it now.
  if (!role) {
    const { data: userData } = await supabase.auth.getUser();
    const metaRole = userData?.user?.user_metadata?.["requested_role"] as AppRole | undefined;
    if (metaRole) {
      // Upsert now that the user has an authenticated session.
      await supabase
        .from("user_roles")
        .upsert({ user_id: userId, role: metaRole }, { onConflict: "user_id,role" });
      role = metaRole;
    }
  }

  // 4. Navigate to the correct portal.
  if (role === "admin") {
    navigate({ to: "/admin", replace: true });
  } else if (role === "staff") {
    navigate({ to: "/staff", replace: true });
  } else if (role === "instructor") {
    navigate({ to: "/instructor", replace: true });
  } else {
    // student or no role assigned yet
    navigate({ to: "/dashboard", replace: true });
  }
}

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [selectedRole, setSelectedRole] = useState<AppRole>("student");
  const [showPassword, setShowPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  useEffect(() => {
    if (!loading && user) void redirectByRole(user.id, navigate);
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
    toast.success("Welcome back!");
    await redirectByRole(data.user!.id, navigate);
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const raw = Object.fromEntries(fd);
    raw["role"] = selectedRole;
    const parsed = signUpSchema.safeParse(raw);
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
          requested_role: parsed.data.role,
        },
      },
    });

    if (error) {
      setBusy(false);
      toast.error(error.message);
      return;
    }

    // Email confirmation required — session is null.
    if (!data.session) {
      setBusy(false);
      toast.success(
        `Account registered as ${parsed.data.role} — check your email to confirm, then sign in.`,
      );
      return;
    }

    // We have a live session. Call the SECURITY DEFINER RPC which bypasses
    // RLS and atomically replaces whatever the trigger inserted with the
    // correct role the user actually selected.
    const uid = data.user!.id;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: rpcErr } = await (supabase.rpc as any)("set_my_role", {
      _role: parsed.data.role,
    });

    if (rpcErr) {
      setBusy(false);
      toast.error(`Account created but role could not be set: ${rpcErr.message}`);
      return;
    }

    void logActivity(uid, "register", "auth");
    setBusy(false);
    const label = ROLE_OPTIONS.find((r) => r.value === parsed.data.role)?.label ?? parsed.data.role;
    toast.success(`Account created as ${label}!`);
    await redirectByRole(uid, navigate, parsed.data.role);
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <div className="border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-6">
          <span className="grid size-8 place-items-center rounded-lg bg-ink text-ink-foreground">
            <GraduationCap className="size-4" />
          </span>
          <span className="font-display text-sm font-semibold">Course Management System</span>
          <span className="text-xs text-muted-foreground">· UIT, Burdwan University</span>
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 md:grid-cols-[1fr_1.1fr] md:py-24">
        {/* Left: hero copy */}
        <div className="self-center">
          <div className="hero-gradient inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-ink-foreground">
            PCC-IT651 · Software Engineering Lab
          </div>
          <h1 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">
            Access your academic workspace
          </h1>
          <p className="mt-3 text-muted-foreground">
            Students, instructors, department staff and administrators each get a portal tailored to
            their responsibilities.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              { icon: GraduationCap, text: "Students — enroll, submit, track progress" },
              { icon: BookOpen, text: "Instructors — manage courses, grade assignments" },
              { icon: CalendarClock, text: "Staff — timetables, allocations, records" },
              { icon: ShieldCheck, text: "Admins — users, roles, analytics, reports" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary">
                  <Icon className="size-3.5 text-primary" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm">
            <Link to="/" className="text-primary underline-offset-4 hover:underline">
              ← Back to home
            </Link>
          </p>
        </div>

        {/* Right: auth card */}
        <Card className="surface">
          <CardHeader className="pb-3">
            <CardTitle className="text-xl">Course Management System</CardTitle>
            <CardDescription>Use your institute email address to continue.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="signin">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Register</TabsTrigger>
              </TabsList>

              {/* ─── SIGN IN ─── */}
              <TabsContent value="signin">
                <form className="mt-1 space-y-4" onSubmit={handleSignIn} id="signin-form">
                  <div className="space-y-2">
                    <Label htmlFor="si-email">Email address</Label>
                    <Input
                      id="si-email"
                      name="email"
                      type="email"
                      placeholder="you@institute.edu"
                      required
                      maxLength={255}
                      autoComplete="email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="si-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="si-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        required
                        maxLength={72}
                        autoComplete="current-password"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                  <Button className="w-full" disabled={busy} size="lg">
                    {busy ? "Signing in…" : "Sign in"}
                    {!busy && <ChevronRight className="size-4" />}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    You'll be taken to your role-specific portal automatically.
                  </p>
                </form>
              </TabsContent>

              {/* ─── SIGN UP ─── */}
              <TabsContent value="signup">
                <form className="mt-1 space-y-4" onSubmit={handleSignUp} id="signup-form">
                  {/* Role selection */}
                  <div className="space-y-2">
                    <Label>I am registering as</Label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {ROLE_OPTIONS.map(({ value, label, description, icon: Icon }) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setSelectedRole(value)}
                          className={[
                            "flex items-start gap-3 rounded-lg border p-3 text-left text-sm transition-all",
                            selectedRole === value
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border hover:border-primary/50 hover:bg-secondary/60",
                          ].join(" ")}
                          id={`role-${value}`}
                        >
                          <span
                            className={[
                              "mt-0.5 grid size-7 shrink-0 place-items-center rounded-md",
                              selectedRole === value
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary text-muted-foreground",
                            ].join(" ")}
                          >
                            <Icon className="size-3.5" />
                          </span>
                          <span>
                            <span className="block font-medium leading-tight">{label}</span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                              {description}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Personal info */}
                  <div className="space-y-2">
                    <Label htmlFor="su-name">Full name</Label>
                    <Input
                      id="su-name"
                      name="full_name"
                      required
                      maxLength={100}
                      placeholder="Your full name"
                      autoComplete="name"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="su-id">
                        {selectedRole === "student"
                          ? "Roll number"
                          : selectedRole === "instructor"
                            ? "Employee ID"
                            : "Staff ID"}
                      </Label>
                      <Input
                        id="su-id"
                        name="identifier"
                        maxLength={50}
                        placeholder={
                          selectedRole === "student"
                            ? "2023-3017"
                            : selectedRole === "instructor"
                              ? "EMP-001"
                              : "STAFF-001"
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-dept">Department</Label>
                      <Input
                        id="su-dept"
                        name="department"
                        maxLength={100}
                        placeholder="Information Technology"
                        defaultValue="Information Technology"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-email">Email address</Label>
                    <Input
                      id="su-email"
                      name="email"
                      type="email"
                      required
                      maxLength={255}
                      placeholder="you@institute.edu"
                      autoComplete="email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="su-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="su-password"
                        name="password"
                        type={showSignupPassword ? "text" : "password"}
                        required
                        minLength={6}
                        maxLength={72}
                        placeholder="At least 6 characters"
                        autoComplete="new-password"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showSignupPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                  <Button className="w-full" disabled={busy} size="lg">
                    {busy ? "Creating account…" : `Create ${ROLE_OPTIONS.find((r) => r.value === selectedRole)?.label ?? ""} account`}
                    {!busy && <ChevronRight className="size-4" />}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    Your role will be set to{" "}
                    <strong>{ROLE_OPTIONS.find((r) => r.value === selectedRole)?.label}</strong>{" "}
                    upon registration.
                  </p>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
