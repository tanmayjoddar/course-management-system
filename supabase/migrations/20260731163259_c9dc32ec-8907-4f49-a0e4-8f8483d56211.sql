-- ROLES
CREATE TYPE public.app_role AS ENUM ('admin', 'instructor', 'student', 'staff');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  department text,
  identifier text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','staff'));
$$;

-- COURSES
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  department text NOT NULL DEFAULT 'Information Technology',
  credits int NOT NULL DEFAULT 4,
  semester int NOT NULL DEFAULT 6,
  capacity int NOT NULL DEFAULT 60,
  instructor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.courses TO authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_course_instructor(_user_id uuid, _course_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.courses WHERE id = _course_id AND instructor_id = _user_id);
$$;

CREATE TABLE public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active',
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, student_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enrollments TO authenticated;
GRANT ALL ON public.enrollments TO service_role;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_enrolled(_user_id uuid, _course_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.enrollments WHERE course_id = _course_id AND student_id = _user_id);
$$;

CREATE TABLE public.materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.materials TO authenticated;
GRANT ALL ON public.materials TO service_role;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  due_at timestamptz,
  max_marks int NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assignments TO authenticated;
GRANT ALL ON public.assignments TO service_role;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text,
  file_url text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  marks int,
  feedback text,
  graded_at timestamptz,
  UNIQUE (assignment_id, student_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.submissions TO authenticated;
GRANT ALL ON public.submissions TO service_role;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.course_of_assignment(_assignment_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT course_id FROM public.assignments WHERE id = _assignment_id;
$$;

CREATE TABLE public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  duration_minutes int NOT NULL DEFAULT 15,
  scheduled_at timestamptz,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quizzes TO authenticated;
GRANT ALL ON public.quizzes TO service_role;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index int NOT NULL DEFAULT 0,
  marks int NOT NULL DEFAULT 1,
  position int NOT NULL DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_questions TO authenticated;
GRANT ALL ON public.quiz_questions TO service_role;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.course_of_quiz(_quiz_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT course_id FROM public.quizzes WHERE id = _quiz_id;
$$;

CREATE TABLE public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score int NOT NULL DEFAULT 0,
  total int NOT NULL DEFAULT 0,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (quiz_id, student_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_attempts TO authenticated;
GRANT ALL ON public.quiz_attempts TO service_role;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.project_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  name text NOT NULL,
  topic text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_groups TO authenticated;
GRANT ALL ON public.project_groups TO service_role;
ALTER TABLE public.project_groups ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.project_groups(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE (group_id, student_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.group_members TO authenticated;
GRANT ALL ON public.group_members TO service_role;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.course_of_group(_group_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT course_id FROM public.project_groups WHERE id = _group_id;
$$;

CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  day_of_week int NOT NULL DEFAULT 1,
  start_time time NOT NULL DEFAULT '10:00',
  end_time time NOT NULL DEFAULT '11:00',
  room text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedules TO authenticated;
GRANT ALL ON public.schedules TO service_role;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;

-- POLICIES
CREATE POLICY "profiles readable by authenticated" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles insert own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "profiles update own or admin" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "profiles delete admin" ON public.profiles FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE POLICY "roles read own or admin" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "courses readable" ON public.courses FOR SELECT TO authenticated USING (true);
CREATE POLICY "courses insert" ON public.courses FOR INSERT TO authenticated WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.has_role(auth.uid(),'instructor'));
CREATE POLICY "courses update" ON public.courses FOR UPDATE TO authenticated USING (public.is_staff_or_admin(auth.uid()) OR instructor_id = auth.uid());
CREATE POLICY "courses delete" ON public.courses FOR DELETE TO authenticated USING (public.is_staff_or_admin(auth.uid()) OR instructor_id = auth.uid());

CREATE POLICY "enrollments read" ON public.enrollments FOR SELECT TO authenticated USING (student_id = auth.uid() OR public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));
CREATE POLICY "enrollments insert own" ON public.enrollments FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "enrollments delete own" ON public.enrollments FOR DELETE TO authenticated USING (student_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));

CREATE POLICY "materials read" ON public.materials FOR SELECT TO authenticated USING (true);
CREATE POLICY "materials write" ON public.materials FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));

CREATE POLICY "assignments read" ON public.assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "assignments write" ON public.assignments FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));

CREATE POLICY "submissions read" ON public.submissions FOR SELECT TO authenticated USING (
  student_id = auth.uid() OR public.is_staff_or_admin(auth.uid())
  OR public.is_course_instructor(auth.uid(), public.course_of_assignment(assignment_id)));
CREATE POLICY "submissions insert own" ON public.submissions FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());
CREATE POLICY "submissions update" ON public.submissions FOR UPDATE TO authenticated USING (
  student_id = auth.uid() OR public.is_staff_or_admin(auth.uid())
  OR public.is_course_instructor(auth.uid(), public.course_of_assignment(assignment_id)));
CREATE POLICY "submissions delete own" ON public.submissions FOR DELETE TO authenticated USING (student_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));

CREATE POLICY "quizzes read" ON public.quizzes FOR SELECT TO authenticated USING (
  is_published OR public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));
CREATE POLICY "quizzes write" ON public.quizzes FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));

CREATE POLICY "questions read" ON public.quiz_questions FOR SELECT TO authenticated USING (
  public.is_staff_or_admin(auth.uid())
  OR public.is_course_instructor(auth.uid(), public.course_of_quiz(quiz_id))
  OR public.is_enrolled(auth.uid(), public.course_of_quiz(quiz_id)));
CREATE POLICY "questions write" ON public.quiz_questions FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), public.course_of_quiz(quiz_id)))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), public.course_of_quiz(quiz_id)));

CREATE POLICY "attempts read" ON public.quiz_attempts FOR SELECT TO authenticated USING (
  student_id = auth.uid() OR public.is_staff_or_admin(auth.uid())
  OR public.is_course_instructor(auth.uid(), public.course_of_quiz(quiz_id)));
CREATE POLICY "attempts insert own" ON public.quiz_attempts FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

CREATE POLICY "groups read" ON public.project_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "groups write" ON public.project_groups FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));

CREATE POLICY "group members read" ON public.group_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "group members write" ON public.group_members FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), public.course_of_group(group_id)))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), public.course_of_group(group_id)));

CREATE POLICY "announcements read" ON public.announcements FOR SELECT TO authenticated USING (true);
CREATE POLICY "announcements write" ON public.announcements FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR (course_id IS NOT NULL AND public.is_course_instructor(auth.uid(), course_id)))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR (course_id IS NOT NULL AND public.is_course_instructor(auth.uid(), course_id)));

CREATE POLICY "schedules read" ON public.schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "schedules write" ON public.schedules FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id))
  WITH CHECK (public.is_staff_or_admin(auth.uid()) OR public.is_course_instructor(auth.uid(), course_id));

-- SIGNUP TRIGGER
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

  BEGIN
    _role := COALESCE(NULLIF(NEW.raw_user_meta_data->>'role',''), 'student')::public.app_role;
  EXCEPTION WHEN others THEN
    _role := 'student';
  END;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _role)
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();