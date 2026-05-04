const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ughtlhpdwpgcogbrnxvl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnaHRsaHBkd3BnY29nYnJueHZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5MjM2ODcsImV4cCI6MjA4NTQ5OTY4N30.ERegvcUCLpBeeLCXcPUthcOujAPgEhfW3brjqJnhkrI';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testQuery() {
    console.log('Testing Supabase login for test@college.edu...');
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: 'test@college.edu',
            password: 'password123',
        })

        if (error) {
            console.error('Login error:', error.message);
        } else {
            console.log('Login successful.');
            console.log('Fetching user profile...');
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('user_type')
                .eq('id', data.user.id)
                .single()

            if (profileError) {
                console.error('Profile fetch error:', profileError.message);
            } else {
                console.log('Profile fetched:', profile);
            }
        }
    } catch (err) {
        console.error('Unexpected error:', err);
    }
}

testQuery();
