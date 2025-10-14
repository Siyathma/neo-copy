# Google OAuth Timeout Fix

## Problem Summary

Google OAuth users were experiencing infinite loading and being redirected to the login page because:

1. **Missing `user_data` rows**: When users sign in via Google OAuth, the `user_data` table row was not being created
2. **60-second timeout**: The app was waiting 60 seconds for a query that would never return data
3. **No auto-creation logic**: The code didn't attempt to create the missing row when it wasn't found

### Error Symptoms

```
[ensureUserDataAndGet] Query timeout after 60000ms
[UserContext] Overall timeout - loadUserData took too long
[SimpleAuthGuard] No user data found after timeout, redirecting to: /
```

## Solution Implemented

### 1. **Reduced Timeout** (10s instead of 60s)
Changed the query timeout from 60 seconds to 10 seconds in `utils/queries.ts`:
- If a query takes >10s, the row probably doesn't exist
- Faster failure = faster recovery

### 2. **Auto-Create Missing Rows** 
Updated `ensureUserDataAndGet()` in `utils/queries.ts` to:
- Detect when `user_data` row is missing (PGRST116 error or timeout)
- Automatically create the row with default values:
  ```javascript
  {
    id: userId,
    current_mission: 0,
    xp: 0,
    total_time_spent: 0,
    k_level: 0
  }
  ```

### 3. **OAuth Callback Enhancement**
Updated `app/auth/callback/page.tsx` to:
- Check if `user_data` exists immediately after Google OAuth login
- Create it if missing **before** redirecting to `/home`
- Prevents the issue from occurring in the first place

### 4. **UserContext Improvements**
Updated `context/UserContext.tsx` to:
- Use shorter 10s timeout for direct queries
- Fall back to `ensureUserDataAndGet` if query times out
- Handle PGRST116 errors by auto-creating rows
- Better error handling throughout

## Files Modified

1. ✅ `utils/queries.ts` - Auto-create logic + reduced timeout
2. ✅ `context/UserContext.tsx` - Better timeout handling + fallback logic  
3. ✅ `app/auth/callback/page.tsx` - Proactive user_data creation

## Deployment Steps

### Option 1: Quick Deploy (Recommended)
```bash
# Build the project
npm run build

# Deploy to AWS Amplify (automatic via git push)
git add .
git commit -m "Fix: Google OAuth timeout and auto-create user_data"
git push origin main
```

### Option 2: Database-Only Fix (Temporary)
Run this SQL in Supabase SQL Editor to fix existing users:

```sql
-- Create missing user_data for Google OAuth users
INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level)
SELECT 
    up.user_id,
    0, 0, 0, 0
FROM user_profiles up
LEFT JOIN user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Create trigger for future users
CREATE OR REPLACE FUNCTION auto_create_user_data()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_data (id, current_mission, xp, total_time_spent, k_level)
  VALUES (NEW.user_id, 0, 0, 0, 0)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER auto_create_user_data_on_profile
AFTER INSERT ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION auto_create_user_data();
```

## Testing After Deployment

1. **Sign out** completely
2. **Clear browser cache** (Ctrl+Shift+Delete)
3. **Sign in with Google** 
4. Should see:
   ```
   ✅ [OAuth Callback] user_data created successfully
   ✅ [UserContext] Got user_data, using this data
   ```
5. User should **land on /home** without redirect to `/`

## Expected Behavior After Fix

### New Google OAuth Users
1. User clicks "Sign in with Google"
2. Google authentication completes
3. OAuth callback **creates** `user_data` row
4. User redirects to `/home` successfully

### Existing Google OAuth Users (Missing Data)
1. User tries to load `/home`
2. Query for `user_data` times out after 10s (row doesn't exist)
3. `ensureUserDataAndGet` **auto-creates** the row
4. User data loads successfully
5. User stays on `/home`

### Performance Improvements
- **Before**: 60-90 second timeout → redirect to `/`
- **After**: 10 second detection → auto-create → success in <15 seconds

## Monitoring

Watch for these console logs to confirm the fix is working:

✅ **Success indicators:**
```
[ensureUserDataAndGet] Created user_data for OAuth user
[OAuth Callback] user_data created successfully
[UserContext] Got user_data, using this data
```

❌ **Failure indicators (should not appear):**
```
[ensureUserDataAndGet] Query timeout after 60000ms
[UserContext] Overall timeout - loadUserData took too long
[SimpleAuthGuard] No user data found after timeout, redirecting to: /
```

## Root Cause Analysis

The issue occurred because:

1. **Database triggers weren't working** - The `auto_create_user_data` trigger on `user_profiles` was either missing or not executing for OAuth users
2. **No fallback logic** - The code assumed `user_data` always exists and didn't handle the missing row case
3. **Long timeouts masked the issue** - 60-second timeouts made debugging difficult

## Prevention for Future

1. ✅ Code-level auto-creation (implemented)
2. ✅ OAuth callback validation (implemented)
3. 🔄 Database trigger (recommended to add)
4. 🔄 Monitoring/alerts for missing `user_data` rows

---

**Status**: ✅ Code changes complete, ready for deployment
**Next Step**: Build and deploy to AWS Amplify

