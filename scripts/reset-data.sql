-- This script clears out the test credentials and duplicate shops you created.
-- Run this script in your Supabase SQL Editor.

-- 1. Delete all the existing mock shops and real shops to clear the student dashboard
DELETE FROM public.shops;

-- 2. Delete all profiles to start fresh
DELETE FROM public.profiles;

-- 3. Delete all auth users (this will allow you to re-register fresh login credentials)
DELETE FROM auth.users;

-- Note: The above deletes will cascade and delete any associated orders or items
