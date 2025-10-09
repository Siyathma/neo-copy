# Deployment Build Fix - lightningcss and sharp Issues

## Issues Identified

1. **lightningcss native module missing** - Tailwind CSS v4 uses lightningcss which requires platform-specific binaries
2. **sharp module cross-platform issue** - Image optimization library needs platform-specific binaries

## Solutions Applied

### 1. Updated `package.json`

Added `sharp` as an optional dependency:
```json
"optionalDependencies": {
  "sharp": "^0.33.5"
}
```

Added postinstall script to rebuild sharp for the target platform:
```json
"postinstall": "npm rebuild sharp --platform=linux --arch=x64 || true"
```

### 2. Updated `next.config.ts`

- Removed custom image loader configuration
- Simplified to just `unoptimized: true`
- Added webpack aliases to ignore missing native modules
- Externalized sharp for server-side

### 3. Deployment Instructions

#### For AWS Amplify / AWS CodeBuild:

**Option A: Add build specification**

Create or update `amplify.yml`:
```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci --include=optional
        - npm rebuild sharp --platform=linux --arch=x64 || true
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
      - .next/cache/**/*
```

**Option B: Downgrade Tailwind CSS (if issues persist)**

If lightningcss continues to cause issues, consider downgrading to Tailwind CSS v3:

```bash
npm uninstall tailwindcss @tailwindcss/postcss
npm install tailwindcss@^3.4.0 autoprefixer postcss
```

Then update `postcss.config.mjs`:
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

And create `tailwind.config.js`:
```javascript
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

#### For Vercel:

Vercel handles these dependencies automatically. Just ensure:
```json
"engines": {
  "node": ">=18.0.0"
}
```

#### For Docker:

Update Dockerfile to install platform-specific binaries:
```dockerfile
FROM node:18-alpine AS deps
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=optional
RUN npm rebuild sharp
```

### 4. Environment Variables for Deployment

Ensure these are set in your deployment environment:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NODE_ENV=production
```

### 5. Test Build Locally

Before deploying, test the build locally:

```bash
# Clean install
rm -rf node_modules .next
npm ci --include=optional

# Build
npm run build

# Test production build
npm start
```

### 6. Troubleshooting

#### If lightningcss error persists:

1. **Check Node.js version**: Ensure deployment uses Node.js 18+
   ```bash
   node --version
   ```

2. **Install all optional dependencies**:
   ```bash
   npm install --include=optional
   ```

3. **Clear build cache** (AWS Amplify):
   - Go to AWS Amplify Console
   - App Settings → Build settings
   - Clear cache and rebuild

4. **Use alternative CSS processing** (temporary workaround):
   - Downgrade to Tailwind CSS v3 (see Option B above)

#### If sharp error persists:

1. **Disable image optimization** (already done in config):
   ```javascript
   images: {
     unoptimized: true,
   }
   ```

2. **Ensure sharp rebuilds for target platform**:
   ```bash
   npm rebuild sharp --platform=linux --arch=x64
   ```

3. **Alternative**: Use external image CDN and remove sharp entirely:
   ```bash
   npm uninstall sharp
   ```

### 7. Platform-Specific Notes

#### AWS Amplify / CodeBuild:
- Uses Amazon Linux 2
- Node.js 18 available
- Requires explicit `--include=optional` flag
- May need to rebuild native modules

#### Vercel:
- Automatic handling of native dependencies
- No additional configuration needed
- Recommended platform for Next.js

#### Railway / Render:
- Similar to Vercel
- Usually works out of the box
- May need Dockerfile with native dependencies

#### Docker:
- Must install build tools in container
- Use `node:18-alpine` or similar
- Install python3, make, g++ for native builds

## Quick Fix Summary

✅ **Changes Made:**
1. Added sharp to optionalDependencies
2. Added postinstall script
3. Updated next.config.ts to handle native modules
4. Simplified image configuration

✅ **For Deployment:**
1. Ensure Node.js 18+ is used
2. Run `npm ci --include=optional`
3. Set environment variables
4. Deploy

✅ **If Still Failing:**
1. Downgrade to Tailwind CSS v3 (see Option B)
2. Clear deployment cache
3. Check deployment logs for specific errors

## Files Modified

- ✅ `package.json` - Added sharp, postinstall script
- ✅ `next.config.ts` - Simplified, added webpack config
- ✅ `image-loader.ts` - Created simple loader
- ✅ `DEPLOYMENT_FIX.md` - This documentation

## Next Steps

1. Commit these changes
2. Push to your repository
3. Trigger a new deployment
4. Monitor build logs
5. If build fails, try Option B (Tailwind downgrade)

---

**Date:** 2025-10-09  
**Status:** Ready for deployment testing

