# ⚠️ CRITICAL: Environment Variables Required

## Your Issue: Query Timeout on neo.magicbit.cc

You're seeing:
```
❌ [ensureUserDataAndGet] Query timeout after 30s: Error: Query timeout
```

## Why This Happens

### On Localhost (Works):
- Environment variables in `.env.local` file
- Supabase client connects successfully
- Queries complete in < 1 second ✅

### On neo.magicbit.cc (Doesn't Work):
- **Environment variables NOT SET in AWS Amplify**
- Supabase client can't connect
- Queries timeout after 30 seconds ❌

## THE FIX

### Step 1: Go to AWS Amplify Console

1. Open https://console.aws.amazon.com/amplify/
2. Select your app
3. Click on "App settings" → "Environment variables"

### Step 2: Add These EXACT Variables

**CRITICAL: Variable names must be EXACT (including NEXT_PUBLIC_ prefix)**

```
Name: NEXT_PUBLIC_SUPABASE_URL
Value: https://xxxxxxxxxxxxxxxxx.supabase.co

Name: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpqeWF4d3NscWJ5anNodHlldnl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzM3MzQxNTMsImV4cCI6MjA0OTMxMDE1M30.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

Name: NEXT_PUBLIC_SITE_URL
Value: https://neo.magicbit.cc

Name: SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpqeWF4d3NscWJ5anNodHlldnl5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczMzczNDE1MywiZXhwIjoyMDQ5MzEwMTUzfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

Name: NODE_ENV
Value: production
```

### Step 3: Get Your Supabase Values

1. Go to https://app.supabase.com
2. Select your project
3. Go to "Settings" → "API"
4. Copy these values:
   - **Project URL** → Use for `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → Use for `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → Use for `SUPABASE_SERVICE_ROLE_KEY`

### Step 4: Save and Redeploy

1. Click "Save" in AWS Amplify
2. This will trigger automatic redeployment
3. Wait for deployment to complete (~5-10 minutes)

### Step 5: Test

Visit: `https://neo.magicbit.cc/api/debug-db`

**Should show:**
```json
{
  "checks": {
    "environment": {
      "hasSupabaseUrl": true,   // ✅ Must be true!
      "hasAnonKey": true         // ✅ Must be true!
    },
    "database": {
      "canConnect": true,        // ✅ Should work now
      "error": null
    }
  }
}
```

## Why Environment Variables Are Required

### Client-Side Code (Browser)

Your React components run in the browser and need:
- `NEXT_PUBLIC_SUPABASE_URL` - Where to connect
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Authentication key

Without these, the browser can't connect to Supabase!

### Server-Side Code (API Routes)

Your API routes run on the server and need:
- `SUPABASE_SERVICE_ROLE_KEY` - For admin operations

## Common Mistakes

### ❌ Wrong Variable Names
```
SUPABASE_URL=...           # ❌ Missing NEXT_PUBLIC_ prefix
NEXT_PUBLIC_SUPABASE=...   # ❌ Missing _URL suffix
```

### ✅ Correct Variable Names
```
NEXT_PUBLIC_SUPABASE_URL=...      # ✅ Correct
NEXT_PUBLIC_SUPABASE_ANON_KEY=... # ✅ Correct
```

### ❌ Forgot to Redeploy
Adding environment variables requires redeployment!

### ❌ Extra Spaces in Values
```
NEXT_PUBLIC_SUPABASE_URL= https://xxx.supabase.co   # ❌ Space before URL
```

## How to Verify They're Set

### Method 1: Debug Endpoint
```
https://neo.magicbit.cc/api/debug-db
```

### Method 2: Browser Console
After sign-in attempt, look for:
```javascript
🔍 [ensureUserDataAndGet] Supabase config check: {
  hasUrl: true,   // ✅ Should be true
  hasKey: true    // ✅ Should be true
}
```

**If false:**
```javascript
❌ [ensureUserDataAndGet] CRITICAL: Supabase environment variables not configured!
❌ Missing: { url: 'NEXT_PUBLIC_SUPABASE_URL', key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY' }
```

## Screenshot Guide

### AWS Amplify - Environment Variables Page

Should look like:
```
Environment variables

NEXT_PUBLIC_SUPABASE_URL        https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY   eyJhbGc... (long string)
NEXT_PUBLIC_SITE_URL            https://neo.magicbit.cc
SUPABASE_SERVICE_ROLE_KEY       eyJhbGc... (long string)
NODE_ENV                        production

[Add variable] [Save]
```

## After Adding Variables

### Deployment:
- Automatically triggers when you click "Save"
- Or manually click "Redeploy this version"
- Takes ~5-10 minutes

### Testing:
1. Wait for deployment to complete (green checkmark)
2. Visit `https://neo.magicbit.cc`
3. Should load within 5 seconds now
4. Sign in should work
5. Data should load

### Console Output (Success):
```
🔍 [Home] Checking for existing session...
✅ [Home] Session check completed in < 1 second
🔍 [ensureUserDataAndGet] Supabase config check: { hasUrl: true, hasKey: true }
✅ [ensureUserDataAndGet] Query completed in < 1 second
✅ [UserContext] User data loaded
```

## Summary

**Problem:** Query timeout on neo.magicbit.cc  
**Cause:** Environment variables not set in AWS Amplify  
**Fix:** Add environment variables in AWS Amplify Console  
**Test:** Visit `/api/debug-db` to verify  

**Without environment variables, Supabase client has nowhere to connect, so all queries timeout!**

---

## Quick Action Steps:

1. ✅ Go to AWS Amplify Console
2. ✅ Add the 5 environment variables listed above
3. ✅ Click "Save" (triggers redeploy)
4. ✅ Wait for deployment to complete
5. ✅ Test at `https://neo.magicbit.cc/api/debug-db`
6. ✅ Sign in and verify data loads

**This is the #1 issue!** Once environment variables are set, everything will work. 🎯

