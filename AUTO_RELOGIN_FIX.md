# Auto Re-Login on Refresh Fix

## Problem
After refreshing the page, you get "Please sign-in to view missions" even though you were just logged in.

## Solution Implemented

### Session Refresh on Reload

**Added to `context/UserContext.tsx`:**

```typescript
// On page reload, check for session
const { data: { session } } = await supabase.auth.getSession();

// If no active session but we have a stored token
if (!session && storedToken) {
  console.log("🔄 Trying to refresh session...");
  
  // Attempt to refresh the session
  const { data: refreshData } = await supabase.auth.refreshSession();
  
  if (refreshData.session) {
    console.log("✅ Session refreshed successfully!");
    session = refreshData.session;  // Use refreshed session
  }
}

// Now proceed with session (either existing or refreshed)
if (session?.user) {
  loadUserData(session.user.id);  // Load data and show UI
}
```

### How It Works

**1. On First Login:**
```
User signs in
  ↓
Session created
  ↓
Stored in localStorage as 'supabase.auth.token'
  ↓
User ID cached
  ↓
User data loaded
  ↓
UI shows ✅
```

**2. On Page Reload:**
```
Page loads
  ↓
Check localStorage for 'supabase.auth.token'
  ↓
Token exists? 
  ↓ YES
Try getSession()
  ↓
No active session?
  ↓ YES
Try refreshSession() (using refresh_token from localStorage)
  ↓
Session refreshed!
  ↓
Load user data
  ↓
UI shows ✅
```

**3. If Refresh Fails:**
```
refreshSession() fails
  ↓
Session truly expired
  ↓
User sees "Please sign in"
  ↓
Must log in again
```

### Key Changes

**File:** `lib/supabaseClient.ts`
- Explicit localStorage storage
- Debug mode enabled
- Custom storage key

**File:** `context/UserContext.tsx`
- Checks for stored token
- Attempts session refresh if no active session
- Caches user ID and email
- Creates fallback data if load fails

### Console Logs

**Successful Refresh:**
```
🔄 [UserContext] Checking for existing session on mount (page reload)...
🔍 [UserContext] Stored session token: exists
🔍 [UserContext] Initial session check result: { hasSession: false }
🔄 [UserContext] No active session but token exists, trying to refresh...
✅ [UserContext] Session refreshed successfully!
✅ [UserContext] Session available on mount, loading user data
✅ [UserContext] User data loaded successfully on mount
```

**Failed Refresh (Need to Re-Login):**
```
🔄 [UserContext] Checking for existing session on mount (page reload)...
🔍 [UserContext] Stored session token: exists
❌ [UserContext] Session refresh failed: refresh token expired
❌ [UserContext] No session available on mount
⚠️ [UserContext] Session may have expired - user needs to re-login
```

**No Token (First Visit):**
```
🔄 [UserContext] Checking for existing session on mount (page reload)...
🔍 [UserContext] Stored session token: not found
❌ [UserContext] No session available on mount
```

## Testing After Deploy

### Test 1: Login and Reload
```
1. Go to neo.magicbit.cc/signin
2. Sign in
3. Wait for redirect to /home
4. Press F5 (reload)
5. Should NOT show "Please sign in"
6. Should load user data
```

### Test 2: Check localStorage
```
1. F12 → Application → Local Storage → neo.magicbit.cc
2. Look for 'supabase.auth.token'
3. Should contain access_token and refresh_token
4. If missing → Session not being stored (config issue)
```

### Test 3: Check Console
```
After reload, look for:
✅ Session refreshed successfully!
or
❌ Session refresh failed
```

### Test 4: Wait and Reload
```
1. Login
2. Wait 10 minutes
3. Reload page
4. Session should refresh automatically
5. If > 1 hour, refresh_token may expire → need to re-login
```

## Refresh Token Lifespan

Supabase tokens:
- **Access token**: Expires after 1 hour
- **Refresh token**: Expires after 7 days (default)

**What this means:**
- Reload within 1 hour → Session still active ✅
- Reload after 1 hour, within 7 days → Refresh token works ✅
- Reload after 7 days → Must re-login ✅

## If Still Not Working

### Debug Checklist:

**1. Check if token is being stored:**
```javascript
// In browser console
console.log(localStorage.getItem('supabase.auth.token'));
```

**If null/undefined:**
- localStorage not working
- Browser blocking storage
- Supabase config issue

**2. Check token structure:**
```javascript
JSON.parse(localStorage.getItem('supabase.auth.token'))
```

**Should have:**
```json
{
  "access_token": "eyJhbGc...",
  "refresh_token": "...",
  "expires_at": 1234567890,
  "expires_in": 3600,
  "token_type": "bearer"
}
```

**3. Manually test refresh:**
```javascript
// In console
const { data, error } = await supabase.auth.refreshSession();
console.log('Refresh result:', data, error);
```

**4. Check Supabase settings:**
- Go to Supabase Dashboard
- Authentication → Settings
- Check "Refresh Token Rotation" is enabled
- Check token expiry times

## Alternative: Longer Session

If you want sessions to last longer:

**Supabase Dashboard:**
```
Authentication → Settings
JWT Expiry Limit: 3600 (default 1 hour)
Change to: 86400 (24 hours)
```

**Refresh Token Expiry:**
```
Refresh Token Expiry: 604800 (7 days)
Change to: 2592000 (30 days)
```

## Summary

✅ **Session refresh on reload** - Automatically refreshes expired access tokens  
✅ **localStorage caching** - Stores user ID for recovery  
✅ **Fallback data** - Shows UI even if data load fails  
✅ **Debug logging** - See exactly what's happening  

**The app will now attempt to restore your session on page reload using the refresh token!**

---

**Deploy and test:**
1. Sign in
2. Reload page
3. Check console for "✅ Session refreshed successfully!"
4. Should stay logged in

If it still says "Please sign in", check console for error messages about why refresh failed.

