# Google Authentication Setup Instructions

## Quick Setup (5 Steps)

### Step 1: Update Supabase Redirect URLs
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to: **Authentication** → **URL Configuration**
4. In "Redirect URLs", add:
   ```
   http://localhost:3001/auth/callback
   ```
5. Click **Save**

### Step 2: Configure Google OAuth in Supabase
1. In Supabase Dashboard, go to: **Authentication** → **Providers**
2. Find **Google** and click to expand
3. Enable the toggle
4. You'll need:
   - **Client ID** (from Google Cloud Console)
   - **Client Secret** (from Google Cloud Console)
5. Click **Save**

### Step 3: Configure Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Select your project (or create a new one)
3. Navigate to: **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure:
   - Application type: **Web application**
   - Name: Your app name
   - Authorized redirect URIs:
     ```
     https://YOUR_SUPABASE_PROJECT_ID.supabase.co/auth/v1/callback
     ```
6. Click **Create**
7. Copy the **Client ID** and **Client Secret**
8. Go back to Supabase and paste them in the Google provider settings

### Step 4: Set Environment Variables
Create a `.env.local` file in your project root (if it doesn't exist):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_SITE_URL=http://localhost:3001
```

**To find these values:**
- Go to Supabase Dashboard → **Settings** → **API**
- Copy **Project URL** (SUPABASE_URL)
- Copy **anon/public** key (SUPABASE_ANON_KEY)

### Step 5: Start the Application
```bash
npm install
npm run dev
```

Your app will run on: `http://localhost:3001`

## Testing Google Authentication

1. Open your browser to: `http://localhost:3001/signin`
2. Click the **"Sign in with Google"** button
3. Follow the Google sign-in flow
4. You'll be redirected to `/auth/callback`
5. The callback page will show debug information
6. If successful, you'll be redirected to the home page

## Troubleshooting

### Error: "redirect_uri_mismatch"
**Solution:** Make sure the redirect URI in Google Cloud Console exactly matches:
```
https://YOUR_SUPABASE_PROJECT_ID.supabase.co/auth/v1/callback
```

### Error: "Authentication failed"
**Possible causes:**
1. Redirect URL not added to Supabase
2. Google OAuth not enabled in Supabase
3. Environment variables not set correctly

**Check the debug log:**
- Go to `/auth/callback` after sign-in fails
- Read the debug messages on screen
- Check browser console for more details

### Error: "No authorization code received"
**Possible causes:**
1. User cancelled the Google sign-in
2. OAuth configuration issue
3. Browser blocked the redirect

**Solution:**
- Try again
- Clear browser cookies
- Check browser console for errors

## Debug Mode

The application now includes comprehensive debugging:

### Sign-in Page (`/signin`)
- Console logs show:
  - Current origin
  - Redirect URL being used
  - Supabase configuration status
  - OAuth initiation results

### Callback Page (`/auth/callback`)
- On-screen debug console shows:
  - URL parameters received
  - Authorization code status
  - Session exchange process
  - User data and profile check
  - Any errors encountered

### How to Use Debug Info:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for messages starting with `🔍`, `✅`, or `❌`
4. Screenshot the on-screen debug log if issues occur

## Important Notes

✅ **Port Number:** The app runs on port **3001** (not 3000)
✅ **Exact URLs:** OAuth requires exact URL matches (including port)
✅ **HTTPS in Production:** Use HTTPS URLs when deploying to production
✅ **Supabase Project ID:** Use your actual Supabase project ID in URLs

## Production Deployment

When deploying to production:

1. Update Supabase Redirect URLs:
   ```
   https://yourdomain.com/auth/callback
   ```

2. Update environment variables:
   ```env
   NEXT_PUBLIC_SITE_URL=https://yourdomain.com
   ```

3. Update Google Cloud Console Authorized Redirect URIs (no change needed - still uses Supabase URL)

4. Test thoroughly before going live

## Need Help?

If you're still having issues:
1. Check `GOOGLE_AUTH_DEBUG.md` for detailed troubleshooting
2. Screenshot the debug log from `/auth/callback`
3. Copy browser console logs
4. Check Supabase Dashboard logs

## Summary Checklist

- [ ] Supabase redirect URL added: `http://localhost:3001/auth/callback`
- [ ] Google OAuth enabled in Supabase Dashboard
- [ ] Google Cloud Console OAuth client created
- [ ] Supabase callback URL added to Google Cloud Console
- [ ] Client ID and Secret added to Supabase
- [ ] `.env.local` file created with correct values
- [ ] Application started on port 3001
- [ ] Tested Google sign-in flow
- [ ] Debug logs reviewed (if errors occurred)

Once all items are checked, Google Authentication should work! ✨

