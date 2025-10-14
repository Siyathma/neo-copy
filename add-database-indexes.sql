-- ============================================
-- ADD CRITICAL INDEXES FOR PERFORMANCE
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Check existing indexes on user_data table
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'user_data';

-- 2. Check existing indexes on user_profiles table
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'user_profiles';

-- ============================================
-- ADD MISSING INDEXES
-- ============================================

-- Index on user_data.id (primary key should already have this, but let's ensure)
CREATE INDEX IF NOT EXISTS idx_user_data_id 
ON public.user_data(id);

-- Index on user_profiles.user_id (critical for lookups)
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id 
ON public.user_profiles(user_id);

-- Index on user_profiles.id (if it exists)
CREATE INDEX IF NOT EXISTS idx_user_profiles_id 
ON public.user_profiles(id);

-- ============================================
-- VERIFY INDEXES WERE CREATED
-- ============================================

SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public' 
  AND tablename IN ('user_data', 'user_profiles')
ORDER BY tablename, indexname;

-- ============================================
-- CHECK TABLE STATISTICS
-- ============================================

-- See how many rows in each table
SELECT 
    'user_data' as table_name,
    COUNT(*) as row_count
FROM public.user_data
UNION ALL
SELECT 
    'user_profiles' as table_name,
    COUNT(*) as row_count
FROM public.user_profiles;

-- ============================================
-- ANALYZE TABLES (Updates statistics for query planner)
-- ============================================

ANALYZE public.user_data;
ANALYZE public.user_profiles;

SELECT 'Indexes created and tables analyzed successfully!' as status;




