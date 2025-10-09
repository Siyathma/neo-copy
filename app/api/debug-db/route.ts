import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';

export async function GET() {
  try {
    console.log('🔍 [Debug DB] Starting database debug check...');
    
    // Test 1: Environment variables
    const envCheck = {
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseUrlValue: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 30) + '...',
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      anonKeyLength: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length || 0,
      hasServiceRoleKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      nodeEnv: process.env.NODE_ENV,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    };

    console.log('🔍 [Debug DB] Environment check:', envCheck);

    // Test 2: Auth session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    const sessionCheck = {
      hasSession: !!session,
      userId: session?.user?.id || null,
      userEmail: session?.user?.email || null,
      error: sessionError?.message || null,
    };

    console.log('🔍 [Debug DB] Session check:', sessionCheck);

    // Test 3: Database connection (simple count query - doesn't need RLS)
    const { count, error: countError } = await supabase
      .from('user_profiles')
      .select('*', { count: 'exact', head: true });

    const dbConnectionCheck = {
      canConnect: !countError,
      error: countError?.message || null,
      totalProfiles: count,
    };

    console.log('🔍 [Debug DB] DB connection check:', dbConnectionCheck);

    // Test 4: User-specific query (if session exists)
    let userDataCheck = null;
    if (session?.user?.id) {
      const { data: profileData, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      userDataCheck = {
        hasProfile: !!profileData,
        profileError: profileError?.message || null,
        profileErrorCode: profileError?.code || null,
        profileData: profileData ? {
          userId: profileData.user_id,
          name: profileData.full_name,
          email: profileData.email,
        } : null,
      };

      console.log('🔍 [Debug DB] User data check:', userDataCheck);
    }

    // Test 5: Check if tables exist
    const tables = ['user_profiles', 'user_data'];
    const tableChecks: Record<string, any> = {};
    
    for (const table of tables) {
      const { error } = await supabase
        .from(table)
        .select('*')
        .limit(0);
      
      tableChecks[table] = {
        exists: !error,
        error: error?.message || null,
      };
    }

    console.log('🔍 [Debug DB] Table checks:', tableChecks);

    return NextResponse.json({
      status: 'success',
      timestamp: new Date().toISOString(),
      checks: {
        environment: envCheck,
        session: sessionCheck,
        database: dbConnectionCheck,
        userData: userDataCheck,
        tables: tableChecks,
      }
    });
  } catch (err) {
    console.error('❌ [Debug DB] Error:', err);
    return NextResponse.json({
      status: 'error',
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    }, { status: 500 });
  }
}

