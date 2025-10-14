-- ============================================
-- DIAGNOSE user_data and user_profiles PERFORMANCE
-- Run this to see exactly what's slow
-- ============================================

-- 1. CHECK IF INDEXES EXIST
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('user_data', 'user_profiles')
  AND schemaname = 'public'
ORDER BY tablename, indexname;

-- 2. CHECK TABLE SIZES
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
    pg_total_relation_size(schemaname||'.'||tablename) AS size_bytes
FROM pg_tables
WHERE tablename IN ('user_data', 'user_profiles')
  AND schemaname = 'public';

-- 3. TEST QUERY PERFORMANCE ON user_data
-- IMPORTANT: Replace 'YOUR_USER_ID_HERE' with an actual user ID from your database
DO $$
DECLARE
    start_time timestamp;
    end_time timestamp;
    duration interval;
    sample_id uuid;
BEGIN
    -- Get a sample user ID
    SELECT id INTO sample_id FROM public.user_data LIMIT 1;
    
    IF sample_id IS NOT NULL THEN
        -- Test the query that's timing out
        start_time := clock_timestamp();
        
        PERFORM * FROM public.user_data 
        WHERE id = sample_id;
        
        end_time := clock_timestamp();
        duration := end_time - start_time;
        
        RAISE NOTICE 'user_data query took: % ms', EXTRACT(milliseconds FROM duration);
    ELSE
        RAISE NOTICE 'No user_data rows found';
    END IF;
END $$;

-- 4. TEST QUERY PERFORMANCE ON user_profiles
DO $$
DECLARE
    start_time timestamp;
    end_time timestamp;
    duration interval;
    sample_id uuid;
BEGIN
    -- Get a sample user ID
    SELECT user_id INTO sample_id FROM public.user_profiles LIMIT 1;
    
    IF sample_id IS NOT NULL THEN
        -- Test the query
        start_time := clock_timestamp();
        
        PERFORM * FROM public.user_profiles 
        WHERE user_id = sample_id;
        
        end_time := clock_timestamp();
        duration := end_time - start_time;
        
        RAISE NOTICE 'user_profiles query took: % ms', EXTRACT(milliseconds FROM duration);
    ELSE
        RAISE NOTICE 'No user_profiles rows found';
    END IF;
END $$;

-- 5. CHECK RLS POLICIES
SELECT 
    tablename,
    policyname,
    cmd as operation,
    qual as using_check,
    with_check
FROM pg_policies
WHERE tablename IN ('user_data', 'user_profiles')
ORDER BY tablename, policyname;

-- 6. CHECK FOR MISSING INDEXES
SELECT 
    'user_data' as table_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_indexes 
            WHERE tablename = 'user_data' AND indexdef LIKE '%id%'
        ) THEN '✓ Has index on id'
        ELSE '✗ MISSING index on id'
    END as index_status
UNION ALL
SELECT 
    'user_profiles' as table_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_indexes 
            WHERE tablename = 'user_profiles' AND indexdef LIKE '%user_id%'
        ) THEN '✓ Has index on user_id'
        ELSE '✗ MISSING index on user_id'
    END as index_status;

SELECT '=== DIAGNOSIS COMPLETE ===' as status;




