const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://ughtlhpdwpgcogbrnxvl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnaHRsaHBkd3BnY29nYnJueHZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5MjM2ODcsImV4cCI6MjA4NTQ5OTY4N30.ERegvcUCLpBeeLCXcPUthcOujAPgEhfW3brjqJnhkrI';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const SHOP_IMAGES = [
  'photo-1554118811-1e0d58224f24',
  'photo-1495474472287-4d71bcdd2085',
  'photo-1501339817302-34b3bc9a4e78',
  'photo-1559925393-8be0ec41b513',
  'photo-1521017432531-fbd92d744264',
];

function getShopImage(name) {
  const index = Math.abs(name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % SHOP_IMAGES.length;
  return `https://images.unsplash.com/${SHOP_IMAGES[index]}?auto=format&fit=crop&w=1200&h=800&q=80`;
}

async function fix() {
  const { data: shops } = await supabase.from('shops').select('*');
  for (const s of shops) {
    if (!s.image_url || s.image_url.startsWith('/brain/')) {
      console.log('Fixing shop:', s.name);
      await supabase.from('shops').update({ image_url: getShopImage(s.name) }).eq('id', s.id);
    }
  }
  const { data: items } = await supabase.from('items').select('*');
  for (const i of items) {
    if (!i.image_url || i.image_url.startsWith('/brain/')) {
      console.log('Clearing broken item image:', i.name);
      await supabase.from('items').update({ image_url: null }).eq('id', i.id);
    }
  }
}
fix();
