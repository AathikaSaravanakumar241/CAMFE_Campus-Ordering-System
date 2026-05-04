# Campus Cafe Hub - Setup Instructions

## Problem: "Invalid API Key" Error

You're seeing this error because the Supabase environment variables are not set up in v0.

## Solution: Add Environment Variables to v0

### Step 1: Get Your Supabase Credentials
1. Go to https://app.supabase.com
2. Click on your project: "AathikaSaravanakumar24's Project"
3. Click **Settings** (gear icon) → **API**
4. Copy these two values:
   - **Project URL** (something like: `https://ughtlhpdwpgcogbrnxvl.supabase.co`)
   - **anon public key** (long string under "Project API keys" → "anon [public]")

### Step 2: Add Variables to v0
1. In v0 chat, look at the **left sidebar**
2. Click on the **Vars** tab (between Rules and Settings)
3. You should see a field to add environment variables
4. Click **Add Variable** and add these two:

#### Variable 1:
- **Key:** `NEXT_PUBLIC_SUPABASE_URL`
- **Value:** Your Project URL (e.g., `https://ughtlhpdwpgcogbrnxvl.supabase.co`)

#### Variable 2:
- **Key:** `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Value:** Your anon public key (the long string)

5. Click **Save**

### Step 3: Refresh and Test
1. Refresh your v0 preview (or restart if running locally with `npm run dev`)
2. Go to the home page
3. Click "Student Login" → "Create Account" or click "Create an Account"
4. Try registering with:
   - Email: `test@college.edu`
   - Password: `Test@123456`
   - Name: `Test Student`
   - Phone: `9876543210`
   - User Type: **Student**

5. Then try logging in with the same email/password

## If You Still Get an Error

Check:
1. ✅ Variables are added in the Vars section
2. ✅ Project URL doesn't have trailing slash
3. ✅ anon key is the public one, not the service_role key
4. ✅ Your Supabase project is active (not paused)
5. ✅ The database tables were created (check in Supabase dashboard under "Tables")

## Need Help?
If you still need help, please share:
- Your Supabase Project URL (from Settings → API)
- The error message you're seeing (take a screenshot)
- Whether you can see the database tables in Supabase
