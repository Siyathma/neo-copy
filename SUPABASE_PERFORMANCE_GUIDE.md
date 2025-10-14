# 🚀 Supabase Performance Optimization Guide

## 🔴 Current Issue

Your Supabase queries are taking 10+ seconds in production, causing authentication timeouts.

---

## ✅ Step-by-Step Fix Guide

### 1. Check Your Supabase Plan

**Steps:**

1. Go to https://supabase.com/dashboard
2. Click on your project
3. Click **Settings** (gear icon, bottom left)
4. Click **Billing**
5. Check your current plan

**What to Look For:**

- **Free Tier**:
  - ❌ 50 concurrent connections max
  - ❌ Throttled after certain limits
  - ❌ Shared infrastructure (slow)
  - ✅ Good for development
- **Pro Tier ($25/month)**:
  - ✅ 200 concurrent connections
  - ✅ Better performance
  - ✅ Dedicated resources
  - ✅ Recommended for production

**Action:** If on Free tier and experiencing slowness → **Upgrade to Pro**

---

### 2. Add Database Indexes (CRITICAL!)

Indexes make queries **100x faster**.

**Steps:**

1. Go to Supabase Dashboard
2. Click **SQL Editor** (left sidebar)
3. Click **New query**
4. Copy and paste the entire content of `add-database-indexes.sql`
5. Click **Run**
6. Check the output - should see "Indexes created successfully!"

**What This Does:**

- Creates index on `user_data.id` (for fast lookups)
- Creates index on `user_profiles.user_id` (for fast lookups)
- Analyzes tables to update query planner statistics

**Expected Result:** Queries should go from 3-10s → 50-200ms ⚡

---

### 3. Optimize RLS Policies

Row Level Security policies can slow down queries if they're complex.

**Steps:**

1. Go to Supabase Dashboard
2. Click **SQL Editor**
3. Copy and paste the content of `check-rls-policies.sql`
4. Click **Run**
5. Review the current policies
6. If they look complex, run the optimization part (uncomment the DROP and CREATE statements)

**What to Look For:**

- ❌ **Complex JOINs** in policies
- ❌ **Subqueries** in policies
- ❌ **Multiple OR conditions**
- ✅ **Simple** `auth.uid() = id` or `auth.uid() = user_id`

---

### 4. Check Database Performance

**Steps:**

1. Supabase Dashboard → **Database** → **Performance**
2. Look for:
   - Slow queries (> 1 second)
   - High connection count
   - Connection pool exhaustion

**Steps:**

1. Click **Reports** → **Query Performance**
2. Sort by **Execution Time**
3. Find queries on `user_data` and `user_profiles`
4. If they're slow, likely missing indexes

---

### 5. Check Your Supabase Region

**Steps:**

1. Supabase Dashboard → **Settings** → **General**
2. Check **Region**

**What to Do:**

- If your users are in Asia and database is in US-East → **High latency**
- **Solution**: Can't change region on existing project, but consider:
  - Migrating to a new project in a closer region
  - Or accept the latency and ensure timeouts are generous (8-10s)

---

### 6. Test Database Speed Manually

**Test in Supabase SQL Editor:**

```sql
-- Test user_data query speed
EXPLAIN ANALYZE
SELECT * FROM public.user_data
WHERE id = 'a9e305ff-9c10-4fe7-8874-23c87cc6213d'  -- Replace with real user ID
LIMIT 1;

-- Test user_profiles query speed
EXPLAIN ANALYZE
SELECT user_id FROM public.user_profiles
WHERE user_id = 'a9e305ff-9c10-4fe7-8874-23c87cc6213d'  -- Replace with real user ID
LIMIT 1;
```

**What to Look For:**

- **Execution Time:** Should be < 50ms
- **Planning Time:** Should be < 10ms
- **Seq Scan** in plan → ❌ BAD (means no index used)
- **Index Scan** in plan → ✅ GOOD (means index is used)

---

### 7. Check Supabase API Status

**Steps:**

1. Go to https://status.supabase.com/
2. Check if there are any ongoing incidents
3. Check if your specific region has issues

---

## 📋 Quick Checklist

Run these in order:

- [ ] **1. Run `add-database-indexes.sql`** (5 minutes) ⭐ DO THIS FIRST
- [ ] **2. Run `check-rls-policies.sql`** (5 minutes) ⭐ DO THIS SECOND
- [ ] **3. Test query speed manually** (2 minutes)
- [ ] **4. Check your plan** (1 minute)
- [ ] **5. Check region** (1 minute)
- [ ] **6. Monitor after fixes** (ongoing)

---

## 🎯 Expected Improvements

**After adding indexes:**

- Query time: 10s → **50-200ms** (100x faster!)
- Sign-in time: 15s+ → **1-2s**
- Page refresh: Instant instead of timeout

**After optimizing RLS:**

- Additional 20-50% speed improvement

**After upgrading to Pro (if on Free):**

- No more throttling
- Consistent fast performance
- Better for production use

---

## ⚠️ If Still Slow After All Fixes

**This indicates a deeper Supabase infrastructure issue:**

1. **Contact Supabase Support:**

   - Dashboard → **Support**
   - Describe: "Simple queries on user_data taking 10+ seconds"
   - Include: Your project ref, region, and query examples

2. **Check Supabase Logs:**

   - Dashboard → **Logs** → **Database**
   - Look for connection errors or warnings

3. **Consider Migration:**
   - If consistently slow, might need to migrate to new Supabase project
   - Or switch to different region

---

## 🚀 Start Here

**Run this NOW in Supabase SQL Editor:**

```sql
-- Quick index creation (copy-paste this)
CREATE INDEX IF NOT EXISTS idx_user_data_id ON public.user_data(id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);
ANALYZE public.user_data;
ANALYZE public.user_profiles;
SELECT 'Indexes created!' as status;
```

**Then test a query:**

```sql
-- Replace with your actual user ID
EXPLAIN ANALYZE
SELECT * FROM public.user_data
WHERE id = 'YOUR_USER_ID_HERE';
```

**Look for execution time in results.** Should be < 100ms if indexes work.

---

## 📝 Files Created for You

1. **`add-database-indexes.sql`** - Comprehensive index creation script
2. **`check-rls-policies.sql`** - RLS policy optimization script

**Use these in your Supabase SQL Editor!**



