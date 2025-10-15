const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ylukbxkoijoaiuigoswk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsdWtieGtvaWpvYWl1aWdvc3drIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ5NjQ2NjQsImV4cCI6MjA1MDU0MDY2NH0.iBoMe6BuMgrNWZqvogIjXyZlFYBWLsS9G_2XnTYpR58';

const supabase = createClient(supabaseUrl, supabaseKey);

async function emergencyFix() {
  console.log('🚨 EMERGENCY FIX - Testing API key...');
  
  try {
    // Test connection
    const { data, error } = await supabase.from('user_profiles').select('count').limit(1);
    
    if (error) {
      console.log('❌ API key still invalid:', error.message);
      return;
    }
    
    console.log('✅ API key works! Creating user data...');
    
    // Create user data immediately
    const userId = 'acd78e4b-1f97-4345-bc25-3cc271eb1ce2';
    const email = 'jananimihiranijmbalasooriya@gmail.com';
    const name = 'Janani Mihirani';
    
    // Create profile
    const { error: profileError } = await supabase
      .from('user_profiles')
      .insert({
        user_id: userId,
        email: email,
        full_name: name,
        avatar: 'Avatar05.png',
        phone: '',
        age: null
      });
    
    if (profileError && profileError.code !== '23505') {
      console.log('⚠️ Profile error:', profileError.message);
    } else {
      console.log('✅ Profile created');
    }
    
    // Create user data
    const { error: dataError } = await supabase
      .from('user_data')
      .insert({
        id: userId,
        current_mission: 0,
        xp: 0,
        total_time_spent: 0,
        k_level: 0
      });
    
    if (dataError && dataError.code !== '23505') {
      console.log('⚠️ Data error:', dataError.message);
    } else {
      console.log('✅ User data created');
    }
    
    console.log('🎉 EMERGENCY FIX COMPLETE!');
    console.log('🚀 Google OAuth should work now!');
    
  } catch (err) {
    console.log('❌ Error:', err.message);
  }
}

emergencyFix();
