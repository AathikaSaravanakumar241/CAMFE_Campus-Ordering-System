const { createClient } = require('@supabase/supabase-js');

// These credentials match what's in your .env.local
const supabaseUrl = 'https://ughtlhpdwpgcogbrnxvl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnaHRsaHBkd3BnY29nYnJueHZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5MjM2ODcsImV4cCI6MjA4NTQ5OTY4N30.ERegvcUCLpBeeLCXcPUthcOujAPgEhfW3brjqJnhkrI';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Shop logic (simplified version of getSmartShopImage)
const SHOP_IMAGES = [
  'photo-1554118811-1e0d58224f24',
  'photo-1495474472287-4d71bcdd2085',
  'photo-1501339817302-34b3bc9a4e78',
  'photo-1559925393-8be0ec41b513',
  'photo-1521017432531-fbd92d744264',
];

function getShopImage(name) {
  const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % SHOP_IMAGES.length;
  return `https://images.unsplash.com/${SHOP_IMAGES[index]}?auto=format&fit=crop&w=1200&h=800&q=80`;
}

async function fixBrokenImages() {
  console.log('--- Fixing Broken Image URLs in Supabase ---');

  // 1. Fix Shops
  const { data: shops, error: shopError } = await supabase.from('shops').select('id, name, image_url');
  if (shopError) {
    console.error('Error fetching shops:', shopError);
  } else {
    for (const shop of shops) {
      if (!shop.image_url || shop.image_url.includes('/brain/')) {
        console.log(`Fixing image for shop: ${shop.name}`);
        await supabase.from('shops').update({ image_url: getShopImage(shop.name) }).eq('id', shop.id);
      }
    }
  }

  // 2. Fix Items
  const { data: items, error: itemError } = await supabase.from('items').select('id, name, image_url');
  if (itemError) {
    console.error('Error fetching items:', itemError);
  } else {
    for (const item of items) {
      if (!item.image_url || item.image_url.includes('/brain/')) {
        console.log(`Fixing image for item: ${item.name}`);
        // We can't easily run the complex keyword logic here, but we can set it to null 
        // and let the frontend's getSmartItemImage handle it, or just use a generic fallback.
        await supabase.from('items').update({ image_url: null }).eq('id', item.id);
      }
    }
  }

  console.log('--- Done ---');
}

fixBrokenImages().catch(console.error);
