const { createClient } = require('@supabase/supabase-js');

// Your Supabase credentials
const supabaseUrl = 'https://ylukbxkoijoaiuigoswk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsdWtieGtvaWpvYWl1aWdvc3drIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzE2NjQ5MTYsImV4cCI6MjA0NzI0MDkxNn0.Bq5zuj4Q5Sl_Cd8cKlmckUq5KW59M6S81B9Hkfy8tMI';

const supabase = createClient(supabaseUrl, supabaseKey);

async function createUserData() {
  console.log('🔧 Creating user data for Janani...');
  
  const userId = 'acd78e4b-1f97-4345-bc25-3cc271eb1ce2';
  const email = 'jananimihiranijmbalasooriya@gmail.com';
  const name = 'Janani Mihirani';
  
  try {
    // Step 1: Create user_profiles
    console.log('📋 Step 1: Creating user_profiles...');
    const { error: profileError } = await supabase
      .from('user_profiles')
      .insert({
        user_id: userId,
        email: email,
        full_name: name,
        avatar: 'Avatar05.png', // Default avatar
        phone: '',
        age: null
      });
    
    if (profileError && profileError.code !== '23505') { // Ignore duplicate key error
      console.error('❌ Profile creation failed:', profileError);
      return;
    } else {
      console.log('✅ user_profiles created/updated');
    }
    
    // Step 2: Create user_data
    console.log('📊 Step 2: Creating user_data...');
    const { error: dataError } = await supabase
      .from('user_data')
      .insert({
        id: userId,
        current_mission: 0,
        xp: 0,
        total_time_spent: 0,
        k_level: 0
      });
    
    if (dataError && dataError.code !== '23505') { // Ignore duplicate key error
      console.error('❌ Data creation failed:', dataError);
      return;
    } else {
      console.log('✅ user_data created successfully');
    }
    
    // Step 3: Verify
    console.log('🔍 Step 3: Verifying data...');
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    const { data: userData } = await supabase
      .from('user_data')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (profile && userData) {
      console.log('🎉 SUCCESS! User data created successfully!');
      console.log('Profile:', profile);
      console.log('User Data:', userData);
    } else {
      console.log('⚠️ Verification failed - data might not be complete');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

createUserData();
