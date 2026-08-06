-- =============================================================================
-- FIX: Admin role changes not persisting
-- =============================================================================
-- PROBLEM:
--   The user_roles table only has SELECT granted to authenticated users.
--   When an admin adds/removes a role from the UI, the INSERT/DELETE
--   fails silently (RLS blocks it) but the frontend shows "Role updated".
--
-- FIX:
--   1. Grant INSERT, UPDATE, DELETE on user_roles to authenticated
--   2. Add a permissive RLS policy so only admins can write
-- =============================================================================

-- Step 1: Grant write permissions
GRANT INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;

-- Step 2: Drop existing policies on user_roles to start clean
DROP POLICY IF EXISTS "roles read own or admin" ON public.user_roles;
DROP POLICY IF EXISTS "roles write admin" ON public.user_roles;

-- Step 3: Re-create SELECT policy (users can read own roles, admins can read all)
CREATE POLICY "roles read own or admin" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Step 4: Re-create write policy (only admins can insert/delete roles)
CREATE POLICY "roles write admin" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =============================================================================
-- Verify: run this after to confirm permissions are set
-- =============================================================================
-- SELECT
--   grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_name = 'user_roles' AND table_schema = 'public';
