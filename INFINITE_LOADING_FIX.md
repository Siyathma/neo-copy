# Infinite Loading Fix

## Problem
The app gets stuck on "Checking session..." screen and never loads.

## Root Cause
The `supabase.auth.getSession()` call is hanging indefinitely because:
1. Environment variables are not set (Supabase URL/key missing)
2. Network timeout issues
3. CORS issues blocking requests

## Solution Applied

### 1. Added Timeout to Session Checks

**Files Modified:**
- `app/page.tsx`
- `app/signin/page.tsx`

**Changes:**
```typescript
// Add 5-second timeout to session check
const timeoutPromise = new Promise((_, reject) => 
  setTimeout(() => reject(new Error('Session check timeout')), 5000)
);

const sessionPromise = supabase.auth.getSession();

// Race between session check and timeout
const result = await Promise.race([sessionPromise, timeoutPromise]);
```

**Result:**
- If session check takes > 5 seconds → Shows login page
- Prevents infinite loading
- User can still try to log in

### 2. Added Failsafe Timeout

**In `app/page.tsx`:**
```typescript
// If still checking after 10 seconds, force show login page
setTimeout(() => {
  if (checkingAuth) {
    console.error("Failsafe triggered after 10s");
    setCheckingAuth(false);
  }
}, 10000);
```

### 3. Direct Redirects

**Changed from:**
```typescript
router.push("/home");  // Sometimes unreliable
```

**To:**
```typescript
window.location.href = "/home";  // More reliable, full page reload
```

### 4. Comprehensive Error Handling

**In `context/UserContext.tsx`:**
- Always creates fallback user data on error
- Always sets `loading = false` and `checkingAuth = false`
- Never leaves app in infinite loading state

## Testing

### Test on Deployed Site (neo.magicbit.cc)

**Scenario 1: No Environment Variables**

**What happens:**
```
1. Page loads, shows "Checking session..."
2. After 5 seconds: Session check times out
3. After 10 seconds (failsafe): Shows login page
4. User can try to sign in
5. Sign in will fail (no Supabase connection)
6. Console shows: "hasUrl: false, hasKey: false"
```

**Expected logs:**
```
🔍 [Home] Checking for existing session...
❌ [Home] Session check timeout after 5 seconds
❌ [Home] Failsafe triggered: Session check took too long (10s)
⚠️ [Home] Showing login page
```

**Scenario 2: Environment Variables Set**

**What happens:**
```
1. Page loads, shows "Checking session..."
2. Session check completes in < 5 seconds
3. If logged in: Redirects to /home
4. If not logged in: Shows login page
```

**Expected logs:**
```
🔍 [Home] Checking for existing session...
🔍 [Home] Session check: { hasSession: true/false }
✅ [Home] Redirecting to /home (if logged in)
or
🔍 [Home] No active session, showing login page
```

## Console Debugging

### Check Environment Variables

Look for these logs on page load:
```javascript
🔍 [ensureUserDataAndGet] Supabase config check: {
  hasUrl: false,  // ❌ If false, environment variables not set!
  hasKey: false   // ❌ If false, environment variables not set!
}
```

### Check Session Status

```javascript
🔍 [Home] Session check: {
  hasSession: false,  // No active session
  userId: null,
  error: null
}
```

### Check Timeouts

If you see these, Supabase is not responding:
```javascript
❌ [Home] Session check timeout after 5 seconds
❌ [Home] Failsafe triggered after 10 seconds
```

## Quick Fixes

### Fix 1: Add Environment Variables

**AWS Amplify Console:**
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
NEXT_PUBLIC_SITE_URL=https://neo.magicbit.cc
```

### Fix 2: Verify Supabase URL in Code

Add this temporarily to your page:
```typescript
console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log('Has Key:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
```

### Fix 3: Check Network Tab

1. Open DevTools (F12)
2. Network tab
3. Try to sign in
4. Look for requests to Supabase
5. Check if they're failing (red) or blocked

### Fix 4: Test Debug Endpoint

Visit:
```
https://neo.magicbit.cc/api/debug-db
```

Should show environment status immediately.

## Timeout Configuration

### Current Timeouts:

- **Session check**: 5 seconds
- **Failsafe**: 10 seconds
- **User data query**: 30 seconds
- **Total user data load**: 45 seconds

### Adjust if Needed:

Change timeout values in:
- `app/page.tsx` line 37: Session timeout
- `app/page.tsx` line 133: Failsafe timeout
- `app/signin/page.tsx` line 45: Session timeout
- `utils/queries.ts` line 47: Query timeout
- `context/UserContext.tsx` line 76: Load timeout

## Files Modified

- ✅ `app/page.tsx` - 5s session timeout + 10s failsafe
- ✅ `app/signin/page.tsx` - 5s session timeout + direct redirect
- ✅ `context/UserContext.tsx` - Always creates fallback data
- ✅ `app/home/page.tsx` - Mission data fetch logging

## Summary

✅ **Timeouts added** - No more infinite loading  
✅ **Failsafe implemented** - Shows page after 10s max  
✅ **Direct redirects** - More reliable navigation  
✅ **Fallback data** - Always sets user data even on error  
✅ **Debug logging** - Shows exactly what's timing out  

**The app will now show the login page within 10 seconds maximum, even if Supabase is not responding!**

---

**Most Likely Issue:** Environment variables not set in AWS Amplify Console

**Next Step:** 
1. Deploy these changes
2. Check console logs
3. Add environment variables based on what logs show

