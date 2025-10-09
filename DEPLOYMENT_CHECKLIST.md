# AWS Amplify Deployment Checklist

## Before You Deploy

### 1. Code Changes ✅
- [x] Port changed to 3001
- [x] Tailwind CSS downgraded to v3
- [x] Sharp module removed
- [x] Webpack configured for images
- [x] Bluetooth device filter fixed
- [x] Google OAuth debugging added
- [x] Battery reading with moving average
- [x] Database query debugging added

### 2. Commit and Push
```bash
git add .
git commit -m "Production ready: all fixes applied"
git push
```

## AWS Amplify Configuration

### 1. Environment Variables ⭐ CRITICAL

**Go to:** AWS Amplify Console → Your App → App Settings → Environment variables

**Add these exactly:**

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_SITE_URL=https://yourdomain.amplifyapp.com
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NODE_ENV=production
```

**Where to find these values:**
- Supabase Dashboard → Settings → API
- Copy "Project URL" → Use for SUPABASE_URL
- Copy "anon public" key → Use for SUPABASE_ANON_KEY
- Copy "service_role" key → Use for SERVICE_ROLE_KEY
- SITE_URL is your Amplify domain

### 2. Build Settings

**File:** `amplify.yml` (already in your repo)

AWS Amplify will automatically use this file.

### 3. Redeploy

After adding environment variables:
- Click "Redeploy this version"
- Or push a new commit

## Supabase Configuration

### 1. Redirect URLs

**Go to:** Supabase Dashboard → Authentication → URL Configuration

**Add:**
```
https://yourdomain.amplifyapp.com/auth/callback
https://yourdomain.amplifyapp.com
```

### 2. Site URL

**Set:**
```
https://yourdomain.amplifyapp.com
```

### 3. Row Level Security (RLS) Policies

**Go to:** Supabase Dashboard → SQL Editor

**Run this SQL:**
```sql
-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_data ENABLE ROW LEVEL SECURITY;

-- Add policies for user_profiles
CREATE POLICY "Users can view own profile" ON user_profiles
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON user_profiles
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON user_profiles
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Add policies for user_data
CREATE POLICY "Users can view own data" ON user_data
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON user_data
FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own data" ON user_data
FOR INSERT WITH CHECK (auth.uid() = id);
```

### 4. Google OAuth Provider

**Go to:** Supabase Dashboard → Authentication → Providers → Google

**Verify:**
- ✓ Google is enabled
- ✓ Client ID is set
- ✓ Client Secret is set

## After Deployment

### 1. Test Debug Endpoint

Visit: `https://yourdomain.amplifyapp.com/api/debug-db`

**Check the JSON response:**
```json
{
  "checks": {
    "environment": {
      "hasSupabaseUrl": true,  // ✅ Should be true
      "hasAnonKey": true       // ✅ Should be true
    },
    "session": {
      "hasSession": true,      // ✅ After login
      "userId": "uuid"         // ✅ Your user ID
    },
    "database": {
      "canConnect": true,      // ✅ Should be true
      "error": null            // ✅ Should be null
    }
  }
}
```

**If any are false/have errors, that's your issue!**

### 2. Test Sign In

1. Go to `/signin`
2. Sign in with Google
3. Check browser console (F12)
4. Look for 🔍 debug logs
5. Verify profile data loads

### 3. Check Browser Console

**Good output:**
```
🔍 [UserContext] Environment check: { hasSupabaseUrl: true, hasAnonKey: true }
✅ [ensureUserDataAndGet] Got user ID: xxxxx
🔍 [ensureUserDataAndGet] Query result: { hasData: true, error: null }
✅ [UserContext] User data loaded
```

**Bad output (Missing env vars):**
```
🔍 [UserContext] Environment check: { hasSupabaseUrl: false, hasAnonKey: false }
❌ Supabase client not configured
```

**Bad output (RLS issue):**
```
🔍 [ensureUserDataAndGet] Query result: { hasData: false, errorCode: '42501' }
❌ Permission denied
```

### 4. Test Features

- [ ] Google OAuth sign-in works
- [ ] Profile data displays
- [ ] Mission data loads
- [ ] XP and progress shown
- [ ] Bluetooth connection works
- [ ] Battery percentage shows after connect
- [ ] Code upload works

## Common Errors and Fixes

### Error: "No user found"
**Cause:** Session not established  
**Fix:** Check OAuth redirect URLs in Supabase

### Error: "Query timeout"
**Cause:** Database unreachable or very slow  
**Fix:** Check Supabase project status, may need to upgrade plan

### Error: "errorCode: PGRST116"
**Cause:** Row doesn't exist in table  
**Fix:** User data row not created, check database triggers

### Error: "errorCode: 42501"
**Cause:** Permission denied (RLS)  
**Fix:** Add RLS policies (see above)

### Error: "hasSupabaseUrl: false"
**Cause:** Environment variables not set  
**Fix:** Add environment variables in AWS Amplify Console

## Environment Variables Template

Copy this, fill in your values, and add to AWS Amplify:

```
Name: NEXT_PUBLIC_SUPABASE_URL
Value: https://xxxxxxxxxxxxx.supabase.co

Name: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxxx...

Name: NEXT_PUBLIC_SITE_URL
Value: https://main.xxxxxxxxxxxxx.amplifyapp.com

Name: SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxxx...

Name: NODE_ENV
Value: production
```

## Verification Steps

### ✅ Deployment Successful
- Build completes without errors
- Green checkmark in AWS Amplify

### ✅ Environment Variables Set
- Visit `/api/debug-db`
- All environment checks pass

### ✅ Database Accessible
- Visit `/api/debug-db`
- Database connection check passes

### ✅ Auth Working
- Can sign in with Google
- Session persists
- User ID shown in console

### ✅ Queries Working
- Profile data displays
- Mission data loads
- No permission errors

### ✅ Features Working
- Bluetooth connects
- Battery reads from pin 34
- Code upload works
- All pages load

## If Still Not Working

### 1. Check AWS Amplify Build Logs
- Look for environment variable warnings
- Check if build succeeded
- Verify all dependencies installed

### 2. Check Supabase Dashboard Logs
- Go to Logs → API Logs
- Filter by timestamp
- Look for 401/403 errors

### 3. Use Debug Tools
- `/api/debug-db` endpoint
- Browser console logs
- Network tab in DevTools

### 4. Compare Local vs Production
```javascript
// Add this to your page
console.log('Environment:', process.env.NODE_ENV);
console.log('URL:', window.location.href);
console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
```

Run on localhost, note the output.  
Run on production, compare the output.

## Summary

**Most Common Issue:** Missing environment variables in AWS Amplify Console

**Quick Fix:**
1. Add environment variables in AWS Amplify
2. Redeploy
3. Test `/api/debug-db` endpoint
4. Check browser console

**Second Most Common:** RLS policies not configured

**Quick Fix:**
1. Run SQL to add RLS policies
2. Test queries
3. Verify users can read own data

---

**Files Created:**
- ✅ `app/api/debug-db/route.ts` - Debug endpoint
- ✅ `DATABASE_DEBUG_GUIDE.md` - Detailed guide
- ✅ `AWS_DATABASE_FIX.md` - Solutions guide
- ✅ `DEPLOYMENT_CHECKLIST.md` - This checklist

**Next Action:** Add environment variables in AWS Amplify Console and redeploy!

