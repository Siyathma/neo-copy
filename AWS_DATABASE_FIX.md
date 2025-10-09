# AWS Amplify Database Queries Not Working

## Problem
Database queries (profile data, mission data) work on localhost but fail on AWS Amplify deployment.

## Debugging Added

### 1. Debug API Route Created
**File:** `app/api/debug-db/route.ts`

**Test it:**
Visit `https://yourdomain.amplifyapp.com/api/debug-db`

This will show:
- ✅ Environment variables status
- ✅ Database connection status
- ✅ Auth session status
- ✅ User profile query status
- ✅ Table existence check

### 2. Enhanced Logging

**Files Updated:**
- `context/UserContext.tsx` - Added environment and query debugging
- `utils/queries.ts` - Added detailed query result logging

**Console Output:**
You'll now see detailed logs showing exactly where the failure occurs.

## Most Common Issues & Fixes

### Issue 1: Missing Environment Variables ⭐ (Most Common)

**Symptom:**
```
hasSupabaseUrl: false
```

**Fix:**
1. Go to AWS Amplify Console
2. App Settings → Environment variables
3. Add these variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...your-key-here
NEXT_PUBLIC_SITE_URL=https://yourdomain.amplifyapp.com
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...service-key-here
NODE_ENV=production
```

4. **Redeploy** (or restart) your app

### Issue 2: Row Level Security (RLS) Policies ⭐ (Second Most Common)

**Symptom:**
```
Query result: { hasData: false, errorCode: 'PGRST116' }
or
Query result: { hasData: false, errorCode: '42501' }
```

**Fix:**

Go to Supabase Dashboard → SQL Editor and run:

```sql
-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('user_profiles', 'user_data');

-- If RLS is enabled, add policies:

-- For user_profiles
CREATE POLICY "Users can view own profile" ON user_profiles
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON user_profiles
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON user_profiles
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- For user_data  
CREATE POLICY "Users can view own data" ON user_data
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON user_data
FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own data" ON user_data
FOR INSERT WITH CHECK (auth.uid() = id);
```

### Issue 3: CORS / Domain Not Allowed

**Symptom:**
Network requests fail with CORS errors in browser console.

**Fix:**
1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Add your Amplify domain to:
   - **Site URL**: `https://yourdomain.amplifyapp.com`
   - **Redirect URLs**: 
     ```
     https://yourdomain.amplifyapp.com/auth/callback
     https://yourdomain.amplifyapp.com
     ```

### Issue 4: Session Not Persisted

**Symptom:**
```
Session: { hasSession: false }
User keeps getting logged out
```

**Fix:**

Already configured correctly in `lib/supabaseClient.ts`:
```javascript
auth: {
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true,
  flowType: 'pkce'
}
```

But ensure cookies are allowed:
1. Check browser settings allow cookies for your domain
2. Supabase uses cookies for session persistence
3. Third-party cookies must be enabled

### Issue 5: Database Table Not Found

**Symptom:**
```
error: relation "public.user_data" does not exist
```

**Fix:**
1. Go to Supabase Dashboard → Table Editor
2. Verify tables exist:
   - `user_profiles`
   - `user_data`
3. If missing, create them (check your SQL migration files)

## Diagnostic Steps

### Step 1: Check Environment Variables

**AWS Amplify Console:**
```
1. Open your app
2. App Settings → Environment variables
3. Verify all NEXT_PUBLIC_ variables are set
4. Click "Save" if you made changes
5. Redeploy
```

### Step 2: Visit Debug Endpoint

After deployment:
```
https://yourdomain.amplifyapp.com/api/debug-db
```

**Look for:**
- ✅ All environment checks pass
- ✅ Session exists
- ✅ Database can connect
- ✅ User data can be queried

### Step 3: Check Browser Console

On your deployed site:
1. Open DevTools (F12)
2. Go to Console tab
3. Look for 🔍 debug logs
4. Find the error:
   - `No user found` → Auth issue
   - `Query timeout` → Database slow/unavailable
   - `errorCode: PGRST116` → Row doesn't exist
   - `errorCode: 42501` → Permission denied (RLS)

### Step 4: Check Supabase Logs

1. Go to Supabase Dashboard
2. Logs → API Logs
3. Filter by your user ID
4. Look for failed queries
5. Check error codes

## Quick Fix Commands

### Test Locally First:
```bash
# Set production env vars locally
export NEXT_PUBLIC_SUPABASE_URL="https://xxxxx.supabase.co"
export NEXT_PUBLIC_SUPABASE_ANON_KEY="your-key"
export NEXT_PUBLIC_SITE_URL="https://yourdomain.amplifyapp.com"

# Build and test
npm run build
npm start

# Visit http://localhost:3001
```

### Check Supabase RLS:
```sql
-- Run in Supabase SQL Editor

-- View all policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public';

-- Temporarily disable RLS for testing (DON'T DO IN PRODUCTION!)
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_data DISABLE ROW LEVEL SECURITY;

-- If queries work now, you know it's an RLS policy issue
-- Re-enable and configure proper policies:
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_data ENABLE ROW LEVEL SECURITY;
```

## Environment Variable Checklist

In AWS Amplify Console, verify these exact names:

```
✓ NEXT_PUBLIC_SUPABASE_URL
✓ NEXT_PUBLIC_SUPABASE_ANON_KEY  
✓ NEXT_PUBLIC_SITE_URL
✓ SUPABASE_SERVICE_ROLE_KEY (for API routes)
✓ NODE_ENV=production
```

**Common Mistakes:**
- ❌ `SUPABASE_URL` (missing NEXT_PUBLIC_ prefix)
- ❌ Extra spaces in variable values
- ❌ Wrong Supabase project URL
- ❌ Using service role key instead of anon key
- ❌ Forgot to redeploy after adding variables

## Expected Debug Output

### Successful Connection:
```javascript
{
  status: "success",
  checks: {
    environment: {
      hasSupabaseUrl: true,
      hasAnonKey: true,
      nodeEnv: "production"
    },
    session: {
      hasSession: true,
      userId: "uuid-here"
    },
    database: {
      canConnect: true,
      error: null
    },
    userData: {
      hasProfile: true,
      profileError: null
    }
  }
}
```

### Failed Connection (Missing Env Vars):
```javascript
{
  environment: {
    hasSupabaseUrl: false,  // ❌ Problem!
    hasAnonKey: false       // ❌ Problem!
  }
}
```

### Failed Query (RLS Issue):
```javascript
{
  userData: {
    hasProfile: false,
    profileErrorCode: "42501"  // ❌ Permission denied
  }
}
```

## Files Modified

- ✅ `app/api/debug-db/route.ts` - NEW - Debug endpoint
- ✅ `context/UserContext.tsx` - Added debug logging
- ✅ `utils/queries.ts` - Added query debugging
- ✅ `DATABASE_DEBUG_GUIDE.md` - Documentation
- ✅ `AWS_DATABASE_FIX.md` - This file

## Action Plan

### Immediate Actions:

1. **Set Environment Variables in AWS Amplify Console**
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
   NEXT_PUBLIC_SITE_URL=https://yourdomain.amplifyapp.com
   SUPABASE_SERVICE_ROLE_KEY=your_service_key
   ```

2. **Update Supabase Redirect URLs**
   - Add production domain to allowed URLs

3. **Check RLS Policies**
   - Run SQL queries above to verify policies exist
   - Add policies if missing

4. **Redeploy**
   ```bash
   git push  # Or trigger manual deployment
   ```

5. **Test Debug Endpoint**
   ```
   Visit: https://yourdomain.amplifyapp.com/api/debug-db
   ```

6. **Check Browser Console**
   - Look for 🔍 debug logs
   - Find the exact error

## Success Indicators

✅ `/api/debug-db` returns all green checks  
✅ Browser console shows user data loaded  
✅ Profile data displays correctly  
✅ Mission data loads  
✅ No 401/403 errors in Network tab

---

**Most Likely Issue:** Missing environment variables in AWS Amplify Console

**Fix:** Add environment variables and redeploy

**Test:** Visit `/api/debug-db` endpoint after deployment

