-- ============================================
-- DATABASE DIAGNOSTIC QUERIES
-- Run these to check for remaining issues
-- ============================================

-- 1. Check if triggers exist and are working
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
  AND trigger_name IN ('on_auth_user_created', 'on_user_profile_created');

-- 2. Check for orphaned user_profiles (no corresponding user_data)
SELECT 
  up.user_id,
  up.email,
  up.full_name,
  'Missing user_data' as issue
FROM public.user_profiles up
LEFT JOIN public.user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL;

-- 3. Check for orphaned user_data (no corresponding user_profiles)
SELECT 
  ud.id,
  'Missing user_profiles' as issue
FROM public.user_data ud
LEFT JOIN public.user_profiles up ON ud.id = up.user_id
WHERE up.user_id IS NULL;

-- 4. Check RLS policies on user_profiles
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'user_profiles';

-- 5. Check RLS policies on user_data
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'user_data';

-- 6. Check table sizes and performance
SELECT 
  schemaname,
  tablename,
  n_tup_ins as inserts,
  n_tup_upd as updates,
  n_tup_del as deletes,
  n_live_tup as live_tuples,
  n_dead_tup as dead_tuples
FROM pg_stat_user_tables 
WHERE tablename IN ('user_profiles', 'user_data', 'user_badges', 'badges');

-- 7. Check for any blocking queries
SELECT 
  pid,
  state,
  query_start,
  query,
  wait_event_type,
  wait_event
FROM pg_stat_activity 
WHERE state = 'active' 
  AND query NOT LIKE '%pg_stat_activity%';

-- 8. Check connection count
SELECT 
  count(*) as total_connections,
  count(*) FILTER (WHERE state = 'active') as active_connections,
  count(*) FILTER (WHERE state = 'idle') as idle_connections
FROM pg_stat_activity;
