-- Create a bucket for item images if it doesn't exist
-- Note: This might need to be run in the Supabase SQL Editor if your user has permissions
-- Or manually created in the Storage tab of the Supabase Dashboard

-- To create the bucket manually:
-- 1. Go to Storage in Supabase
-- 2. Create a new bucket named 'item-images'
-- 3. Set it to 'Public'

-- Policies for public access to item images
CREATE POLICY "Public Access" ON storage.objects
  FOR SELECT USING (bucket_id = 'item-images');

-- Policies for owners to upload their own shop item images
CREATE POLICY "Owners can upload item images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'item-images' AND 
    (auth.role() = 'authenticated')
  );

-- Policies for owners to update/delete their own shop item images
CREATE POLICY "Owners can update/delete item images" ON storage.objects
  FOR ALL USING (
    bucket_id = 'item-images' AND 
    (auth.role() = 'authenticated')
  );
