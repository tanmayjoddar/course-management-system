-- =============================================================================
-- Migration: Allow requested_role from user metadata in signup trigger
--
-- The previous migration hardcoded 'student' for all new users and explicitly
-- ignored the 'role' claim in user_meta_data for security reasons.
--
-- For this educational/lab project we WANT users to self-select their role on
-- signup. We restore that behaviour while keeping the first-user-is-admin rule.
--
-- We also add an RLS policy so authenticated users can INSERT their own role
-- (needed as a fallback when email confirmation is enabled and the trigger
-- hasn't fired yet with a live session).
-- =============================================================================

-- 1. Update the signup trigger to honour `requested_role` from metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _role public.app_role;
BEGIN
  -- Create the profile row.
  INSERT INTO public.profiles (id, full_name, email, department, identifier)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    NULLIF(NEW.raw_user_meta_data->>'department', ''),
    NULLIF(NEW.raw_user_meta_data->>'identifier', '')
  )
  ON CONFLICT (id) DO NOTHING;

  -- First user ever gets 'admin' regardless of what they requested.
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id <> NEW.id) THEN
    _role := 'admin';
  ELSE
    -- Try to use the role the user requested; fall back to 'student'.
    BEGIN
      _role := COALESCE(
        NULLIF(NEW.raw_user_meta_data->>'requested_role', ''),
        'student'
      )::public.app_role;
    EXCEPTION WHEN others THEN
      _role := 'student';
    END;
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 2. Allow any authenticated user to insert/upsert ONLY their own role row.
--    This is used as a fallback when email-confirmation is enabled:
--    the trigger fires during auth.users INSERT (before any session exists)
--    and should handle the role. But if it failed or the row is missing,
--    the client can bootstrap it on first sign-in.
DROP POLICY IF EXISTS "roles insert own" ON public.user_roles;
CREATE POLICY "roles insert own" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Also allow a user to read ALL of their own role rows (not just one).
-- The existing "roles read own or admin" policy already covers this but
-- let's be explicit about upsert/update for self.
DROP POLICY IF EXISTS "roles upsert own" ON public.user_roles;
CREATE POLICY "roles upsert own" ON public.user_roles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
