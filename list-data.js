const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://ughtlhpdwpgcogbrnxvl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnaHRsaHBkd3BnY29nYnJueHZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5MjM2ODcsImV4cCI6MjA4NTQ5OTY4N30.ERegvcUCLpBeeLCXcPUthcOujAPgEhfW3brjqJnhkrI';
const supabase = createClient(supabaseUrl, supabaseAnonKey);
async function list() {
  const { data: shops } = await supabase.from('shops').select('name, image_url');
  console.log('SHOPS:', JSON.stringify(shops, null, 2));
  const { data: items } = await supabase.from('items').select('name, image_url').limit(10);
  console.log('ITEMS:', JSON.stringify(items, null, 2));
}
list();
