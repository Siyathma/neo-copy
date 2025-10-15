// This script will use the same environment variables as your Next.js app
require('dotenv').config();

const { createClient } = require('@supabase/supabase-js');

console.log('🔍 Environment variables:');
console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Set (length: ' + process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length + ')' : 'Not set');

if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.error('❌ Missing environment variables!');
  console.log('Please make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.');
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function createUserData() {
  console.log('🔧 Creating user data for Janani...');
  
  const userId = 'acd78e4b-1f97-4345-bc25-3cc271eb1ce2';
  const email = 'jananimihiranijmbalasooriya@gmail.com';
  const name = 'Janani Mihirani';
  
  try {
    // Step 1: Test connection first
    console.log('🔍 Testing Supabase connection...');
    const { data: testData, error: testError } = await supabase
      .from('user_profiles')
      .select('count')
      .limit(1);
    
    if (testError) {
      console.error('❌ Connection test failed:', testError);
      return;
    } else {
      console.log('✅ Supabase connection successful');
    }
    
    // Step 2: Create user_profiles
    console.log('📋 Creating user_profiles...');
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
      console.error('❌ Profile creation failed:', profileError);
      return;
    } else {
      console.log('✅ user_profiles created/updated');
    }
    
    // Step 3: Create user_data
    console.log('📊 Creating user_data...');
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
      console.error('❌ Data creation failed:', dataError);
      return;
    } else {
      console.log('✅ user_data created successfully');
    }
    
    // Step 4: Verify
    console.log('🔍 Verifying data...');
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
      console.log('Profile ID:', profile.id);
      console.log('User Data ID:', userData.id);
      console.log('You can now test Google OAuth - it should work without delays!');
    } else {
      console.log('⚠️ Verification failed - data might not be complete');
      console.log('Profile found:', !!profile);
      console.log('User Data found:', !!userData);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

createUserData();
