# AWS Amplify "Checking Access" Issue - Troubleshooting Guide

## Problem

App gets stuck on "Checking access..." in AWS Amplify deployment but works fine on localhost.

## Root Causes & Solutions

### 1. ⚠️ MOST COMMON: Missing Environment Variables

**Check this FIRST!**

Go to AWS Amplify Console:

1. Select your app
2. Navigate to: **App settings** → **Environment variables**
3. Click **Manage variables**

**Required Environment Variables:**

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_SITE_URL=https://main.d1234abcd.amplifyapp.com
```

**After adding/updating:**

- Click **Save**
- **Redeploy** your app (required for env vars to take effect)

---

### 2. Supabase URL Configuration

**In Supabase Dashboard:**

1. Go to: **Settings** → **API** → **Configuration**
2. Under **Site URL**, add your AWS Amplify URL:

   ```
   https://main.d1234abcd.amplifyapp.com
   ```

3. Under **Redirect URLs**, add:

   ```
   https://main.d1234abcd.amplifyapp.com/auth/callback
   https://main.d1234abcd.amplifyapp.com/*
   ```

4. Click **Save**

---

### 3. Check Console Logs in AWS Amplify

**How to view logs in deployed app:**

1. Open your deployed app in browser
2. Open Browser DevTools (F12)
3. Go to **Console** tab
4. Look for these messages:

**Good (Working):**

```
✅ [BasicAuthGuard] User authenticated: xxx-xxx-xxx
```

**Bad (Not Working):**

```
❌ [BasicAuthGuard] Auth check timeout
🔍 [BasicAuthGuard] Supabase client status: url: "MISSING", key: "MISSING"
```

If you see "MISSING", your environment variables aren't set properly.

---

### 4. Verify Build Succeeded

**In AWS Amplify Console:**

1. Go to **Build history**
2. Check latest build status
3. Click on build to see detailed logs
4. Look for:
   - ✅ "Installing dependencies... SUCCESS"
   - ✅ "Building Next.js application... SUCCESS"
   - ❌ Any "ERROR" or "FAILED" messages

---

### 5. Clear Browser Cache

Sometimes old service workers or cached data cause issues:

1. Open DevTools (F12)
2. Right-click the **Refresh** button
3. Select **Empty Cache and Hard Reload**

Or:

1. Go to **Application** tab in DevTools
2. Click **Clear storage**
3. Check all options
4. Click **Clear site data**

---

### 6. Check Supabase Service Status

1. Go to: https://status.supabase.com
2. Verify all systems operational
3. Check your specific region

---

### 7. Test Supabase Connection

Add this temporary test page to verify Supabase works:

**Create `app/test-supabase/page.tsx`:**

```typescript
"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function TestSupabase() {
  const [status, setStatus] = useState("Testing...");

  useEffect(() => {
    async function test() {
      try {
        console.log("Testing Supabase connection...");
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          setStatus(`Error: ${error.message}`);
        } else {
          setStatus(`Success! ${data?.session ? "Has session" : "No session"}`);
        }
      } catch (err: any) {
        setStatus(`Exception: ${err.message}`);
      }
    }
    test();
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl mb-4">Supabase Connection Test</h1>
      <p className="text-lg">{status}</p>
      <pre className="mt-4 p-4 bg-gray-100 rounded">
        {JSON.stringify(
          {
            url: process.env.NEXT_PUBLIC_SUPABASE_URL || "NOT SET",
            hasKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          },
          null,
          2
        )}
      </pre>
    </div>
  );
}
```

Visit: `https://your-app.amplifyapp.com/test-supabase`

---

### 8. Increase Timeout (Already Done)

The `BasicAuthGuard.tsx` timeout has been increased to 30 seconds for AWS Amplify cold starts.

---

### 9. Check Network Tab

1. Open DevTools → **Network** tab
2. Reload the page
3. Look for requests to `supabase.co`
4. Check if they:
   - ❌ Fail (red)
   - ❌ Take too long (>10s)
   - ❌ CORS errors
   - ✅ Return 200 OK

---

### 10. Verify Next.js Build Output Type

**Check `next.config.js`:**

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // or 'export' for static export
  // ... other config
};
```

For AWS Amplify, `standalone` or no output setting is best.

---

## Quick Diagnostic Checklist

- [ ] Environment variables set in AWS Amplify
- [ ] Supabase redirect URLs include Amplify domain
- [ ] Latest build succeeded without errors
- [ ] Console shows Supabase client is defined
- [ ] Network requests to Supabase succeed
- [ ] Cleared browser cache
- [ ] Tried in incognito/private window
- [ ] Waited full 30 seconds for timeout

---

## Still Not Working?

### Get Detailed Logs

1. Deploy with increased logging
2. Check AWS Amplify **Logs** section
3. Look for server-side errors

### Contact Support

If all else fails:

- **Supabase Support**: https://supabase.com/support
- **AWS Amplify Support**: Through AWS Console

---

## Common Error Messages & Solutions

| Error Message        | Solution                                       |
| -------------------- | ---------------------------------------------- |
| "Auth check timeout" | Check environment variables, increase timeout  |
| "url: MISSING"       | Add `NEXT_PUBLIC_SUPABASE_URL` to Amplify      |
| "key: MISSING"       | Add `NEXT_PUBLIC_SUPABASE_ANON_KEY` to Amplify |
| "CORS error"         | Add Amplify URL to Supabase redirect URLs      |
| "Invalid JWT"        | Regenerate Supabase anon key                   |
| Infinite loading     | Clear browser cache, check session storage     |

---

## Prevention

To avoid this issue in future deployments:

1. **Always set environment variables before deploying**
2. **Test in production after each deployment**
3. **Keep Supabase redirect URLs updated**
4. **Monitor AWS Amplify build logs**
5. **Use the test page to verify Supabase connection**

---

## Files Modified for AWS Amplify Compatibility

- ✅ `components/BasicAuthGuard.tsx` - Increased timeout to 30s
- ✅ `components/SideNavbar.tsx` - Fixed logout redirect to use relative path
- ✅ Added comprehensive logging for debugging

---

## Next Steps After Fixing

Once the issue is resolved:

1. Remove the test page (`app/test-supabase/page.tsx`)
2. Verify all protected routes work
3. Test login/logout flow
4. Test Google OAuth flow
5. Verify data fetching works

---

**Last Updated:** $(date)
**Related Files:**

- `components/BasicAuthGuard.tsx`
- `lib/supabaseClient.ts`
- `amplify.yml`
