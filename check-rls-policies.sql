-- ============================================
-- CHECK RLS POLICIES FOR PERFORMANCE ISSUES
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. List all RLS policies on user_data table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'user_data';

-- 2. List all RLS policies on user_profiles table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'user_profiles';

-- ============================================
-- RECOMMENDED RLS POLICIES (Simple & Fast)
-- ============================================

-- Drop existing policies if they're complex
-- (Comment out these if you want to keep your current policies)

-- For user_data table
DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;

-- For user_profiles table
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;

-- ============================================
-- CREATE SIMPLE, FAST RLS POLICIES
-- ============================================

-- user_data policies (using indexed column 'id')
CREATE POLICY "Users can view own data" ON public.user_data
    FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON public.user_data
    FOR UPDATE 
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own data" ON public.user_data
    FOR INSERT 
    WITH CHECK (auth.uid() = id);

-- user_profiles policies (using indexed column 'user_id')
CREATE POLICY "Users can view own profile" ON public.user_profiles
    FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.user_profiles
    FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

-- ============================================
-- ENABLE RLS (if not already enabled)
-- ============================================

ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- VERIFY POLICIES
-- ============================================

SELECT 
    tablename,
    policyname,
    cmd as operation,
    qual as using_expression
FROM pg_policies
WHERE tablename IN ('user_data', 'user_profiles')
ORDER BY tablename, policyname;

SELECT 'RLS policies optimized successfully!' as status;




