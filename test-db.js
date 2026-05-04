const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ughtlhpdwpgcogbrnxvl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnaHRsaHBkd3BnY29nYnJueHZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5MjM2ODcsImV4cCI6MjA4NTQ5OTY4N30.ERegvcUCLpBeeLCXcPUthcOujAPgEhfW3brjqJnhkrI';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testQuery() {
  console.log('Testing Supabase connection for "profiles"...');
  try {
    const { data, error } = await supabase.from('profiles').select('*').limit(1);

    if (error) {
      console.error('Database query error:', error);
    } else {
      console.log('Query successful. Data:', data);
    }
  } catch (err) {
    console.error('Unexpected error:', err);
  }
}

testQuery();
