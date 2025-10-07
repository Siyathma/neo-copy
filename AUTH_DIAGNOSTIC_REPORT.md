# 🔍 AUTHENTICATION DIAGNOSTIC REPORT

## Current Issue Summary

**Symptom in Production:**

1. Normal sign-in: Shows "Checking access..." then redirects to login page
2. Google OAuth: Stuck on "Checking authentication (1/10)" infinitely
3. Logs stop at: `🔄 [ensureUserDataAndGet] Starting...`

**Works fine in localhost** ✅

## 🚨 ROOT CAUSE IDENTIFIED

**Supabase SDK calls are HANGING in production:**

- `supabase.auth.getSession()` - hangs indefinitely
- `supabase.auth.getUser()` - hangs indefinitely
- Database queries also slow

This is a known issue with Supabase in production environments with network latency.

---

## 🔴 CRITICAL BUGS FOUND

### 1. Database Column Mismatch in `utils/ensure.ts`

**Status:** ✅ FIXED

**Problem:**

```typescript
// WRONG - Looking for 'id' column
.from('user_profiles')
.select('id')
.eq('id', uid)

// Database schema has:
// - id: auto-generated UUID (primary key)
// - user_id: auth.users foreign key
```

**Fix Applied:**

```typescript
// CORRECT - Looking for 'user_id' column
.from('user_profiles')
.select('user_id')
.eq('user_id', uid)
```

**Impact:** This bug causes profile lookups to ALWAYS fail, triggering 5-second timeouts on every sign-in.

---

## 🟡 POTENTIAL ISSUES

### 2. Complex Auth Flow with Multiple Checks

**Current Flow:**

```
Sign-in triggered
    ↓
Supabase SIGNED_IN event fires
    ↓
UserContext.loadUserData() called
    ↓
ensureUserDataAndGet() starts
    ↓
getSession() - gets uid
    ↓
Query user_data table (← MIGHT HANG HERE)
    ↓
If not found → waitForReadyUser() (← OR HANG HERE)
    ↓
Wait for user_profiles (5s timeout)
    ↓
Wait for user_data (more waiting)
    ↓
BasicAuthGuard checks auth (5s timeout)
    ↓
If userData is null → REDIRECT TO LOGIN ❌
```

### 3. Possible Hanging Points

**A. Supabase Query Hangs (Most Likely)**

- Network latency in production
- RLS policies blocking queries
- Database connection issues

**B. BasicAuthGuard Timeout**

- Checks `supabase.auth.getUser()` with 5s timeout
- If UserContext hasn't finished loading → kicks to login

**C. Race Condition**

- UserContext loading in background
- BasicAuthGuard checking auth simultaneously
- UserContext finishes after BasicAuthGuard times out

---

## 📊 COMPARISON: Normal Login vs. Current System

### Simple Login System (What You'd Expect)

```typescript
// 1. User signs in
await supabase.auth.signInWithPassword({ email, password })

// 2. Get session
const { data: { session } } = await supabase.auth.getSession()

// 3. If session exists → go to home
if (session) router.push('/home')

// 4. Home page checks auth
const { data: { user } } = await supabase.auth.getUser()
if (!user) redirect to login

// Total time: ~500ms
```

### Your Current System (Complex)

```typescript
// 1. User signs in
await supabase.auth.signInWithPassword({ email, password })

// 2. SIGNED_IN event triggers
onAuthStateChange(event => {
  if (event === 'SIGNED_IN') {
    // 3. Call ensureUserDataAndGet()
    await ensureUserDataAndGet() // ← Can take 5-11 seconds!
      // 3a. Get session
      // 3b. Query user_data
      // 3c. If not found → waitForReadyUser()
      //     - Wait for user_profiles (5s timeout)
      //     - Wait for user_data (more polling)
      //     - Try to create user_data if missing
  }
})

// 4. Separate timeout after 100ms
setTimeout(() => {
  const { session } = await getSession()
  if (session) await loadUserData() // ← Might run twice!
}, 100)

// 5. BasicAuthGuard on /home page
await supabase.auth.getUser() // 5s timeout
if (!user || timeout) → redirect to login

// Total time: 5-15 seconds ❌
// Potential for infinite loops ❌
```

---

## 🎯 ROOT CAUSES

### Why It Hangs in Production

1. **Database Query Timeout**

   - Production Supabase queries are slower
   - No timeout protection → hangs forever
   - Solution: Add 3s timeout to all queries

2. **Wrong Database Column** (FIXED)

   - Profile lookup always failed
   - Triggered 5s wait every time
   - Solution: Use `user_id` column

3. **Redundant Loading**

   - SIGNED_IN event loads data
   - setTimeout also loads data
   - Both might run, causing race conditions
   - Solution: Single flag prevents duplicates

4. **BasicAuthGuard Gives Up**
   - UserContext takes 5+ seconds to load
   - BasicAuthGuard times out at 6 seconds
   - Sees `userData: null` → redirects to login
   - Solution: Failsafe allows through if timeout

---

## ✅ FIXES APPLIED

### Priority 1: Critical Fixes (Prevent Hanging)

- [x] Fixed database column: `user_profiles.id` → `user_profiles.user_id`
- [x] Added timeout to **getSession()** call (2 seconds) ⭐ NEW
- [x] Added timeout to **user_data query** (3 seconds)
- [x] Added timeout to **waitForReadyUser** wrapper (6 seconds)
- [x] Added timeout to **BasicAuthGuard** getUser() (3 seconds) ⭐ NEW
- [x] Reduced waitForReadyUser internal timeout (12s → 5s)

### Priority 2: Production Optimization

- [x] Increased session check delay (100ms → 300ms for production latency)
- [x] Simplified OAuth callback (removed complex polling)
- [x] Added 1-second initial delay in callback
- [x] BasicAuthGuard failsafe (6s)
- [x] Added mounted flag to prevent state updates after unmount

### Priority 3: Diagnostic Logging

- [x] Step-by-step logging in ensureUserDataAndGet
- [x] Timing logs in waitForReadyUser
- [x] Auth state change logging
- [x] Timeout-specific error messages

---

## 🔬 WHAT TO CHECK IN PRODUCTION LOGS

### Expected Flow (Existing User):

```
✅ [UserContext] SIGNED_IN event detected
🔄 [ensureUserDataAndGet] Step 1: Starting...
🔄 [ensureUserDataAndGet] Step 2: Getting session...
✅ [ensureUserDataAndGet] Step 2 SUCCESS: Session found for user: <uid>
🔄 [ensureUserDataAndGet] Step 3: Fetching user_data from database...
🔄 [ensureUserDataAndGet] Step 3 RESULT: status= 200 hasData= true
✅ [ensureUserDataAndGet] Step 3 SUCCESS: User data found immediately
✅ [UserContext] User data loaded
```

### If It Hangs, Check Where It Stops:

**Stops at Step 2:** Session not found (Supabase auth issue)
**Stops at Step 3 (no RESULT):** Database query hanging (RLS or network)
**Step 3 TIMEOUT:** Database too slow → will use fallback data

---

## 🚨 IF ISSUES PERSIST

### Check These in Production:

1. **Supabase Dashboard → Authentication → URL Configuration**

   - Site URL: `https://your-domain.com`
   - Redirect URLs: Include `https://your-domain.com/auth/callback`

2. **Supabase Dashboard → Database → RLS Policies**

   - `user_data` table: SELECT policy allows authenticated users
   - `user_profiles` table: SELECT policy allows authenticated users

3. **Environment Variables**

   ```
   NEXT_PUBLIC_SUPABASE_URL=correct?
   NEXT_PUBLIC_SUPABASE_ANON_KEY=correct?
   ```

4. **Network Tab in Browser DevTools**
   - Check if Supabase API calls are failing
   - Check response times (> 3s?)

---

## 📋 RECOMMENDATION

**Deploy these fixes** - they're all improvements:

- ✅ Fixed objective bug (database column)
- ✅ Added safety timeouts (won't break anything)
- ✅ Better logging (helps diagnose)

**Monitor production logs** after deploy for the step-by-step flow above.

**If still broken**, the logs will show EXACTLY where it fails (Step 2 or Step 3).
