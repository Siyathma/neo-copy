# AWS Production Timeout Fix

## Problem Summary

The application was experiencing severe timeout issues in AWS production environment after Google sign-in and mission completion. Users would see infinite loading states and delayed redirects.

### Root Cause

The timeout values configured for database queries were too aggressive for production environments where network latency between AWS and Supabase can be significant. The original timeouts were:

- **Session check**: 5 seconds
- **User data load**: 5 seconds
- **Direct query**: 3 seconds
- **Database query**: 10 seconds
- **Auth guard**: 30 seconds

These timeouts were suitable for localhost development but insufficient for production AWS → Supabase communication.

## Solution Implemented

### 1. Environment-Aware Configuration System

Created `lib/config.ts` with intelligent timeout management:

```typescript
timeouts: {
  sessionCheck: process.env.NODE_ENV === 'production' ? 15000 : 5000,  // 15s prod, 5s dev
  userDataLoad: process.env.NODE_ENV === 'production' ? 15000 : 5000,  // 15s prod, 5s dev
  directQuery: process.env.NODE_ENV === 'production' ? 10000 : 3000,   // 10s prod, 3s dev
  dbQuery: process.env.NODE_ENV === 'production' ? 20000 : 10000,      // 20s prod, 10s dev
  authGuard: process.env.NODE_ENV === 'production' ? 45000 : 30000,    // 45s prod, 30s dev
  overall: process.env.NODE_ENV === 'production' ? 30000 : 20000,      // 30s prod, 20s dev
}
```

### 2. Updated Components

**Files Modified:**
- `lib/config.ts` - New configuration module
- `context/UserContext.tsx` - Applied environment-aware timeouts
- `utils/queries.ts` - Applied environment-aware timeouts
- `components/BasicAuthGuard.tsx` - Applied environment-aware timeouts

### 3. Additional Features

#### Retry with Backoff
```typescript
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  operationName: string,
  maxAttempts = CONFIG.retry.maxAttempts
): Promise<T>
```

Automatically retries failed operations with exponential backoff.

#### Contextual Logging
```typescript
export function logWithContext(
  level: 'log' | 'warn' | 'error', 
  message: string, 
  data?: any
)
```

Adds environment context to all logs: `[PROD-AWS]`, `[PROD]`, or `[DEV]`.

## Production Timeout Values

| Operation | Production | Development | Reason |
|-----------|-----------|-------------|--------|
| Session Check | 15s | 5s | AWS → Supabase latency |
| User Data Load | 15s | 5s | Complex query with joins |
| Direct Query | 10s | 3s | Simple indexed query |
| Database Query | 20s | 10s | RLS policy evaluation |
| Auth Guard | 45s | 30s | Complete auth flow |
| Overall Operation | 30s | 20s | Full data load cycle |

## Testing Checklist

### Before Deployment

- [ ] Test Google OAuth sign-in locally
- [ ] Test mission completion locally
- [ ] Verify all database connections work
- [ ] Check environment variables are set

### After Deployment to AWS

- [ ] Test Google OAuth sign-in in production
- [ ] Monitor console logs for timeout warnings
- [ ] Verify mission completion works
- [ ] Check page reload behavior
- [ ] Test with slow network (throttled connection)

## Monitoring

### Key Metrics to Watch

1. **Average Load Time**
   - Should be < 5 seconds in production
   - Watch for spikes above 10 seconds

2. **Timeout Frequency**
   - Look for "[PROD-AWS] timeout" in logs
   - Should be < 1% of requests

3. **Fallback Usage**
   - Monitor "Creating fallback data" messages
   - Indicates persistent timeout issues

### Log Filters

**To find timeout errors:**
```
[PROD-AWS] timeout
[PROD-AWS] Query timeout
```

**To find fallback usage:**
```
[PROD-AWS] Creating fallback data
[PROD-AWS] Falling back to
```

## Database Performance Optimization

### Check Current Performance

Run the SQL script:
```bash
# See: optimize-database-performance.sql
```

This checks:
- Index existence and usage
- RLS policy complexity
- Query execution plans
- Table statistics

### Common Issues

1. **Missing Indexes**
   ```sql
   CREATE INDEX idx_user_data_id ON user_data(id);
   CREATE INDEX idx_user_profiles_user_id ON user_profiles(user_id);
   ```

2. **Complex RLS Policies**
   - Keep policies simple: `auth.uid() = id`
   - Avoid subqueries in RLS policies
   - Use indexed columns only

3. **Slow Queries**
   ```sql
   -- Find slow queries in Supabase
   SELECT * FROM pg_stat_statements 
   WHERE query LIKE '%user_data%' 
   ORDER BY mean_exec_time DESC;
   ```

## Rollback Plan

If issues persist after deployment:

1. **Increase timeouts further** in `lib/config.ts`:
   ```typescript
   dbQuery: process.env.NODE_ENV === 'production' ? 30000 : 10000, // 30s
   authGuard: process.env.NODE_ENV === 'production' ? 60000 : 30000, // 60s
   ```

2. **Enable verbose logging**:
   ```typescript
   debug: {
     enabled: true,
     verbose: true,
   }
   ```

3. **Check Supabase Status**:
   - Visit [Supabase Status](https://status.supabase.com/)
   - Check for regional outages
   - Verify project isn't paused

## Environment Variables Required

Ensure these are set in AWS Amplify:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NODE_ENV=production
```

## Next Steps

1. **Deploy to AWS Amplify**
2. **Monitor logs for first 24 hours**
3. **Run database optimization SQL script**
4. **Add indexes if missing**
5. **Fine-tune timeouts based on actual metrics**

## Support

If timeout issues persist:

1. Check network latency: `ping your-project.supabase.co`
2. Review Supabase project logs
3. Enable verbose logging to identify bottlenecks
4. Consider implementing caching layer for frequent queries

## Related Files

- `lib/config.ts` - Configuration management
- `context/UserContext.tsx` - Main user data loading
- `utils/queries.ts` - Database query functions
- `components/BasicAuthGuard.tsx` - Authentication guard
- `optimize-database-performance.sql` - Performance check script

