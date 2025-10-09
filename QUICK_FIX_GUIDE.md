# Quick Fix Guide - Google Authentication

## 🚨 Getting "Authentication Failed" Error?

### Step 1: Check Supabase Redirect URL (Most Common Issue)
1. Go to https://app.supabase.com
2. Select your project
3. Go to: **Authentication** → **URL Configuration**
4. Make sure this URL is in the list:
   ```
   http://localhost:3001/auth/callback
   ```
5. If not, add it and click **Save**

### Step 2: Verify Google OAuth is Enabled
1. In Supabase: **Authentication** → **Providers**
2. Find **Google** - make sure toggle is ON (blue)
3. Verify Client ID and Secret are filled in

### Step 3: Check Your .env.local File
Create/update `.env.local` in project root:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_SITE_URL=http://localhost:3001
```

### Step 4: Restart Your Dev Server
```bash
# Stop the current server (Ctrl+C)
npm run dev
```

### Step 5: Test Again
1. Go to http://localhost:3001/signin
2. Click "Sign in with Google"
3. If it fails, check the debug log on the callback page

---

## 🔍 Where to Find Debug Information

### Browser Console (F12)
Look for messages starting with:
- `🔍` - Debug info
- `✅` - Success
- `❌` - Errors

### Callback Page
After sign-in, the `/auth/callback` page shows:
- A debug console with all steps
- Current URL and parameters
- Exact error messages
- What went wrong

---

## 📋 Quick Checklist

Copy this and check off as you go:

```
[ ] Supabase redirect URL includes: http://localhost:3001/auth/callback
[ ] Google provider is enabled in Supabase
[ ] .env.local file exists with correct values
[ ] Dev server restarted after env changes
[ ] Using port 3001 (check URL bar: http://localhost:3001)
[ ] Browser allows cookies (check browser settings)
[ ] No popup blockers active (check browser toolbar)
```

---

## ⚡ One-Minute Test

Run this to test your configuration:

1. Start app: `npm run dev`
2. Open: http://localhost:3001/test-env
3. All should show ✅ green checkmarks
4. If not, your environment variables are wrong

---

## 🎯 Most Likely Fixes

### 95% of issues are one of these:

1. **Wrong Port in Supabase**
   - You need: `http://localhost:3001/auth/callback`
   - Not: `http://localhost:3000/auth/callback`

2. **Missing Environment Variables**
   - Create `.env.local` file
   - Copy values from Supabase dashboard

3. **Google OAuth Not Enabled**
   - Enable in Supabase Dashboard
   - Add Google Client ID and Secret

---

## 🔧 Advanced Troubleshooting

If basic fixes don't work, read these files in order:

1. `SETUP_GOOGLE_AUTH.md` - Detailed setup instructions
2. `GOOGLE_AUTH_DEBUG.md` - Deep troubleshooting guide
3. `CHANGES_SUMMARY.md` - What was changed and why

---

## 💡 Pro Tips

### Tip 1: Clear Everything
Sometimes you just need a fresh start:
```bash
# Clear browser data for localhost:3001
# In browser: Ctrl+Shift+Delete → Cookies and site data

# Restart dev server
npm run dev
```

### Tip 2: Check Multiple Places
OAuth errors can come from:
- Browser console
- Callback page debug log
- Supabase dashboard logs
- Google Cloud Console

### Tip 3: Screenshot Everything
When asking for help, capture:
- The on-screen debug log
- Browser console (all messages)
- Supabase redirect URL settings
- Your .env.local (hide sensitive keys!)

---

## ❓ Still Not Working?

### Last Resort Checklist:
1. Is Supabase project active? (check dashboard)
2. Is Google Cloud OAuth client created?
3. Is the redirect URI in Google Console: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`?
4. Did you restart the dev server after changing .env.local?
5. Are you using a supported browser? (Chrome, Firefox, Edge)
6. Is JavaScript enabled in browser?
7. Are third-party cookies allowed?

### Get Help:
1. Screenshot the debug log from `/auth/callback`
2. Copy all console messages (Ctrl+A in console)
3. Note the exact error message
4. Check Supabase logs in dashboard
5. Report with all above information

---

## ✅ Success Indicators

You'll know it's working when:
- Google sign-in popup appears
- After choosing account, you see callback page briefly
- Debug log shows all green ✅ checkmarks
- You're redirected to /home or /missions
- No error messages in console

---

## 📞 Quick Reference

**Port:** 3001  
**Sign-in URL:** http://localhost:3001/signin  
**Callback URL:** http://localhost:3001/auth/callback  
**Test URL:** http://localhost:3001/test-env  

**Supabase Dashboard:** https://app.supabase.com  
**Google Console:** https://console.cloud.google.com  

---

**Last Updated:** 2025-10-09  
**Works With:** Next.js 15.3.4, Supabase v2.56.0

