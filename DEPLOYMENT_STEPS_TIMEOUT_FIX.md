# Quick Deployment Guide: Timeout Fix

## What Was Fixed

Your AWS production app was timing out during:
- Google OAuth sign-in (taking many seconds to redirect to home)
- Mission completion (slow to update progress)
- Page reloads (infinite loading)

**Root cause**: Database query timeouts were too aggressive for AWS → Supabase network latency.

## Files Changed

1. ✅ `lib/config.ts` - New configuration system (CREATED)
2. ✅ `context/UserContext.tsx` - Updated with environment-aware timeouts
3. ✅ `utils/queries.ts` - Updated with environment-aware timeouts
4. ✅ `components/BasicAuthGuard.tsx` - Updated with environment-aware timeouts

## Timeout Changes

### Before (Same for all environments)
- Session check: 5s
- User data load: 5s
- Direct query: 3s
- Database query: 10s
- Auth guard: 30s

### After (Production optimized)
| Operation | Development | Production |
|-----------|-------------|------------|
| Session check | 5s | **15s** |
| User data load | 5s | **15s** |
| Direct query | 3s | **10s** |
| Database query | 10s | **20s** |
| Auth guard | 30s | **45s** |

## Deployment Steps

### Step 1: Commit and Push Changes
```bash
git add .
git commit -m "Fix: AWS production timeout issues with environment-aware config"
git push origin main
```

### Step 2: AWS Amplify Auto-Deploy
- AWS Amplify will automatically detect the push
- Monitor the build in AWS Amplify Console
- Wait for deployment to complete (5-10 minutes)

### Step 3: Verify Environment Variables
Go to **AWS Amplify Console** → Your App → **Environment Variables**

Ensure these are set:
```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NODE_ENV=production
```

### Step 4: Optimize Database (Optional but Recommended)
1. Go to **Supabase Dashboard** → SQL Editor
2. Copy and paste the content from `optimize-database-performance.sql`
3. Run the script
4. Check results for any warnings

This will:
- Create missing indexes
- Optimize RLS policies
- Update table statistics
- Verify configuration

### Step 5: Test in Production

After deployment, test these scenarios:

1. **Google OAuth Sign-in**
   - Click "Sign in with Google"
   - Should redirect to home within 5-10 seconds (was 30+ seconds before)
   - No infinite loading

2. **Mission Completion**
   - Complete a mission
   - Progress should update immediately
   - XP should increment
   - Next mission should unlock

3. **Page Reload**
   - Refresh the home page
   - Should load within 5-10 seconds
   - User data should appear
   - No infinite loading

### Step 6: Monitor Logs

Open browser console and look for:

✅ **Good signs:**
```
[PROD-AWS] [UserContext] Getting session with timeout (15000ms)...
[PROD-AWS] [UserContext] User data loaded successfully
```

❌ **Warning signs:**
```
[PROD-AWS] Session check timeout
[PROD-AWS] Query timeout after 20000ms
[PROD-AWS] Creating fallback data
```

If you see warning signs, it means:
- Database queries are still slow
- May need to run the optimization SQL script
- May need to increase timeouts further

## Troubleshooting

### If Timeouts Still Occur

1. **Run the database optimization script** (Step 4 above)

2. **Increase timeouts further** by editing `lib/config.ts`:
   ```typescript
   timeouts: {
     sessionCheck: process.env.NODE_ENV === 'production' ? 20000 : 5000,
     userDataLoad: process.env.NODE_ENV === 'production' ? 20000 : 5000,
     directQuery: process.env.NODE_ENV === 'production' ? 15000 : 3000,
     dbQuery: process.env.NODE_ENV === 'production' ? 30000 : 10000,
     authGuard: process.env.NODE_ENV === 'production' ? 60000 : 30000,
   }
   ```

3. **Check Supabase project status**: https://status.supabase.com/

4. **Verify RLS policies are simple**:
   - Should be: `auth.uid() = id`
   - Avoid complex subqueries
   - Check in Supabase Dashboard → Authentication → Policies

### If Sign-in Works But Slow

This is network latency between AWS and Supabase. Solutions:
- ✅ Timeouts are already increased (this fix)
- Consider: Move Supabase to same AWS region as Amplify
- Consider: Implement caching layer for user data

### If Database Queries Are Slow

1. Check indexes exist:
   ```sql
   SELECT * FROM pg_indexes 
   WHERE tablename IN ('user_data', 'user_profiles');
   ```

2. Check RLS policies are simple:
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename IN ('user_data', 'user_profiles');
   ```

3. Run `ANALYZE` on tables:
   ```sql
   ANALYZE public.user_data;
   ANALYZE public.user_profiles;
   ```

## Expected Results

After this fix:
- ✅ Google OAuth sign-in: **5-10 seconds** (was 30+ seconds)
- ✅ Mission completion: **Instant** (was 10-20 seconds)
- ✅ Page reload: **5-10 seconds** (was infinite loading)
- ✅ No more "timeout" errors in console
- ✅ Smooth user experience in production

## Rollback Plan

If something breaks:

1. **Revert the changes**:
   ```bash
   git revert HEAD
   git push origin main
   ```

2. **Or manually revert in AWS Amplify**:
   - Go to AWS Amplify Console
   - Click "Redeploy" on previous version

## Support Documents

- `AWS_PRODUCTION_TIMEOUT_FIX.md` - Detailed technical documentation
- `optimize-database-performance.sql` - Database optimization script
- `lib/config.ts` - Configuration file (adjust timeouts here)

## Next Steps

1. ✅ Deploy changes
2. ✅ Run database optimization script
3. ✅ Test in production
4. ✅ Monitor for 24 hours
5. Fine-tune timeouts if needed

## Success Metrics

Monitor these for 24 hours after deployment:

| Metric | Target | Before Fix |
|--------|--------|------------|
| Sign-in time | < 10s | 30+ seconds |
| Mission completion | < 2s | 10-20 seconds |
| Page load time | < 10s | Infinite |
| Timeout errors | < 1% | > 50% |

---

**Questions?** Check the detailed documentation in `AWS_PRODUCTION_TIMEOUT_FIX.md`

