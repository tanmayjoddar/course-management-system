import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { GraduationCap, LogOut, Menu, Bell, BookOpen, ShieldCheck, LayoutDashboard, Library } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, ROLE_LABEL } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function SiteHeader() {
  const { user, role, profile, hasRole, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  // Build role-specific nav links
  const links: { to: string; label: string; icon: typeof BookOpen }[] = [];

  if (user) {
    if (hasRole("admin")) {
      links.push({ to: "/admin", label: "Administration", icon: ShieldCheck });
      links.push({ to: "/courses", label: "Courses", icon: Library });
    } else if (hasRole("staff")) {
      links.push({ to: "/staff", label: "Department Portal", icon: Library });
      links.push({ to: "/courses", label: "Courses", icon: Library });
    } else if (hasRole("instructor")) {
      links.push({ to: "/instructor", label: "My Portal", icon: LayoutDashboard });
      links.push({ to: "/courses", label: "Courses", icon: Library });
      links.push({ to: "/dashboard", label: "Dashboard", icon: BookOpen });
    } else {
      // student / no role
      links.push({ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard });
      links.push({ to: "/courses", label: "Courses", icon: Library });
    }
  }

  const roleColors: Record<string, string> = {
    admin: "bg-destructive/15 text-destructive",
    staff: "bg-warning/15 text-warning-foreground",
    instructor: "bg-primary/15 text-primary",
    student: "bg-success/15 text-success-foreground",
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
        <Link to="/" className="flex items-center gap-2 font-display text-base font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-ink text-ink-foreground">
            <GraduationCap className="size-4" />
          </span>
          CMS<span className="hidden text-muted-foreground sm:inline">· UIT</span>
        </Link>

        {user && (
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                  pathname.startsWith(l.to) && "bg-secondary text-foreground",
                )}
              >
                <l.icon className="size-3.5" />
                {l.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-3">
          {loading ? null : user ? (
            <>
              <NotificationBell />
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold leading-tight">
                  {profile?.full_name || user.email}
                </p>
                {role && (
                  <span
                    className={cn(
                      "mt-0.5 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium",
                      roleColors[role] ?? "bg-secondary text-secondary-foreground",
                    )}
                  >
                    {ROLE_LABEL[role]}
                  </span>
                )}
              </div>
              <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
                <LogOut className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setOpen((o) => !o)}
                aria-label="Menu"
              >
                <Menu className="size-4" />
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile nav */}
      {user && open && (
        <nav className="flex flex-col gap-1 border-t border-border px-6 py-3 md:hidden">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary"
            >
              <l.icon className="size-4" />
              {l.label}
            </Link>
          ))}
          <button
            onClick={() => { setOpen(false); void signOut(); }}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </nav>
      )}
    </header>
  );
}

function NotificationBell() {
  const { user } = useAuth();
  const uid = user?.id ?? "";
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["notifications", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(10);
      return data ?? [];
    },
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", uid)
        .eq("is_read", false);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications", uid] }),
  });

  const unread = (data ?? []).filter((n) => !n.is_read).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-destructive text-[10px] font-semibold text-white">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <Button size="sm" variant="ghost" onClick={() => markAllRead.mutate()}>
              Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-80 overflow-auto">
          {(data ?? []).length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              No notifications yet.
            </p>
          )}
          {(data ?? []).map((n) => (
            <div
              key={n.id}
              className={cn(
                "border-b border-border px-4 py-3 text-sm last:border-0",
                !n.is_read && "bg-secondary/60",
              )}
            >
              <p className="font-medium">{n.title}</p>
              {n.body && <p className="text-muted-foreground">{n.body}</p>}
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(n.created_at).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
