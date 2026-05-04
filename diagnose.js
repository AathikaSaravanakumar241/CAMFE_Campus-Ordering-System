const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ughtlhpdwpgcogbrnxvl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnaHRsaHBkd3BnY29nYnJueHZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5MjM2ODcsImV4cCI6MjA4NTQ5OTY4N30.ERegvcUCLpBeeLCXcPUthcOujAPgEhfW3brjqJnhkrI';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runDiagnostics() {
  console.log('\n========== CAMFE App Diagnostics ==========\n');

  // 1. Check shops
  console.log('1. Checking shops table...');
  const { data: shops, error: shopsError } = await supabase.from('shops').select('id, name, is_active, owner_id');
  if (shopsError) {
    console.error('   ERROR:', shopsError.message);
  } else {
    console.log(`   Found ${shops.length} shop(s):`);
    shops.forEach(s => console.log(`   - [${s.is_active ? 'PUBLISHED' : 'DRAFT'}] ${s.name} (id: ${s.id})`));
  }

  // 2. Check items
  console.log('\n2. Checking items table...');
  const { data: items, error: itemsError } = await supabase.from('items').select('id, name, price, is_available, shop_id');
  if (itemsError) {
    console.error('   ERROR:', itemsError.message);
  } else {
    console.log(`   Found ${items.length} item(s):`);
    items.forEach(i => console.log(`   - [${i.is_available ? 'AVAILABLE' : 'OUT OF STOCK'}] ${i.name} ₹${i.price} (shop: ${i.shop_id})`));
  }

  // 3. Check orders
  console.log('\n3. Checking orders table...');
  const { data: orders, error: ordersError } = await supabase.from('orders').select('id, bill_number, order_status, final_amount, shop_id, created_at').order('created_at', { ascending: false }).limit(5);
  if (ordersError) {
    console.error('   ERROR:', ordersError.message);
  } else {
    console.log(`   Found ${orders.length} recent order(s):`);
    orders.forEach(o => console.log(`   - [${o.order_status.toUpperCase()}] ${o.bill_number} ₹${o.final_amount} (shop: ${o.shop_id})`));
  }

  // 4. Check profiles
  console.log('\n4. Checking profiles table...');
  const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id, email, user_type, full_name');
  if (profilesError) {
    console.error('   ERROR:', profilesError.message);
  } else {
    console.log(`   Found ${profiles.length} profile(s):`);
    profiles.forEach(p => console.log(`   - [${p.user_type?.toUpperCase()}] ${p.full_name || 'N/A'} (${p.email})`));
  }

  // 5. Cross-check: shops whose owner has a profile
  if (shops && shops.length > 0 && profiles) {
    console.log('\n5. Cross-checking shop-owner profile links...');
    shops.forEach(shop => {
      const ownerProfile = profiles.find(p => p.id === shop.owner_id);
      if (ownerProfile) {
        console.log(`   ✅ Shop "${shop.name}" owned by "${ownerProfile.full_name || ownerProfile.email}"`);
      } else {
        console.log(`   ❌ Shop "${shop.name}" has NO matching profile! (owner_id: ${shop.owner_id})`);
      }
    });
  }

  // 6. Cross-check: orders matching to a shop
  if (orders && orders.length > 0 && shops) {
    console.log('\n6. Cross-checking order-shop links...');
    orders.forEach(order => {
      const matchingShop = shops.find(s => s.id === order.shop_id);
      if (matchingShop) {
        console.log(`   ✅ Order ${order.bill_number} matches shop "${matchingShop.name}"`);
      } else {
        console.log(`   ❌ Order ${order.bill_number} has NO matching shop! (shop_id: ${order.shop_id})`);
      }
    });
  }

  console.log('\n========== End of Diagnostics ==========\n');
}

runDiagnostics().catch(console.error);
