# Page Reload Data Loss Fix

## Problem
When reloading the page on neo.magicbit.cc:
- User data is lost
- Mission data is lost  
- Page keeps showing "Loading profile..."
- Works fine on localhost

## Why This Happens

### On Localhost:
- Session stored in browser
- UserContext loads data on mount
- Completes quickly ✅

### On neo.magicbit.cc (AWS Amplify):
- Session might not persist correctly
- UserContext times out loading data
- Stays in loading state forever ❌

## Fixes Applied

### 1. Faster Session Recovery
```typescript
// On page reload, check for session with 5s timeout
const sessionPromise = supabase.auth.getSession();
const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error('timeout')), 5000)
);

const result = await Promise.race([sessionPromise, timeoutPromise]);
```

### 2. Fallback Data on Load Error
```typescript
// If loading fails, create fallback from session metadata
const fallbackData = {
  _id: session.user.id,
  email: session.user.email,
  name: session.user.user_metadata?.full_name || "User",
  missionProgress: 0,
  xp: 0,
  // ... other defaults
};

setUserData(fallbackData);  // UI shows immediately
```

### 3. Reduced Timeouts
- User data load: 45s → **15 seconds**
- Session check: → **5 seconds**
- Max retries: 3 → **1**

### 4. Removed Auto-Login
- Pages no longer auto-redirect if logged in
- User must click sign-in button

## Root Cause Analysis

Based on the error logs:
```
🔍 Query result: {hasData: false, errorCode: 'PGRST116', errorDetails: '0 rows returned'}
🔄 Creating user_data...
❌ [UserContext] Max retries reached
```

**The issue:**
1. User signs in successfully
2. `user_profiles` exists
3. But `user_data` row doesn't exist
4. System tries to create it but fails (RLS policy or permissions)
5. Keeps retrying and timing out

## The Real Fix: Database Setup

### Check 1: Verify Tables Exist

Run in Supabase SQL Editor:
```sql
-- Check if user_data table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'user_data'
);

-- Check structure
\d user_data;
```

### Check 2: Create Missing user_data Rows

```sql
-- Find users without user_data
SELECT up.user_id, up.email, up.full_name
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL;

-- Create user_data for all existing profiles
INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level)
SELECT user_id, 0, 0, 0, 0
FROM user_profiles
WHERE user_id NOT IN (SELECT id FROM user_data)
ON CONFLICT (id) DO NOTHING;
```

### Check 3: Add RLS Policies

```sql
-- Check existing policies
SELECT * FROM pg_policies WHERE tablename = 'user_data';

-- Add INSERT policy (if missing)
CREATE POLICY "Users can insert own data" ON user_data
FOR INSERT WITH CHECK (auth.uid() = id);

-- Add SELECT policy (if missing)
CREATE POLICY "Users can view own data" ON user_data
FOR SELECT USING (auth.uid() = id);

-- Add UPDATE policy (if missing)
CREATE POLICY "Users can update own data" ON user_data
FOR UPDATE USING (auth.uid() = id);
```

### Check 4: Create Automatic Trigger

```sql
-- Auto-create user_data when user_profile is created
CREATE OR REPLACE FUNCTION auto_create_user_data()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level)
  VALUES (NEW.user_id, 0, 0, 0, 0)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER create_user_data_on_profile_insert
AFTER INSERT ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION auto_create_user_data();
```

## Temporary Workaround (Already Implemented)

The code now creates fallback data if database queries fail:
```typescript
// Fallback data from auth metadata
userData = {
  _id: user.id,
  email: user.email,
  name: user.user_metadata?.full_name || "User",
  missionProgress: 0,
  xp: 0,
  // ... defaults
}
```

**UI will show** even if database is missing rows!

## Testing After Deploy

### Test 1: Reload Page
1. Sign in
2. Navigate to /home or /profile
3. Press F5 (reload)
4. Should load within 15 seconds max
5. Check console for errors

### Test 2: Check Console Logs

**Success (data loads):**
```
🔄 [UserContext] Checking for existing session on mount (page reload)...
✅ [UserContext] Existing session found on mount
🔄 [ensureUserDataAndGet] Starting...
✅ [ensureUserDataAndGet] Found user_data
✅ [UserContext] User data loaded
```

**Fallback (database issue):**
```
🔄 [ensureUserDataAndGet] No user_data row found, creating...
❌ [ensureUserDataAndGet] Create error: permission denied
⚠️ [ensureUserDataAndGet] Returning fallback data
✅ [UserContext] Fallback user data set
```

### Test 3: Check Debug Endpoint

Visit: `https://neo.magicbit.cc/api/debug-db`

Look for:
```json
{
  "userData": {
    "hasProfile": true,     // ✅ Should be true
    "profileError": null    // ✅ Should be null
  }
}
```

## Files Modified

- ✅ `context/UserContext.tsx` - Better reload handling, fallback data
- ✅ `utils/queries.ts` - Better error handling, faster timeouts
- ✅ `app/page.tsx` - Removed auto-redirect, 3s timeout
- ✅ `app/signin/page.tsx` - Removed auto-redirect, 3s timeout

## Summary

✅ **Auto-login removed** - User must sign in each time  
✅ **Timeouts reduced** - 15s max instead of 45s  
✅ **Fallback data** - UI shows even if DB fails  
✅ **Better error handling** - No more infinite loading  

**Deploy these changes, then run the SQL commands above to fix the database!**

---

**Next Steps:**
1. Deploy code changes
2. Run SQL to create missing `user_data` rows
3. Test page reload
4. Should work properly now!

