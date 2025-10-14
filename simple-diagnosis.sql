-- ============================================
-- SIMPLE DIAGNOSIS - Shows clear results
-- ============================================

-- 1. CHECK IF INDEXES EXIST
SELECT 
    '1. CHECKING INDEXES' as step,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('user_data', 'user_profiles')
  AND schemaname = 'public'
ORDER BY tablename, indexname;

-- 2. CHECK IF CRITICAL INDEXES ARE MISSING
SELECT 
    '2. INDEX STATUS' as step,
    'user_data.id' as index_location,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_indexes 
            WHERE tablename = 'user_data' 
              AND schemaname = 'public'
              AND (indexdef LIKE '%id)%' OR indexdef LIKE '%pkey%')
        ) THEN '✓ HAS INDEX'
        ELSE '✗ MISSING INDEX - WILL BE SLOW!'
    END as status;

SELECT 
    '2. INDEX STATUS' as step,
    'user_profiles.user_id' as index_location,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_indexes 
            WHERE tablename = 'user_profiles' 
              AND schemaname = 'public'
              AND indexdef LIKE '%user_id%'
        ) THEN '✓ HAS INDEX'
        ELSE '✗ MISSING INDEX - WILL BE SLOW!'
    END as status;

-- 3. TABLE SIZES
SELECT 
    '3. TABLE SIZES' as step,
    tablename,
    pg_size_pretty(pg_total_relation_size('public.'||tablename)) AS size
FROM pg_tables
WHERE tablename IN ('user_data', 'user_profiles')
  AND schemaname = 'public';

-- 4. ROW COUNTS
SELECT 
    '4. ROW COUNTS' as step,
    'user_data' as table_name,
    COUNT(*) as total_rows
FROM public.user_data
UNION ALL
SELECT 
    '4. ROW COUNTS' as step,
    'user_profiles' as table_name,
    COUNT(*) as total_rows
FROM public.user_profiles;

-- 5. RLS POLICIES
SELECT 
    '5. RLS POLICIES' as step,
    tablename,
    policyname,
    cmd as operation
FROM pg_policies
WHERE tablename IN ('user_data', 'user_profiles')
ORDER BY tablename, policyname;

-- DONE
SELECT '✅ DIAGNOSIS COMPLETE - Check results above!' as final_status;




