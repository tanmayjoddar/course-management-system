-- =============================================================================
-- DIAGNOSTIC & FIX for Instructor Portal showing 0
-- Run in Supabase SQL Editor
-- =============================================================================

-- STEP 1: See ALL courses and their instructor
SELECT id, code, title, instructor_id FROM public.courses;

-- STEP 2: See ALL instructors
SELECT p.full_name, p.email, ur.role
FROM public.user_roles ur
JOIN public.profiles p ON p.id = ur.user_id
WHERE ur.role = 'instructor';

-- STEP 3: See who is assigned where
SELECT c.code, c.title, p.full_name as instructor_name, c.instructor_id
FROM public.courses c
LEFT JOIN public.profiles p ON p.id = c.instructor_id;

-- =============================================================================
-- ONE-CLICK FIX: Assign ALL unassigned courses to Adrish Das
-- (Uncomment and run this)
-- =============================================================================
-- UPDATE public.courses
-- SET instructor_id = (
--   SELECT id FROM public.profiles WHERE full_name ILIKE '%adrish das%' LIMIT 1
-- )
-- WHERE instructor_id IS NULL;

-- =============================================================================
-- BETTER FIX: Let each instructor pick their course
-- Run this to see which courses have NO instructor assigned:
-- =============================================================================
-- SELECT id, code, title FROM public.courses WHERE instructor_id IS NULL;
