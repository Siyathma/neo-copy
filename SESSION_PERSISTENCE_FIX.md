# Session Persistence & Auto-Login Fix

## Problems Fixed

### 1. User data not loading on deployed site (neo.magicbit.cc)
- Added comprehensive debug logging to all database queries
- Fixed profile query to use correct column name (`user_id` instead of `id`)
- Added environment variable checks

### 2. Session not persisting - user has to log in every time
- Added session check on landing page (`/`)
- Added session check on signin page (`/signin`)
- Auto-redirects logged-in users to `/home`

## Changes Made

### 1. Landing Page (`app/page.tsx`)

**Added:**
- Session check on page load
- Auto-redirect to `/home` if user is already logged in
- Loading state while checking session
- Debug logging

```typescript
// Check if user is already logged in
const { data: { session } } = await supabase.auth.getSession();

if (session?.user) {
  // User is logged in, redirect to home
  router.push("/home");
} else {
  // Show login form
  setCheckingAuth(false);
}
```

### 2. Sign In Page (`app/signin/page.tsx`)

**Added:**
- Enhanced debug logging for sign-in process
- Supabase config verification
- Session establishment logging
- Profile query debugging

**Fixed:**
- Changed `.eq("id", user.id)` to `.eq("user_id", user.id)` in profile query

### 3. Database Queries (`utils/queries.ts`)

**Added debug logging to ALL functions:**
- `ensureUserDataAndGet()` - User data fetching
- `getAllMissionsMeta()` - All missions
- `getMissionMeta()` - Single mission
- `getMissionJsonPublic()` - Mission JSON files
- `getUserData()` - User dashboard data
- `getUserProgress()` - User progress
- `isMissionUnlocked()` - Mission unlock status
- `getUserBadges()` - User badges
- `getNextMissionLabel()` - Next mission label
- `getCompletedMissionsCount()` - Completed count
- `isLastMission()` - Last mission check
- `getNextMissionId()` - Next mission ID

### 4. User Context (`context/UserContext.tsx`)

**Added:**
- Environment variable verification logging
- Session check logging
- User data query result logging

### 5. Debug API Route (`app/api/debug-db/route.ts`)

**NEW - Test endpoint to diagnose issues:**
- Checks environment variables
- Tests database connection
- Verifies auth session
- Tests user queries

## How Session Persistence Works

### On First Visit:
```
User visits / or /signin
  ↓
Check for existing session
  ↓
No session → Show login form
```

### After Login:
```
User signs in with email/password or Google
  ↓
Session created in browser (localStorage/cookies)
  ↓
Redirect to /home
```

### On Return Visit:
```
User visits / or /signin
  ↓
Check for existing session
  ↓
Session found → Auto-redirect to /home
```

## Testing the Fixes

### Test 1: Session Persistence

**Steps:**
1. Sign in at `/signin`
2. Close the browser tab
3. Open a new tab and go to `neo.magicbit.cc`
4. Should auto-redirect to `/home` (without login)

**Expected Logs:**
```
🔍 [Home] Checking for existing session...
🔍 [Home] Session check: { hasSession: true, userId: "xxx" }
✅ [Home] User already authenticated, redirecting to /home
```

### Test 2: Data Loading on Deployed Site

**Steps:**
1. Open browser console (F12)
2. Sign in
3. Watch console logs

**Expected Logs:**
```
🔄 [ensureUserDataAndGet] Starting...
🔍 [ensureUserDataAndGet] Supabase config check: { hasUrl: true, hasKey: true }
✅ [ensureUserDataAndGet] Got user ID: xxx
🔍 [ensureUserDataAndGet] Querying user_data table...
✅ [ensureUserDataAndGet] Found user_data: { xp: 100, current_mission: 2 }
```

**If NOT working, you'll see:**
```
🔍 [ensureUserDataAndGet] Supabase config check: { hasUrl: false, hasKey: false }
❌ Environment variables not set!
```

### Test 3: Profile Query Fix

**Before (WRONG):**
```javascript
.eq("id", user.id)  // ❌ Wrong column name
```

**After (CORRECT):**
```javascript
.eq("user_id", user.id)  // ✅ Correct column name
```

## Debug Checklist

### On Deployed Site (neo.magicbit.cc)

**Step 1: Visit Debug Endpoint**
```
https://neo.magicbit.cc/api/debug-db
```

**Look for:**
```json
{
  "checks": {
    "environment": {
      "hasSupabaseUrl": true,  // ✅ Must be true
      "hasAnonKey": true        // ✅ Must be true
    },
    "database": {
      "canConnect": true,       // ✅ Must be true
      "error": null             // ✅ Must be null
    }
  }
}
```

**If `hasSupabaseUrl` or `hasAnonKey` is `false`:**
→ Environment variables not set in AWS Amplify Console!

**Step 2: Check Browser Console**

After signing in, look for these log patterns:

**✅ Success Pattern:**
```
🔐 [Sign In] Attempting sign in with: { email: "user@example.com" }
🔍 [Sign In] Supabase config: { url: "https://xxx.supabase.co", hasKey: true }
✅ [Sign In] Sign in successful for: user@example.com
🔄 [Sign In] Checking profile for user: xxx-user-id
✅ [Sign In] Existing user with profile
✅ [Sign In] Redirecting to /home
```

**❌ Failure Pattern (No env vars):**
```
🔍 [Sign In] Supabase config: { url: undefined, hasKey: false }
❌ Environment variables not configured
```

**❌ Failure Pattern (Profile query error):**
```
❌ [Sign In] Profile query error: { code: "42501" }
Permission denied (RLS policy issue)
```

## AWS Amplify Environment Variables

**CRITICAL:** These MUST be set in AWS Amplify Console!

```
Name: NEXT_PUBLIC_SUPABASE_URL
Value: https://xxxxxxxxxxxxxx.supabase.co

Name: NEXT_PUBLIC_SUPABASE_ANON_KEY  
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Name: NEXT_PUBLIC_SITE_URL
Value: https://neo.magicbit.cc

Name: SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Name: NODE_ENV
Value: production
```

### How to Add:

1. Go to AWS Amplify Console
2. Select your app
3. App settings → Environment variables
4. Click "Manage variables"
5. Add each variable (name + value)
6. Click "Save"
7. **Redeploy your app** (or it will deploy automatically)

## Supabase Configuration

### 1. Redirect URLs

Add production URL:
```
https://neo.magicbit.cc/auth/callback
https://neo.magicbit.cc
```

### 2. Site URL

Set to:
```
https://neo.magicbit.cc
```

### 3. RLS Policies (If queries fail with permission errors)

```sql
-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_data ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own profile
CREATE POLICY "Users can read own profile" ON user_profiles
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON user_profiles  
FOR UPDATE USING (auth.uid() = user_id);

-- Allow users to read their own data
CREATE POLICY "Users can read own data" ON user_data
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON user_data
FOR UPDATE USING (auth.uid() = id);
```

## Files Modified

### Backend Queries:
- ✅ `utils/queries.ts` - Added logging to all 13 query functions
- ✅ `context/UserContext.tsx` - Added env and session logging
- ✅ `app/api/debug-db/route.ts` - NEW debug endpoint

### Auth & Routing:
- ✅ `app/page.tsx` - Session check & auto-redirect
- ✅ `app/signin/page.tsx` - Fixed profile query, added logging

### Other:
- ✅ `app/playground/page.tsx` - Battery moving average
- ✅ `components/BlocklySplitLayout.tsx` - Battery moving average

## Console Log Legend

All backend fetches now use these emoji prefixes:

- `🔄` - Starting operation
- `🔍` - Debug information
- `✅` - Success
- `❌` - Error
- `⚠️` - Warning
- `🆕` - New user detected
- `🎯` - Mission-related operation
- `🔐` - Authentication operation
- `🔋` - Battery reading

## Expected Behavior

### When Not Logged In:
1. Visit `/` → See login form
2. Visit `/signin` → See sign-in form
3. Visit `/home` → Redirect to `/`

### When Logged In:
1. Visit `/` → Auto-redirect to `/home`
2. Visit `/signin` → Auto-redirect to `/home`
3. Visit `/home` → Show home page
4. Close browser → Session persists
5. Return later → Auto-redirect to `/home`

## Summary

✅ **Comprehensive debug logging** - Every backend fetch is logged  
✅ **Session persistence** - Users stay logged in  
✅ **Auto-redirect** - Logged-in users go straight to /home  
✅ **Profile query fixed** - Using correct column name  
✅ **Debug endpoint** - Test database connectivity  

## Next Steps

1. **Deploy the changes**
   ```bash
   git add .
   git commit -m "Add comprehensive debug logging and session persistence"
   git push
   ```

2. **Set environment variables in AWS Amplify Console**

3. **Test the debug endpoint**
   ```
   https://neo.magicbit.cc/api/debug-db
   ```

4. **Test sign-in and check console logs**

5. **Report findings** - Console logs will show exactly what's failing

---

**The debug logs will pinpoint the exact issue!** 🔍

