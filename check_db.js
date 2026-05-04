const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function check() {
  console.log('Checking shops...');
  const { data, error } = await supabase.from('shops').select('*');
  if (error) {
    console.error('Error fetching shops:', error.message);
  } else {
    console.log('Shops found:', data.length);
    data.forEach(shop => console.log(`- ${shop.name} (${shop.id}) - Owner: ${shop.owner_id}`));
  }
}

check();
