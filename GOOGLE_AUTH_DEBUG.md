# Google Authentication Debugging Guide

## Overview
This document helps debug Google OAuth authentication issues in the MagicbitNeo application.

## Port Configuration
- **Application Port**: 3001 (configured in package.json)
- **Redirect URL**: `http://localhost:3001/auth/callback`

## Common Issues and Solutions

### Issue 1: "Authentication Failed" Error

**Possible Causes:**
1. **Incorrect Redirect URL in Supabase Dashboard**
   - Go to Supabase Dashboard → Authentication → URL Configuration
   - Add `http://localhost:3001/auth/callback` to "Redirect URLs"
   - Also add your production URL if deploying

2. **Missing or Incorrect Environment Variables**
   - Check `.env.local` file exists
   - Required variables:
     ```
     NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
     NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
     NEXT_PUBLIC_SITE_URL=http://localhost:3001
     ```

3. **Google OAuth Not Configured in Supabase**
   - Go to Supabase Dashboard → Authentication → Providers
   - Enable Google provider
   - Add your Google Client ID and Secret

### Issue 2: Redirect URL Mismatch

**Symptoms:**
- OAuth callback fails
- Error: "redirect_uri_mismatch"

**Solution:**
1. Update Supabase redirect URLs to include:
   - `http://localhost:3001/auth/callback`
   - `http://localhost:3000/auth/callback` (if you switch ports)
   
2. Update Google Cloud Console:
   - Go to Google Cloud Console → APIs & Services → Credentials
   - Edit your OAuth 2.0 Client ID
   - Add authorized redirect URIs:
     - `https://YOUR_SUPABASE_PROJECT.supabase.co/auth/v1/callback`

### Issue 3: No Authorization Code in URL

**Symptoms:**
- Callback page shows "No authorization code received"

**Possible Causes:**
1. User cancelled the Google sign-in
2. Google OAuth is not properly configured
3. PKCE flow is not working correctly

**Solution:**
- Check browser console for errors
- Verify Supabase client configuration uses `flowType: 'pkce'`
- Clear browser cookies and try again

## Debug Steps

### Step 1: Check Environment Variables
```bash
# Check if env vars are loaded
npm run dev
# Visit: http://localhost:3001/test-env
```

### Step 2: Test OAuth Flow
1. Go to http://localhost:3001/signin
2. Click "Sign in with Google"
3. Check browser console for debug logs:
   - Look for `🔍 [Google Sign In]` messages
   - Note the redirect URL being used
   - Check for any error messages

### Step 3: Monitor Callback
1. After Google sign-in, you'll be redirected to `/auth/callback`
2. The page now shows a debug log with detailed information
3. Check the debug log for:
   - URL parameters (code, error, state)
   - Session exchange status
   - User data
   - Profile check results

### Step 4: Common Error Messages

#### "No authorization code in URL"
- Google OAuth cancelled or failed
- Check Google Cloud Console configuration

#### "Session error"
- Supabase session exchange failed
- Check Supabase logs in dashboard
- Verify PKCE configuration

#### "Authentication failed - no session"
- Session not persisted correctly
- Clear browser cookies and try again
- Check browser localStorage/sessionStorage

## Updated Files

### 1. `/app/auth/callback/page.tsx`
- Added comprehensive debug logging
- Shows all URL parameters
- Displays session exchange process
- Visual debug console on screen

### 2. `/app/signin/page.tsx`
- Enhanced error messages
- Better console logging
- Shows Supabase configuration status
- Timeout detection for failed redirects

### 3. `/lib/env.ts`
- Updated default port to 3001

### 4. `/package.json`
- Dev server runs on port 3001
- Production server runs on port 3001

## Testing Checklist

- [ ] Environment variables are set correctly
- [ ] Supabase redirect URLs include `http://localhost:3001/auth/callback`
- [ ] Google OAuth is enabled in Supabase
- [ ] Google Cloud Console has correct redirect URIs
- [ ] Browser allows cookies and localStorage
- [ ] No popup blockers interfering
- [ ] Using a supported browser (Chrome, Firefox, Edge)

## Supabase Configuration

### Required Redirect URLs in Supabase Dashboard:
```
http://localhost:3001/auth/callback
http://localhost:3000/auth/callback
https://yourdomain.com/auth/callback (for production)
```

### Google Provider Settings:
- Enable Google provider
- Add Client ID and Client Secret from Google Cloud Console
- Save changes

## Browser Console Commands

To test authentication state:
```javascript
// Check if user is signed in
const { data, error } = await supabase.auth.getSession();
console.log('Session:', data);

// Check user
const { data: userData } = await supabase.auth.getUser();
console.log('User:', userData);

// Sign out
await supabase.auth.signOut();
```

## Support

If issues persist after following this guide:
1. Screenshot the debug log from `/auth/callback`
2. Copy browser console logs
3. Check Supabase Dashboard → Logs for server-side errors
4. Report the issue with all debug information

## Notes

- The debug console will remain visible in development mode
- Remove or hide debug information before deploying to production
- OAuth redirects require exact URL matches (including port numbers)
- Clear browser cache if making configuration changes

