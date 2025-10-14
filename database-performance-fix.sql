-- ============================================
-- DATABASE PERFORMANCE FIX
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. CREATE CRITICAL INDEXES FOR FAST LOOKUPS
-- These indexes dramatically speed up queries

-- Index on user_data.id (PRIMARY KEY should already exist, but ensure it)
CREATE INDEX IF NOT EXISTS idx_user_data_id ON public.user_data(id);

-- Index on user_profiles.user_id (CRITICAL for joining)
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);

-- Index on user_profiles.email (for email lookups)
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);

-- Index on missions.mission_uid (for mission lookups)
CREATE INDEX IF NOT EXISTS idx_missions_mission_uid ON public.missions(mission_uid);

-- Index on missions.order_no (for sorting)
CREATE INDEX IF NOT EXISTS idx_missions_order_no ON public.missions(order_no);

-- 2. UPDATE TABLE STATISTICS (helps query planner)
ANALYZE public.user_data;
ANALYZE public.user_profiles;
ANALYZE public.missions;

-- 3. CHECK CURRENT RLS POLICIES (should be SIMPLE for performance)
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd as operation,
    qual as policy_check,
    with_check
FROM pg_policies
WHERE tablename IN ('user_data', 'user_profiles', 'missions')
ORDER BY tablename, policyname;

-- 4. VERIFY INDEXES WERE CREATED
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('user_data', 'user_profiles', 'missions')
    AND schemaname = 'public'
ORDER BY tablename, indexname;

-- 5. CHECK TABLE SIZES
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
    pg_total_relation_size(schemaname||'.'||tablename) AS size_bytes
FROM pg_tables
WHERE tablename IN ('user_data', 'user_profiles', 'missions')
    AND schemaname = 'public'
ORDER BY size_bytes DESC;

-- ============================================
-- OPTIONAL: SIMPLIFY RLS POLICIES IF SLOW
-- ============================================
-- Only run these if queries are still slow after indexing

-- Simple RLS: user_data (users can only see their own data)
-- DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
-- CREATE POLICY "Users can view own data" ON public.user_data
--     FOR SELECT
--     USING (auth.uid() = id);

-- Simple RLS: user_profiles (users can only see their own profile)
-- DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
-- CREATE POLICY "Users can view own profile" ON public.user_profiles
--     FOR SELECT
--     USING (auth.uid() = user_id);

-- Simple RLS: missions (everyone can read)
-- DROP POLICY IF EXISTS "Anyone can read missions" ON public.missions;
-- CREATE POLICY "Anyone can read missions" ON public.missions
--     FOR SELECT
--     USING (true);

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Test query performance (should be < 50ms)
EXPLAIN ANALYZE
SELECT 
    ud.*,
    up.*
FROM user_data ud
LEFT JOIN user_profiles up ON up.user_id = ud.id
WHERE ud.id = auth.uid();

-- Check for missing indexes
SELECT 
    schemaname,
    tablename,
    attname as column_name,
    n_distinct,
    correlation
FROM pg_stats
WHERE tablename IN ('user_data', 'user_profiles', 'missions')
    AND schemaname = 'public'
ORDER BY tablename, attname;

PRINT '✅ Database optimization complete!';
PRINT 'If queries are still slow (>1 second), check:';
PRINT '1. RLS policies (should be simple)';
PRINT '2. Supabase region (should match AWS region)';
PRINT '3. Network latency (use AWS Amplify in same region as Supabase)';

