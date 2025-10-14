# 🚀 AWS Deployment Fix for Profile Sync Issues

## Problem
Profile synchronization works on localhost but not on AWS deployment (`neo.magicbit.cc`).

## Root Cause Analysis

### ✅ Localhost (Working)
- Environment variables in `.env.local` file
- Direct database connection
- Fast query execution
- Profile sync works immediately

### ❌ AWS (Not Working)
- Missing environment variables in AWS Amplify
- Database connection timeouts
- Session management issues
- Profile data not syncing

## 🔧 THE COMPLETE FIX

### Step 1: Check Current AWS Status

Visit these debug endpoints to see what's wrong:

1. **Basic Database Check:**
   ```
   https://neo.magicbit.cc/api/debug-db
   ```

2. **AWS-Specific Check:**
   ```
   https://neo.magicbit.cc/api/debug-aws
   ```

3. **Profile Debug:**
   ```
   https://neo.magicbit.cc/debug-profile
   ```

### Step 2: Fix Environment Variables

**Go to AWS Amplify Console:**
1. Open https://console.aws.amazon.com/amplify/
2. Select your app
3. Click "App settings" → "Environment variables"
4. Add these EXACT variables:

```bash
# REQUIRED - Client-side variables (browser)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# REQUIRED - Server-side variables (API routes)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OPTIONAL - App configuration
NEXT_PUBLIC_SITE_URL=https://neo.magicbit.cc
NODE_ENV=production
```

### Step 3: Get Your Supabase Values

1. Go to https://app.supabase.com
2. Select your project
3. Go to "Settings" → "API"
4. Copy these values:

```
Project URL → NEXT_PUBLIC_SUPABASE_URL
anon public → NEXT_PUBLIC_SUPABASE_ANON_KEY  
service_role → SUPABASE_SERVICE_ROLE_KEY
```

### Step 4: Redeploy

1. Click "Save" in AWS Amplify (triggers automatic redeploy)
2. Wait for deployment to complete (~5-10 minutes)
3. Check deployment status in AWS Amplify console

### Step 5: Verify Fix

After deployment completes:

1. **Check Environment Variables:**
   ```
   https://neo.magicbit.cc/api/debug-aws
   ```
   
   Should show:
   ```json
   {
     "environment": {
       "hasAllRequired": true
     },
     "supabase": {
       "canCreateClient": true
     },
     "database": {
       "canConnect": true
     }
   }
   ```

2. **Test Profile Sync:**
   - Go to https://neo.magicbit.cc/settings
   - Change your name/avatar
   - Check if sidebar updates immediately

## 🐛 Common Issues & Solutions

### Issue 1: "Cannot access 'refreshUserData' before initialization"

**Solution:** ✅ Fixed in latest code update
- Moved function definition before useEffect
- No action needed

### Issue 2: Environment Variables Not Working

**Symptoms:**
```json
{
  "environment": {
    "hasAllRequired": false
  }
}
```

**Solutions:**
1. Verify variable names are EXACT (case-sensitive)
2. No extra spaces in values
3. Redeploy after adding variables
4. Check AWS Amplify console for typos

### Issue 3: Database Connection Fails

**Symptoms:**
```json
{
  "database": {
    "canConnect": false,
    "error": "Query timeout"
  }
}
```

**Solutions:**
1. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
2. Check Supabase project is active
3. Verify database tables exist
4. Check Row Level Security (RLS) policies

### Issue 4: Profile Data Not Syncing

**Symptoms:**
- Settings page shows correct data
- Sidebar shows wrong/old data
- Changes don't persist

**Solutions:**
1. Check if `user_profiles` table has data:
   ```sql
   SELECT * FROM user_profiles WHERE user_id = 'your-user-id';
   ```
2. Verify UserContext is loading database data
3. Check browser console for errors
4. Use `/debug-profile` page to compare data sources

## 🔍 Debugging Tools

### 1. Debug Endpoints

```bash
# Check basic database connection
curl https://neo.magicbit.cc/api/debug-db

# Check AWS-specific issues  
curl https://neo.magicbit.cc/api/debug-aws

# Check user profile data
curl https://neo.magicbit.cc/api/debug-profile
```

### 2. Browser Console

Look for these logs:
```javascript
// ✅ Good signs
✅ [UserContext] Found complete profile in user_profiles: {...}
✅ [SideNavbar] Using userData name: Your Name
✅ [SideNavbar] Using userData avatar: /Avatar02.png

// ❌ Bad signs  
❌ [UserContext] No profile in user_profiles, error: ...
❌ [SideNavbar] Using default name: User
❌ [SideNavbar] Using default avatar: /User.png
```

### 3. Network Tab

Check for:
- Failed requests to Supabase
- 401/403 authentication errors
- 500 server errors
- Request timeouts

## 🚀 Quick Fix Checklist

- [ ] Add environment variables in AWS Amplify Console
- [ ] Redeploy application (automatic after saving env vars)
- [ ] Wait for deployment to complete
- [ ] Test at `/api/debug-aws`
- [ ] Verify profile sync at `/settings`
- [ ] Check browser console for errors
- [ ] Test sign-in and data loading

## 📞 Still Having Issues?

If problems persist after following this guide:

1. **Check AWS Amplify Logs:**
   - Go to AWS Amplify Console
   - Click on your app
   - Go to "Monitoring" → "Logs"
   - Look for errors during deployment

2. **Check Browser Console:**
   - Open DevTools (F12)
   - Go to Console tab
   - Look for red error messages
   - Screenshot and share errors

3. **Verify Supabase Project:**
   - Go to https://app.supabase.com
   - Check project status (should be "Active")
   - Verify database is accessible
   - Check API keys are valid

4. **Test Database Directly:**
   ```sql
   -- Run in Supabase SQL Editor
   SELECT * FROM user_profiles LIMIT 5;
   SELECT * FROM user_data LIMIT 5;
   ```

## 🎯 Expected Results After Fix

1. **Environment Check:** ✅ All variables present
2. **Database Connection:** ✅ Can query user_profiles table  
3. **Profile Sync:** ✅ Settings changes immediately reflect in sidebar
4. **UserContext:** ✅ Loads data from database first
5. **SideNavbar:** ✅ Shows correct name and avatar from UserContext

---

**The #1 issue is missing environment variables in AWS Amplify. Once those are set, everything should work! 🎯**
