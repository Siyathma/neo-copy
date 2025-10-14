-- ============================================
-- FIX GOOGLE OAUTH USER DATA ISSUE (CORRECTED)
-- Run this in Supabase SQL Editor
-- ============================================

-- This script fixes the issue where Google OAuth users get stuck loading
-- because their user_data row doesn't exist

-- ============================================
-- STEP 1: Check for users with missing user_data
-- ============================================

SELECT 
    'Users with user_profiles but NO user_data:' as status,
    COUNT(*) as count
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL;

-- Show details of affected users
SELECT 
    up.user_id,
    up.email,
    up.full_name,
    up.created_at,
    'MISSING user_data row' as issue
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL
ORDER BY up.created_at DESC;

-- ============================================
-- STEP 2: Create missing user_data rows for Google OAuth users
-- ============================================

-- This will create user_data rows for ALL users who have a profile but no data
-- NOTE: user_data table has columns: id, current_mission, xp, total_time_spent, k_level
INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level)
SELECT 
    up.user_id,
    0,  -- Start at mission 0
    0,  -- Start with 0 XP
    0,  -- Start with 0 time spent
    0   -- Start at K-level 0
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- STEP 3: Verify the fix
-- ============================================

SELECT 
    'After fix - Users with missing user_data:' as status,
    COUNT(*) as count
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL;

-- ============================================
-- STEP 4: Create trigger to auto-create user_data for future users
-- ============================================

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS auto_create_user_data_on_profile ON user_profiles;
DROP FUNCTION IF EXISTS auto_create_user_data();

-- Create function to auto-create user_data
CREATE OR REPLACE FUNCTION auto_create_user_data()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert user_data row when user_profile is created
  INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level)
  VALUES (NEW.user_id, 0, 0, 0, 0)
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on user_profiles
CREATE TRIGGER auto_create_user_data_on_profile
AFTER INSERT ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION auto_create_user_data();

-- ============================================
-- STEP 5: Verify RLS policies are correct
-- ============================================

-- Check existing RLS policies on user_data
SELECT 
    policyname,
    cmd as operation,
    qual as using_condition,
    with_check
FROM pg_policies
WHERE tablename = 'user_data'
ORDER BY policyname;

-- If RLS policies are missing or incorrect, run these:

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;

-- Create simple, fast RLS policies
CREATE POLICY "Users can view own data" ON public.user_data
    FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON public.user_data
    FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own data" ON public.user_data
    FOR INSERT 
    WITH CHECK (auth.uid() = id);

-- Ensure RLS is enabled
ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 6: Final verification
-- ============================================

SELECT '✅ Fix complete! All users should now have user_data rows.' as status;

-- Show summary
SELECT 
    (SELECT COUNT(*) FROM user_profiles) as total_profiles,
    (SELECT COUNT(*) FROM user_data) as total_user_data,
    (SELECT COUNT(*) FROM user_profiles up LEFT JOIN user_data ud ON up.user_id = ud.id WHERE ud.id IS NULL) as missing_user_data;

