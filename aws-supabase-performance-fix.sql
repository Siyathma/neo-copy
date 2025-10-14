-- ============================================
-- AWS SUPABASE PERFORMANCE OPTIMIZATION
-- Run this in Supabase SQL Editor to fix slow queries
-- ============================================

-- ============================================
-- STEP 1: Check current indexes
-- ============================================

SELECT 
    '=== CURRENT INDEXES ON user_data ===' as section;

SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'user_data'
ORDER BY indexname;

-- ============================================
-- STEP 2: Create missing indexes for performance
-- ============================================

SELECT 
    '=== CREATING PERFORMANCE INDEXES ===' as section;

-- Primary key index (should already exist)
CREATE INDEX IF NOT EXISTS idx_user_data_id ON public.user_data(id);

-- Index for mission progress queries
CREATE INDEX IF NOT EXISTS idx_user_data_current_mission ON public.user_data(current_mission);

-- Index for XP queries
CREATE INDEX IF NOT EXISTS idx_user_data_xp ON public.user_data(xp);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_user_data_id_mission_xp ON public.user_data(id, current_mission, xp);

SELECT '✅ Performance indexes created!' as status;

-- ============================================
-- STEP 3: Check user_profiles indexes
-- ============================================

SELECT 
    '=== CURRENT INDEXES ON user_profiles ===' as section;

SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'user_profiles'
ORDER BY indexname;

-- Create missing indexes for user_profiles
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);

-- ============================================
-- STEP 4: Optimize RLS policies for performance
-- ============================================

SELECT 
    '=== OPTIMIZING RLS POLICIES ===' as section;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;

DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;

-- Create optimized RLS policies (simple and fast)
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

CREATE POLICY "Users can view own profile" ON public.user_profiles
    FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.user_profiles
    FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

-- Ensure RLS is enabled
ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

SELECT '✅ RLS policies optimized!' as status;

-- ============================================
-- STEP 5: Analyze tables for query optimization
-- ============================================

SELECT 
    '=== ANALYZING TABLES FOR OPTIMIZATION ===' as section;

-- Update table statistics for better query planning
ANALYZE public.user_data;
ANALYZE public.user_profiles;

SELECT '✅ Tables analyzed for optimization!' as status;

-- ============================================
-- STEP 6: Check for missing user_data rows
-- ============================================

SELECT 
    '=== CHECKING FOR MISSING user_data ROWS ===' as section;

-- Find users without user_data
SELECT 
    up.user_id,
    up.email,
    up.full_name,
    'MISSING user_data row' as issue
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL;

-- Create missing user_data rows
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
-- STEP 7: Create auto-trigger for future users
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
-- STEP 8: Final verification
-- ============================================

SELECT 
    '=== PERFORMANCE OPTIMIZATION COMPLETE ===' as section;

-- Show summary
SELECT 
    (SELECT COUNT(*) FROM user_profiles) as total_profiles,
    (SELECT COUNT(*) FROM user_data) as total_user_data,
    (SELECT COUNT(*) FROM user_profiles up LEFT JOIN user_data ud ON up.user_id = ud.id WHERE ud.id IS NULL) as missing_user_data;

-- Show all indexes
SELECT 
    '=== FINAL INDEX SUMMARY ===' as section;

SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('user_data', 'user_profiles')
ORDER BY tablename, indexname;

SELECT '🎯 AWS Supabase performance optimization complete!' as status;

