# 🔧 Google OAuth AWS Login Issue - Complete Fix

## Problem
Google OAuth users can log in successfully but get stuck on an infinite loading screen on AWS deployment. The logs show:

```
✅ SIGNED_IN event detected
🚀 loadUserData function called with existingUid: d783f719-...
🔄 Starting user data load...
[HANGS HERE - never completes]
```

## Root Cause

The issue is **NOT missing environment variables** (you confirmed those are correct). The problem is:

1. **Missing `user_data` row**: When users sign in with Google OAuth, Supabase creates a `user_profiles` entry but the `user_data` row may not be created automatically
2. **RLS Policy blocks query**: The query to `user_data` table gets blocked by RLS policies and hangs instead of returning an error
3. **No timeout handling**: The query hangs indefinitely without completing

## Solution

### Step 1: Fix Database (CRITICAL - Do This First!)

Run this SQL script in your **Supabase SQL Editor**:

```sql
-- Check for users with missing user_data
SELECT 
    up.user_id,
    up.email,
    up.full_name,
    'MISSING user_data row' as issue
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL;

-- Create missing user_data rows
INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level, created_at)
SELECT 
    up.user_id, 0, 0, 0, 0, NOW()
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Create trigger to auto-create user_data for future users
CREATE OR REPLACE FUNCTION auto_create_user_data()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level, created_at)
  VALUES (NEW.user_id, 0, 0, 0, 0, NOW())
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS auto_create_user_data_on_profile ON user_profiles;
CREATE TRIGGER auto_create_user_data_on_profile
AFTER INSERT ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION auto_create_user_data();

-- Verify RLS policies
DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
CREATE POLICY "Users can view own data" ON public.user_data
    FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
CREATE POLICY "Users can update own data" ON public.user_data
    FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;
CREATE POLICY "Users can insert own data" ON public.user_data
    FOR INSERT WITH CHECK (auth.uid() = id);

ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;
```

**Or use the ready-made script:**
```bash
# File: fix-google-oauth-user-data.sql (already created in your repo)
```

### Step 2: Deploy Code Changes

The code has been updated with:
1. ✅ Immediate environment variable checks
2. ✅ Better logging to identify where it hangs
3. ✅ Emergency fallback to prevent infinite loading
4. ✅ Detailed timeout handling

**Deploy these changes:**

```bash
git add .
git commit -m "Fix: Add better logging and error handling for Google OAuth login"
git push
```

AWS Amplify will automatically deploy the changes.

### Step 3: Test the Fix

1. **Wait for deployment to complete** (~5-10 minutes)
2. **Open browser console** (F12 → Console tab)
3. **Sign in with Google OAuth**
4. **Check the logs** - you should now see:

```
🔍 [UserContext] IMMEDIATE Environment check: { hasSupabaseUrl: true, hasAnonKey: true }
✅ [UserContext] Environment variables confirmed - proceeding with data load
🔍 [UserContext] Getting session with timeout...
⏱️ [UserContext] Starting Promise.race for session check...
✅ [UserContext] Promise.race completed for session check
🔍 [UserContext] User ID from session: d783f719-...
🔍 [UserContext] Attempting direct query with 15000ms timeout...
⏱️ [UserContext] Starting Promise.race for user_data query...
✅ [UserContext] Promise.race completed for user_data query
✅ [UserContext] Direct query successful, using this data
```

### Step 4: Verify in Supabase Dashboard

Go to Supabase → Table Editor → `user_data`:

1. Find the user with ID `d783f719-7d05-469c-8825-409f5df38ff1`
2. Verify the row exists with values:
   - `id`: d783f719-7d05-469c-8825-409f5df38ff1
   - `current_mission`: 0
   - `xp`: 0
   - `k_level`: 0

## Debug Endpoints

Use these to diagnose issues:

1. **Check Environment Variables:**
   ```
   https://neo.magicbit.cc/api/check-env
   ```

2. **Check Database Connection:**
   ```
   https://neo.magicbit.cc/api/debug-db
   ```

3. **Check AWS Status:**
   ```
   https://neo.magicbit.cc/api/debug-aws
   ```

## What Changed in the Code

### 1. UserContext.tsx
- ✅ Immediate env var check at the start of `loadUserData()`
- ✅ Emergency fallback data if env vars are missing
- ✅ Better logging at each step to identify where it hangs
- ✅ Explicit logging for Promise.race operations

### 2. New Files Created
- ✅ `app/api/check-env/route.ts` - Debug endpoint for env vars
- ✅ `fix-google-oauth-user-data.sql` - SQL script to fix database
- ✅ `GOOGLE_OAUTH_AWS_FIX.md` - This documentation

## Expected Behavior After Fix

### Before (Broken):
1. User signs in with Google OAuth ✅
2. `SIGNED_IN` event fires ✅
3. `loadUserData()` called ✅
4. Query to `user_data` hangs ❌
5. Infinite loading ❌

### After (Fixed):
1. User signs in with Google OAuth ✅
2. `SIGNED_IN` event fires ✅
3. `loadUserData()` called ✅
4. Env vars check passes ✅
5. Session retrieved ✅
6. `user_data` query succeeds (row exists now) ✅
7. User data loaded ✅
8. Home page displays ✅

## Quick Summary

**The fix is in 2 parts:**

1. **Database Fix** (Supabase SQL Editor):
   ```sql
   -- Run: fix-google-oauth-user-data.sql
   ```

2. **Code Deployment** (GitHub → AWS Amplify):
   ```bash
   git push
   ```

**That's it!** After both parts are done, Google OAuth login should work perfectly on AWS.

## Still Having Issues?

If the issue persists after running the SQL script and deploying:

1. Check browser console for new error messages
2. Visit `/api/check-env` to verify env vars
3. Check Supabase logs: Dashboard → Logs → Postgres Logs
4. Look for RLS policy errors or timeout messages

## Prevention for Future

The trigger created in Step 1 will automatically create `user_data` rows for all new users, so this issue won't happen again.

