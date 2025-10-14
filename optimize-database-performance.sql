-- ============================================
-- DATABASE PERFORMANCE OPTIMIZATION FOR AWS PRODUCTION
-- Run this in Supabase SQL Editor to diagnose and fix performance issues
-- ============================================

-- ============================================
-- SECTION 1: CHECK CURRENT INDEXES
-- ============================================

SELECT 
    '=== CURRENT INDEXES ===' as section;

-- Check indexes on user_data table
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'user_data'
ORDER BY indexname;

-- Check indexes on user_profiles table
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'user_profiles'
ORDER BY indexname;

-- ============================================
-- SECTION 2: CREATE MISSING INDEXES
-- ============================================

SELECT 
    '=== CREATING MISSING INDEXES ===' as section;

-- Index on user_data.id (primary key should already exist, but ensure it's there)
CREATE INDEX IF NOT EXISTS idx_user_data_id ON public.user_data(id);

-- Index on user_profiles.user_id for fast lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);

-- Index on user_profiles.email for email lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_user_data_id_mission ON public.user_data(id, current_mission);

SELECT 'Indexes created successfully!' as status;

-- ============================================
-- SECTION 3: CHECK RLS POLICIES
-- ============================================

SELECT 
    '=== CHECKING RLS POLICIES ===' as section;

-- List all RLS policies on user_data
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual as policy_check,
    with_check
FROM pg_policies
WHERE tablename = 'user_data';

-- List all RLS policies on user_profiles
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual as policy_check,
    with_check
FROM pg_policies
WHERE tablename = 'user_profiles';

-- ============================================
-- SECTION 4: OPTIMIZE RLS POLICIES
-- ============================================

SELECT 
    '=== OPTIMIZING RLS POLICIES ===' as section;

-- Drop existing policies (they will be recreated with optimizations)
DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;

DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;

-- Create optimized RLS policies for user_data (simple, indexed)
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

-- Create optimized RLS policies for user_profiles (simple, indexed)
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

SELECT 'RLS policies optimized successfully!' as status;

-- ============================================
-- SECTION 5: ANALYZE TABLES
-- ============================================

SELECT 
    '=== ANALYZING TABLES ===' as section;

-- Update table statistics for better query planning
ANALYZE public.user_data;
ANALYZE public.user_profiles;

SELECT 'Table statistics updated!' as status;

-- ============================================
-- SECTION 6: CHECK TABLE STATISTICS
-- ============================================

SELECT 
    '=== TABLE STATISTICS ===' as section;

-- Check user_data statistics
SELECT 
    schemaname,
    tablename,
    n_live_tup as live_rows,
    n_dead_tup as dead_rows,
    last_vacuum,
    last_autovacuum,
    last_analyze,
    last_autoanalyze
FROM pg_stat_user_tables
WHERE tablename IN ('user_data', 'user_profiles');

-- ============================================
-- SECTION 7: CHECK QUERY PERFORMANCE
-- ============================================

SELECT 
    '=== QUERY PERFORMANCE TEST ===' as section;

-- Enable timing
\timing on

-- Test query performance (this will only work if pg_stat_statements is enabled)
-- If this fails, ignore it - it's just for diagnostics
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'pg_stat_statements'
    ) THEN
        RAISE NOTICE 'pg_stat_statements is enabled';
    ELSE
        RAISE NOTICE 'pg_stat_statements is not enabled - skipping performance stats';
    END IF;
END $$;

-- ============================================
-- SECTION 8: VERIFY SETUP
-- ============================================

SELECT 
    '=== VERIFICATION ===' as section;

-- Verify RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename IN ('user_data', 'user_profiles');

-- Count total indexes
SELECT 
    tablename,
    COUNT(*) as index_count
FROM pg_indexes
WHERE tablename IN ('user_data', 'user_profiles')
GROUP BY tablename;

-- Check for any missing constraints
SELECT 
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type
FROM information_schema.table_constraints tc
WHERE tc.table_name IN ('user_data', 'user_profiles')
ORDER BY tc.table_name, tc.constraint_type;

-- ============================================
-- SECTION 9: RECOMMENDATIONS
-- ============================================

SELECT 
    '=== RECOMMENDATIONS ===' as section;

-- Check for tables that might need vacuuming
SELECT 
    schemaname || '.' || tablename as table_name,
    n_dead_tup as dead_rows,
    CASE 
        WHEN n_live_tup > 0 
        THEN round(100.0 * n_dead_tup / n_live_tup, 2)
        ELSE 0 
    END as dead_row_percent,
    CASE
        WHEN n_dead_tup > 1000 AND n_live_tup > 0 AND (100.0 * n_dead_tup / n_live_tup) > 10
        THEN 'NEEDS VACUUM'
        ELSE 'OK'
    END as recommendation
FROM pg_stat_user_tables
WHERE tablename IN ('user_data', 'user_profiles');

-- ============================================
-- FINAL SUMMARY
-- ============================================

SELECT 
    '=== OPTIMIZATION COMPLETE ===' as section;

SELECT 
    'Database optimized for AWS production!' as status,
    'Check the results above for any warnings or recommendations' as note;

-- ============================================
-- OPTIONAL: MANUAL VACUUM (if recommended above)
-- ============================================

-- Uncomment these lines if the recommendations suggest vacuuming
-- VACUUM ANALYZE public.user_data;
-- VACUUM ANALYZE public.user_profiles;

