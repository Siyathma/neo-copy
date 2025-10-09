# Sharp Module Fix - AWS Amplify Deployment

## Problem
AWS Amplify build was failing with:
```
Error: Could not load the "sharp" module using the linux-x64 runtime
```

Even though we have `images: { unoptimized: true }`, Next.js was still trying to load sharp.

## Root Cause
- Sharp was in `optionalDependencies`
- Next.js was still trying to import it during build
- The Linux binary wasn't being installed properly on AWS Amplify

## Solution

### 1. Removed Sharp from Dependencies
```json
// REMOVED from package.json
"optionalDependencies": {
  "sharp": "^0.33.5"  // ❌ Removed
}
```

### 2. Updated Next.js Config
```javascript
// next.config.ts
images: {
  unoptimized: true,
  loader: 'custom',
  loaderFile: './image-loader.ts',  // Use custom loader
},
webpack: (config) => {
  config.externals.push('sharp');  // Externalize sharp
  config.resolve.fallback = {
    ...config.resolve.fallback,
    sharp: false,  // Fallback to false
  };
  return config;
}
```

### 3. Updated Amplify Build
```yaml
# amplify.yml
preBuild:
  commands:
    - npm install --legacy-peer-deps --omit=optional
```

The `--omit=optional` flag ensures optional dependencies (like sharp) are NOT installed.

## How It Works

### Image Handling
1. **Custom Loader**: Uses `image-loader.ts` which just returns the src as-is
2. **No Optimization**: Images are served directly without processing
3. **No Sharp Needed**: Since there's no optimization, sharp isn't required

### Webpack Configuration
1. **Externalize**: `config.externals.push('sharp')` tells webpack not to bundle sharp
2. **Fallback**: `sharp: false` tells webpack to use false if sharp is imported
3. **Result**: No sharp module errors during build

## Files Modified

### 1. `package.json`
- ✅ Removed `optionalDependencies` section
- ✅ Sharp is no longer a dependency

### 2. `next.config.ts`
- ✅ Added custom image loader
- ✅ Externalized sharp in webpack
- ✅ Added fallback for sharp

### 3. `amplify.yml`
- ✅ Added `--omit=optional` flag
- ✅ Skips optional dependencies during install

### 4. `image-loader.ts`
- ✅ Already exists - simple pass-through loader

## Deploy Now

```bash
git add .
git commit -m "Fix sharp module issue: remove optional dependency and externalize"
git push
```

## Expected Build Output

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
... (all routes)
```

No sharp errors! ✅

## Trade-offs

### What We Lose
- ❌ Automatic image optimization
- ❌ WebP conversion
- ❌ Responsive image sizes
- ❌ Blur placeholders

### What We Keep
- ✅ All images still work
- ✅ Fast builds (no image processing)
- ✅ No native dependency issues
- ✅ Works on all platforms

## Alternative Solutions

### If You Need Image Optimization

**Option 1: Use External CDN**
```javascript
// next.config.ts
images: {
  loader: 'cloudinary', // or 'imgix', 'akamai'
  path: 'https://your-cdn.com/',
}
```

**Option 2: Pre-optimize Images**
- Optimize images before adding to project
- Use tools like ImageOptim, Squoosh, etc.
- Commit optimized images

**Option 3: Use Sharp in Docker**
```dockerfile
# If deploying with Docker
FROM node:18-alpine
RUN apk add --no-cache python3 make g++
RUN npm install sharp
```

## Troubleshooting

### If Build Still Fails

**Check 1: Clear Amplify Cache**
1. Go to AWS Amplify Console
2. App Settings → Build settings
3. Clear cache
4. Redeploy

**Check 2: Verify No Sharp in node_modules**
In build logs, check:
```
npm list sharp
```
Should show: `(empty)` or `not found`

**Check 3: Check for Sharp Imports**
Search your code for:
```javascript
import sharp from 'sharp'
const sharp = require('sharp')
```
Remove any direct sharp imports.

## Image Best Practices

Since we're not using image optimization:

### 1. Optimize Images Before Upload
- Use online tools: TinyPNG, Squoosh, ImageOptim
- Target sizes: ~100-200KB for photos, ~10-50KB for icons
- Use appropriate formats: JPEG for photos, PNG for graphics, SVG for icons

### 2. Use Appropriate Sizes
```jsx
// Don't use huge images
<Image src="/hero.jpg" width={1920} height={1080} /> // ❌ Too big

// Use reasonable sizes
<Image src="/hero.jpg" width={800} height={450} /> // ✅ Better
```

### 3. Consider WebP
- Convert images to WebP format manually
- WebP is 25-35% smaller than JPEG
- Supported by all modern browsers

### 4. Lazy Loading
```jsx
<Image 
  src="/image.jpg" 
  loading="lazy"  // Browser native lazy loading
  width={800} 
  height={600} 
/>
```

## Summary

✅ **Sharp module removed completely**
✅ **No optional dependencies installed**
✅ **Custom image loader configured**
✅ **Webpack externalization added**
✅ **Ready to deploy**

---

**Status**: ✅ Fixed and ready to deploy  
**Action**: `git push`  
**Expected**: Build succeeds without sharp errors  
**Impact**: Images work but without automatic optimization

