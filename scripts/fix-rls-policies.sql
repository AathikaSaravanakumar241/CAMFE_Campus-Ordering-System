-- ============================================================
-- CAMFE Critical Fix: Missing RLS Policies + Profile Backfill
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Backfill profiles for ALL existing auth users
INSERT INTO public.profiles (id, email, full_name, phone, user_type)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1)),
  COALESCE(au.raw_user_meta_data->>'phone', ''),
  COALESCE(au.raw_user_meta_data->>'user_type', 'student')
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 2. Add missing INSERT policy for orders (students must be able to create orders)
DROP POLICY IF EXISTS "Students can insert orders" ON orders;
CREATE POLICY "Students can insert orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = student_id);

-- 3. Add missing UPDATE policy for orders (owners must be able to update status)
DROP POLICY IF EXISTS "Owners can update their shop orders" ON orders;
CREATE POLICY "Owners can update their shop orders" ON orders
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()
    )
  );

-- 4. Fix items RLS - owners must see ALL their items (including unavailable ones)
DROP POLICY IF EXISTS "Anyone can view available items" ON items;
CREATE POLICY "Anyone can view available items" ON items
  FOR SELECT USING (
    is_available = TRUE
    OR EXISTS (
      SELECT 1 FROM shops WHERE shops.id = items.shop_id AND shops.owner_id = auth.uid()
    )
  );

-- 5. Add INSERT policy for order_items
DROP POLICY IF EXISTS "Students can insert order items" ON order_items;
CREATE POLICY "Students can insert order items" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.student_id = auth.uid()
    )
  );

-- 6. Trigger for future registrations
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, user_type)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'phone', ''),
    COALESCE(new.raw_user_meta_data->>'user_type', 'student')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 7. Ensure shops can be inserted by authenticated users
DROP POLICY IF EXISTS "Allow registration insert" ON shops;
CREATE POLICY "Allow registration insert" ON shops
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

-- Confirm
SELECT 'Profiles backfilled: ' || count(*) FROM profiles;
