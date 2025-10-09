# Database Queries Not Working on AWS Amplify

## Problem
Profile data and mission data loads correctly on localhost but not on AWS Amplify deployment.

## Common Causes

### 1. Missing Environment Variables

**Check AWS Amplify Console:**
```
App Settings → Environment variables
```

**Required Variables:**
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
NEXT_PUBLIC_SITE_URL=https://yourdomain.amplifyapp.com
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...  (for API routes)
NODE_ENV=production
```

**Test if they're loaded:**
- Add console log in your code:
```javascript
console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log('Has Anon Key:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
```

### 2. CORS / Supabase URL Configuration

**Supabase Dashboard:**
1. Go to Authentication → URL Configuration
2. Add your production URL to "Site URL"
3. Add to "Redirect URLs":
   ```
   https://yourdomain.amplifyapp.com/auth/callback
   https://yourdomain.amplifyapp.com
   ```

### 3. Database Policies (RLS - Row Level Security)

**Most Common Issue!**

If queries work on localhost but not on production:
- Your database tables might have RLS enabled
- Policies may not be configured correctly

**Check in Supabase:**
```sql
-- Go to: SQL Editor in Supabase Dashboard

-- Check if RLS is enabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- Check existing policies
SELECT * FROM pg_policies;
```

**Common Fix:**
```sql
-- For user_profiles table
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own profile
CREATE POLICY "Users can read own profile" ON user_profiles
FOR SELECT USING (auth.uid() = user_id);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile" ON user_profiles
FOR UPDATE USING (auth.uid() = user_id);

-- For user_data table
ALTER TABLE user_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own data" ON user_data
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON user_data
FOR UPDATE USING (auth.uid() = id);
```

### 4. Build vs Runtime Environment

**Issue:**
- Build-time: Uses build server environment
- Runtime: Uses browser environment

**Fix:**
Ensure all Supabase calls use `NEXT_PUBLIC_` prefixed variables:
```javascript
// ✅ Good (works in browser)
process.env.NEXT_PUBLIC_SUPABASE_URL

// ❌ Bad (only works server-side)
process.env.SUPABASE_URL
```

### 5. Cookie/Session Issues

**Issue:**
- Cookies might not persist across domain
- Session might not be established

**Debug:**
```javascript
// Check session on page load
const { data: { session }, error } = await supabase.auth.getSession();
console.log('Session:', session);
console.log('User:', session?.user);
console.log('Error:', error);
```

**Fix:**
Update Supabase client to ensure proper cookie handling:
```javascript
// lib/supabaseClient.ts (already configured)
auth: {
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true,
  flowType: 'pkce'
}
```

## Debugging Steps

### Step 1: Add Debug API Route

Create `app/api/debug-db/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';

export async function GET() {
  try {
    // Test environment variables
    const envCheck = {
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      nodeEnv: process.env.NODE_ENV,
    };

    // Test database connection
    const { data, error } = await supabase
      .from('user_profiles')
      .select('count')
      .limit(1);

    return NextResponse.json({
      environment: envCheck,
      databaseTest: {
        success: !error,
        error: error?.message,
        canQuery: !!data,
      }
    });
  } catch (err) {
    return NextResponse.json({
      error: err instanceof Error ? err.message : String(err)
    }, { status: 500 });
  }
}
```

Test by visiting: `https://yourdomain.amplifyapp.com/api/debug-db`

### Step 2: Add Client-Side Debug

In your page component:
```javascript
useEffect(() => {
  const debugDb = async () => {
    console.log('=== Database Debug ===');
    console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
    console.log('Has Anon Key:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    
    // Test session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    console.log('Session:', session?.user?.id, 'Error:', sessionError);
    
    // Test query
    if (session?.user?.id) {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single();
      
      console.log('Profile Query Result:', { data, error });
    }
  };
  
  debugDb();
}, []);
```

### Step 3: Check Network Tab

1. Open DevTools (F12)
2. Go to Network tab
3. Filter by "supabase"
4. Look for failed requests (red)
5. Check response details

**Common errors:**
- 401: Authentication issue (RLS policies)
- 403: Permission denied (RLS policies)
- 404: Table not found
- 500: Server error

## Solutions

### Solution 1: Disable RLS Temporarily (Testing Only!)

```sql
-- ONLY FOR TESTING - Don't use in production!
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_data DISABLE ROW LEVEL SECURITY;
```

If queries work now, the issue is RLS policies. Re-enable and configure proper policies.

### Solution 2: Add Service Role Key

For server-side queries (API routes), use service role key:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,  // Service role bypasses RLS
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    }
  }
);
```

### Solution 3: Check Database Tables Exist

```sql
-- In Supabase SQL Editor
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

Verify these tables exist:
- `user_profiles`
- `user_data`
- Any mission-related tables

### Solution 4: Verify Anon Key Permissions

**Supabase Dashboard:**
1. Go to Settings → API
2. Check that anon/public key has correct permissions
3. Regenerate if needed (then update env vars!)

## Quick Fix Checklist

- [ ] Environment variables set in AWS Amplify Console
- [ ] Variables use `NEXT_PUBLIC_` prefix for client-side
- [ ] Supabase redirect URLs include production domain
- [ ] RLS policies exist and allow SELECT/UPDATE for users
- [ ] Tables exist in database
- [ ] Session is being established correctly
- [ ] Test with debug API route
- [ ] Check browser console for errors
- [ ] Check Network tab for failed requests

## Most Likely Issue

**90% chance it's RLS policies!**

Your tables have Row Level Security enabled, but the policies don't allow users to read their own data in production.

**Quick test:**
```sql
-- Run in Supabase SQL Editor
SELECT * FROM user_profiles WHERE user_id = 'YOUR_USER_ID';
```

If this returns nothing but the row exists, it's an RLS policy issue.

## Files to Check

1. `lib/supabaseClient.ts` - Client configuration
2. `lib/supabaseServer.ts` - Server configuration
3. `utils/queries.ts` - Database queries
4. `context/UserContext.tsx` - User data loading

## Next Steps

1. **Verify environment variables** in AWS Amplify Console
2. **Check Supabase RLS policies** 
3. **Add debug API route** to test connection
4. **Check browser console** on deployed site
5. **Review Supabase logs** in dashboard

---

**Most Likely Fix:** Add proper RLS policies to allow users to read their own data.

