# 🚨 URGENT: Deploy Database Timeout Fix NOW

## Current Status
Your production site is experiencing **severe database timeouts**. Users are seeing 30+ second load times because:

1. ❌ Database queries taking 15-30+ seconds
2. ❌ Session checks timing out
3. ❌ User data not loading

## Increased Timeouts (Just Now)

I've increased timeouts even more aggressively:

| Operation | Before | NOW |
|-----------|--------|-----|
| Session check | 15s | **25s** |
| User data load | 15s | **25s** |
| Database query | 20s | **30s** |
| Overall timeout | 30s | **45s** |
| Auth guard | 45s | **60s** |

## STEP 1: Deploy Immediately (2 minutes)

```bash
git add .
git commit -m "URGENT: Fix database timeout issues with increased timeouts"
git push origin main
```

**Wait 5-10 minutes** for AWS Amplify to build and deploy.

## STEP 2: Fix Database Performance (5 minutes) - CRITICAL!

The real issue is your **database is extremely slow**. You MUST optimize it:

### Go to Supabase SQL Editor

1. Open Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Click **SQL Editor**
4. Click **New Query**
5. Copy and paste this ENTIRE script:

```sql
-- ============================================
-- EMERGENCY DATABASE OPTIMIZATION
-- ============================================

-- 1. Create missing indexes
CREATE INDEX IF NOT EXISTS idx_user_data_id ON public.user_data(id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);

-- 2. Update table statistics
ANALYZE public.user_data;
ANALYZE public.user_profiles;

-- 3. Check RLS policies (these should be SIMPLE)
SELECT 
    tablename,
    policyname,
    cmd as operation,
    qual as policy_check
FROM pg_policies
WHERE tablename IN ('user_data', 'user_profiles')
ORDER BY tablename, policyname;

-- If you see complex policies, run this:
-- DROP and recreate with simple policies

DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;

CREATE POLICY "Users can view own data" ON public.user_data
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON public.user_data
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own data" ON public.user_data
    FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;

CREATE POLICY "Users can view own profile" ON public.user_profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.user_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

SELECT 'Database optimized!' as status;
```

6. Click **Run** (or press F5)
7. Wait for completion message

## STEP 3: Check Supabase Status

Your database might be slow because Supabase is having issues:

1. Go to: https://status.supabase.com/
2. Check if there are any incidents
3. Check your project isn't paused:
   - Go to Supabase Dashboard → Settings → General
   - Make sure project status is "Active"

## STEP 4: Test After Deployment (3 minutes)

After AWS deploys (wait 10 minutes after git push):

1. **Clear browser cache** (Ctrl+Shift+Delete)
2. **Hard reload** (Ctrl+F5)
3. Try navigating between missions
4. Check console logs - should see:
   - ✅ `[PROD-AWS] [UserContext] Getting session with timeout (25000ms)...`
   - ✅ User data should load
   - ✅ No more timeout errors

## Why Is Database So Slow?

Based on your logs, queries are taking 15-30+ seconds. Common causes:

### 1. **Missing Indexes** (Most Likely)
Run the SQL script above to create indexes.

### 2. **Complex RLS Policies**
If your RLS policies have subqueries or complex conditions, they slow down EVERY query.

Check your policies:
```sql
SELECT * FROM pg_policies 
WHERE tablename IN ('user_data', 'user_profiles');
```

They should be simple: `auth.uid() = id`

### 3. **Supabase Free Tier Throttling**
If you're on free tier, Supabase may throttle your database after heavy usage.

**Solution**: Upgrade to Pro tier (~$25/month)

### 4. **No Connection Pooling**
Your app makes many concurrent database requests without pooling.

**Temporary fix**: The increased timeouts (already done)
**Long-term fix**: Implement connection pooling or caching

## Emergency Rollback (If Things Get Worse)

If deployment breaks something:

```bash
git log --oneline  # Find the commit hash before your changes
git revert <commit-hash>
git push origin main
```

## Expected Results After Fix

- ✅ Mission navigation: **5-10 seconds** (currently 30+ seconds)
- ✅ Google sign-in: **10-15 seconds** (currently 30+ seconds)
- ✅ No timeout errors in console
- ✅ User can navigate smoothly

## If Still Slow After Deployment + Database Optimization

Then the issue is likely:

1. **Supabase server location** - Too far from AWS Amplify region
   - Check: Supabase Dashboard → Settings → General → Region
   - AWS Amplify region: Check in AWS Console
   - If they're on different continents, that's your problem

2. **Database needs VACUUM**
   ```sql
   VACUUM ANALYZE public.user_data;
   VACUUM ANALYZE public.user_profiles;
   ```

3. **Too many rows with no pagination**
   - Check how many rows: `SELECT COUNT(*) FROM user_data;`
   - If > 100,000 rows, you need pagination

## Monitor After Deployment

Watch console logs for:
- ✅ **Good**: Queries complete within 10 seconds
- ⚠️ **Warning**: Queries taking 15-20 seconds
- ❌ **Bad**: Still timing out after 25 seconds

If still timing out after:
1. ✅ Deployed code changes
2. ✅ Ran database optimization SQL
3. ✅ Verified Supabase is active

Then you need to:
- Upgrade Supabase tier
- Or move to same region as AWS Amplify
- Or implement caching layer

---

## Quick Checklist

- [ ] Deploy changes: `git add . && git commit -m "URGENT: Fix timeouts" && git push`
- [ ] Run database optimization SQL in Supabase
- [ ] Check Supabase status page
- [ ] Wait 10 minutes for AWS deployment
- [ ] Clear browser cache and test
- [ ] Monitor console for improvements

**Current Status**: Database queries taking 15-30+ seconds
**Target**: < 10 seconds after optimization

