# Quick Start: Fix Deployment Build Errors

## The Errors You're Seeing

```
Error: Cannot find module '../lightningcss.linux-x64-gnu.node'
Error: Could not load the "sharp" module using the linux-x64 runtime
```

## Why This Happens

Your deployment environment (AWS Amplify) runs on **Linux**, but these native Node.js modules need platform-specific binaries:
- **lightningcss** - Used by Tailwind CSS v4 (needs Linux binary)
- **sharp** - Used by Next.js for image optimization (needs Linux binary)

## ✅ Fixes Applied

### 1. Updated Files

**`package.json`:**
- Added `sharp` as optional dependency
- Added postinstall script to rebuild for Linux

**`next.config.ts`:**
- Simplified image configuration
- Added webpack config to handle missing native modules

**`amplify.yml`:** (NEW FILE)
- AWS Amplify build configuration
- Ensures optional dependencies are installed
- Rebuilds native modules for Linux

### 2. Deploy These Changes

**Step 1: Commit and push**
```bash
git add .
git commit -m "Fix deployment: add sharp and lightningcss native module handling"
git push
```

**Step 2: AWS Amplify will automatically:**
- Use the new `amplify.yml` configuration
- Install optional dependencies
- Rebuild sharp for Linux
- Build your app successfully

### 3. If Build Still Fails

The issue is likely Tailwind CSS v4's lightningcss dependency.

**Quick Fix: Downgrade to Tailwind CSS v3**

Run these commands in your project:

```bash
# Uninstall Tailwind v4
npm uninstall tailwindcss @tailwindcss/postcss

# Install Tailwind v3 (stable, no native dependencies)
npm install -D tailwindcss@^3.4.0 autoprefixer postcss
```

Update `postcss.config.mjs`:
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

Create `tailwind.config.js`:
```javascript
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

Then commit and push again.

## Environment Variables

Make sure these are set in AWS Amplify Console:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NODE_ENV=production
```

## Supabase Configuration

Don't forget to update Supabase redirect URLs:

1. Go to Supabase Dashboard
2. Authentication → URL Configuration
3. Add your production URL:
   ```
   https://yourdomain.com/auth/callback
   ```

## Quick Checklist

- [ ] Committed changes to git
- [ ] Pushed to repository
- [ ] AWS Amplify started new build
- [ ] Environment variables are set in Amplify
- [ ] Supabase redirect URLs updated
- [ ] (If build fails) Downgraded to Tailwind v3

## Where to Check Logs

**AWS Amplify Console:**
1. Go to AWS Amplify
2. Select your app
3. Click on the latest build
4. View "Build logs"
5. Look for the preBuild and build phases

## Expected Build Output

✅ **Successful build should show:**
```
✓ Creating an optimized production build
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages
✓ Finalizing page optimization

Route (app)                              Size
├ ƒ /api/delete-account                  170 B
├ ƒ /api/firmware/[file]                 170 B
... (more routes)
```

## Common Issues

### Issue 1: lightningcss still failing
**Solution:** Downgrade to Tailwind CSS v3 (see Step 3 above)

### Issue 2: sharp still failing  
**Solution:** Already handled by our config (images.unoptimized: true)

### Issue 3: Build succeeds but app crashes
**Solution:** Check environment variables are set correctly

### Issue 4: OAuth not working in production
**Solution:** Update Supabase redirect URLs to production domain

## Need More Help?

1. Check full documentation: `DEPLOYMENT_FIX.md`
2. Review build logs in AWS Amplify Console
3. Test locally: `npm run build`
4. Check this guide: `GOOGLE_AUTH_DEBUG.md` (for OAuth issues)

---

**Priority:** Fix deployment first, then test OAuth authentication!

**Estimated Time:** 5-10 minutes (or 15 minutes if Tailwind downgrade needed)

