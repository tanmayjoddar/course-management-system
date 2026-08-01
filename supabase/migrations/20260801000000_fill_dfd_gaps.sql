-- =============================================================================
-- DFD gap-fill migration (cross-check #2)
-- Adds the data stores the Level 1/2 DFD specifies but the app was missing:
--   D2  Activity Log & Audit Trail          -> public.activity_logs
--   D3  Reports & Analytics Repository      -> public.reports
--   D6  Grades & Attendance Records         -> public.attendance (grades live in submissions)
--   D10 Project & Submission Repository     -> public.project_submissions
-- Plus a notification store, a public file bucket for uploads, a hardened
-- signup trigger (self-assigned roles removed; first user bootstraps as admin)
-- and admin role-write RLS on user_roles.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- D2: Activity Log & Audit Trail
-- -----------------------------------------------------------------------------
CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL DEFAULT '',
  entity_id text,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.activity_logs TO authenticated;
GRANT ALL ON public.activity_logs TO service_role;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "activity read own or staff" ON public.activity_logs FOR SELECT TO authenticated
  USING (actor_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "activity insert own" ON public.activity_logs FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- -----------------------------------------------------------------------------
-- D3: Reports & Analytics Repository
-- -----------------------------------------------------------------------------
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  report_type text NOT NULL DEFAULT 'analytics',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reports read staff" ON public.reports FOR SELECT TO authenticated
  USING (public.is_staff_or_admin(auth.uid()));
CREATE POLICY "reports insert staff" ON public.reports FOR INSERT TO authenticated
  WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE POLICY "reports delete admin" ON public.reports FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

-- -----------------------------------------------------------------------------
-- D6: Attendance Records
-- -----------------------------------------------------------------------------
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'present' CHECK (status IN ('present','absent','late')),
  marked_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, student_id, date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance TO authenticated;
GRANT ALL ON public.attendance TO service_role;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "attendance read" ON public.attendance FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.is_staff_or_admin(auth.uid())
    OR public.is_course_instructor(auth.uid(), course_id));
CREATE POLICY "attendance write" ON public.attendance FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));

-- -----------------------------------------------------------------------------
-- D10: Project & Submission Repository
-- (project_groups already stores group/team data + assigned topic; this adds
--  the team submissions + progress payload the DFD requires, plus evaluation.)
-- -----------------------------------------------------------------------------
CREATE TABLE public.project_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.project_groups(id) ON DELETE CASCADE,
  submitted_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text,
  file_url text,
  progress text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  marks int,
  feedback text,
  evaluated_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_submissions TO authenticated;
GRANT ALL ON public.project_submissions TO service_role;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "submissions project read" ON public.project_submissions FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "submissions project insert" ON public.project_submissions FOR INSERT TO authenticated
  WITH CHECK (submitted_by = auth.uid() OR public.is_staff_or_admin(auth.uid())
    OR public.is_course_instructor(auth.uid(), course_id));
CREATE POLICY "submissions project evaluate" ON public.project_submissions FOR UPDATE TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));
CREATE POLICY "submissions project delete" ON public.project_submissions FOR DELETE TO authenticated
  USING (submitted_by = auth.uid() OR public.is_staff_or_admin(auth.uid())
    OR public.is_course_instructor(auth.uid(), course_id));

-- -----------------------------------------------------------------------------
-- Notifications (enrollment confirmations, quiz availability, grades posted)
-- -----------------------------------------------------------------------------
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications read own" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "notifications write own" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
-- Notification inserts are performed by instructors/staff/admins when they
-- publish a quiz or grade work, and by the system on enrollment.
CREATE POLICY "notifications insert staff or instructor" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.has_role(auth.uid(),'instructor')
    OR user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- File storage bucket for uploaded course materials & assignment files.
-- Bucket is public so client-rendered URLs resolve without auth headers.
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('course-files', 'course-files', true, 10485760, NULL)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "course-files read" ON storage.objects;
DROP POLICY IF EXISTS "course-files write" ON storage.objects;
CREATE POLICY "course-files read" ON storage.objects FOR SELECT USING (bucket_id = 'course-files');
CREATE POLICY "course-files write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'course-files');
GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;

-- -----------------------------------------------------------------------------
-- SECURITY FIX: self-assigned roles removed.
--   * A freshly provisioned account is always 'student'.
--   * The very first account created in a database bootstraps as 'admin' so
--     an administrator can then grant instructor/staff roles from the UI.
--   * The 'role' claim sent in user_meta_data is deliberately IGNORED.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _role public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, email, department, identifier)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    NULLIF(NEW.raw_user_meta_data->>'department', ''),
    NULLIF(NEW.raw_user_meta_data->>'identifier', '')
  )
  ON CONFLICT (id) DO NOTHING;

  _role := 'student';
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id <> NEW.id) THEN
    _role := 'admin';
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _role)
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- Admin can grant/revoke roles from the UI (user_roles currently only has a
-- SELECT policy; add write for admins).
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "roles write admin" ON public.user_roles;
CREATE POLICY "roles write admin" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
-- The original migration only granted SELECT on user_roles; RLS policies cannot
-- widen access without the underlying privilege, so grant write to authenticated.
GRANT INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
