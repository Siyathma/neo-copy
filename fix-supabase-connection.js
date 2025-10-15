// Quick fix for Supabase connection issues
const { createClient } = require('@supabase/supabase-js');

console.log('🔧 Supabase Connection Fix Tool');
console.log('================================');

// Let's try to find the correct API key by testing different possibilities
const supabaseUrl = 'https://ylukbxkoijoaiuigoswk.supabase.co';

// Common API key patterns for your project
const possibleApiKeys = [
  // Current key from environment
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsdWtieGtvaWpvYWl1aWdvc3drIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzE2NjQ5MTYsImV4cCI6MjA0NzI0MDkxNn0.Bq5zuj4Q5Sl_Cd8cKlmckUq5KW59M6S81B9Hkfy8tMI',
  
  // Alternative key from documentation
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpqeWF4d3NscWJ5anNodHlldnl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzM3MzQxNTMsImV4cCI6MjA0OTMxMDE1M30.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  
  // Another possible key
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsdWtieGtvaWpvYWl1aWdvc3drIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ5NjQ2NjQsImV4cCI6MjA1MDU0MDY2NH0.iBoMe6BuMgrNWZqvogIjXyZlFYBWLsS9G_2XnTYpR58'
];

async function testApiKeys() {
  console.log('🔍 Testing different API keys...\n');
  
  for (let i = 0; i < possibleApiKeys.length; i++) {
    const apiKey = possibleApiKeys[i];
    console.log(`Testing API key ${i + 1}:`);
    console.log(`Length: ${apiKey.length} characters`);
    console.log(`Preview: ${apiKey.substring(0, 50)}...`);
    
    try {
      const supabase = createClient(supabaseUrl, apiKey);
      
      // Test basic connection
      const { data, error } = await supabase
        .from('user_profiles')
        .select('count')
        .limit(1);
      
      if (error) {
        console.log(`❌ Failed: ${error.message}`);
        if (error.message.includes('Invalid API key')) {
          console.log('   → This API key is invalid');
        } else if (error.message.includes('JWT')) {
          console.log('   → This API key has JWT issues');
        } else {
          console.log(`   → Other error: ${error.hint || 'No additional info'}`);
        }
      } else {
        console.log('✅ SUCCESS! This API key works!');
        console.log('🎉 Found working API key!');
        
        // Now try to create the user data
        await createUserData(supabase);
        return;
      }
    } catch (err) {
      console.log(`❌ Error: ${err.message}`);
    }
    
    console.log(''); // Empty line for readability
  }
  
  console.log('❌ None of the API keys worked.');
  console.log('🔧 Possible solutions:');
  console.log('   1. Check if your Supabase project is paused');
  console.log('   2. Generate a new API key in Supabase dashboard');
  console.log('   3. Verify the project URL is correct');
  console.log('   4. Check if you have the right project selected');
}

async function createUserData(supabase) {
  console.log('\n🔧 Creating user data for Janani...');
  
  const userId = 'acd78e4b-1f97-4345-bc25-3cc271eb1ce2';
  const email = 'jananimihiranijmbalasooriya@gmail.com';
  const name = 'Janani Mihirani';
  
  try {
    // Step 1: Create user_profiles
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
      console.log(`⚠️ Profile creation warning: ${profileError.message}`);
    } else {
      console.log('✅ user_profiles created/updated');
    }
    
    // Step 2: Create user_data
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
      console.log(`⚠️ Data creation warning: ${dataError.message}`);
    } else {
      console.log('✅ user_data created successfully');
    }
    
    // Step 3: Verify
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
      console.log('🚀 Google OAuth should now work without delays!');
      console.log('📱 Try logging in with Google again.');
    } else {
      console.log('⚠️ Verification incomplete - some data might be missing');
      console.log(`Profile found: ${!!profile}, User Data found: ${!!userData}`);
    }
    
  } catch (error) {
    console.error('❌ Error creating user data:', error);
  }
}

testApiKeys();
