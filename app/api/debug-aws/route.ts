import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [Debug AWS] Starting AWS-specific debug check...');
    
    const results: any = {
      timestamp: new Date().toISOString(),
      environment: {},
      supabase: {},
      database: {},
      auth: {},
      recommendations: []
    };

    // 1. Environment Variables Check
    const envVars = {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      NODE_ENV: process.env.NODE_ENV,
    };

    results.environment = {
      hasAllRequired: Object.values(envVars).every(v => !!v),
      variables: Object.entries(envVars).map(([key, value]) => ({
        name: key,
        hasValue: !!value,
        valueLength: value?.length || 0,
        valuePreview: value ? `${value.substring(0, 20)}...` : 'MISSING'
      }))
    };

    if (!results.environment.hasAllRequired) {
      results.recommendations.push('❌ CRITICAL: Missing environment variables in AWS Amplify');
      results.recommendations.push('Go to AWS Amplify Console → App Settings → Environment Variables');
      results.recommendations.push('Add all required variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, etc.');
    }

    // 2. Supabase Client Test
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      results.supabase = {
        canCreateClient: true,
        sessionCheck: {
          hasSession: !!session,
          error: sessionError?.message || null
        }
      };
    } catch (supabaseError) {
      results.supabase = {
        canCreateClient: false,
        error: supabaseError instanceof Error ? supabaseError.message : String(supabaseError)
      };
      results.recommendations.push('❌ Supabase client creation failed - check environment variables');
    }

    // 3. Database Connection Test
    if (results.supabase.canCreateClient) {
      try {
        const { data, error } = await supabase
          .from('user_profiles')
          .select('count(*)', { count: 'exact', head: true });
        
        results.database = {
          canConnect: !error,
          error: error?.message || null,
          errorCode: error?.code || null
        };

        if (error) {
          results.recommendations.push(`❌ Database connection failed: ${error.message}`);
          if (error.code === 'PGRST301') {
            results.recommendations.push('This might be a Row Level Security (RLS) issue');
          }
        }
      } catch (dbError) {
        results.database = {
          canConnect: false,
          error: dbError instanceof Error ? dbError.message : String(dbError)
        };
        results.recommendations.push('❌ Database query failed - check Supabase connection');
      }
    }

    // 4. Auth Flow Test
    if (results.supabase.canCreateClient) {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        results.auth = {
          canGetUser: !userError,
          hasUser: !!user,
          error: userError?.message || null,
          userInfo: user ? {
            id: user.id,
            email: user.email,
            created_at: user.created_at
          } : null
        };
      } catch (authError) {
        results.auth = {
          canGetUser: false,
          error: authError instanceof Error ? authError.message : String(authError)
        };
      }
    }

    // 5. Add specific AWS recommendations
    if (results.environment.hasAllRequired && results.supabase.canCreateClient && results.database.canConnect) {
      results.recommendations.push('✅ Environment variables are configured correctly');
      results.recommendations.push('✅ Supabase client is working');
      results.recommendations.push('✅ Database connection is working');
      results.recommendations.push('🔍 Check browser console for client-side errors');
      results.recommendations.push('🔍 Verify user_profiles table has data');
    } else {
      results.recommendations.push('❌ Basic setup issues detected - fix environment variables first');
    }

    // 6. AWS-specific checks
    const userAgent = request.headers.get('user-agent') || '';
    const isAWS = userAgent.includes('aws') || request.url.includes('amazonaws.com');
    
    results.aws = {
      detected: isAWS,
      userAgent: userAgent.substring(0, 100) + '...',
      url: request.url
    };

    return NextResponse.json(results);

  } catch (err) {
    console.error('❌ [Debug AWS] Error:', err);
    return NextResponse.json({
      status: 'error',
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
      recommendations: [
        '❌ Debug endpoint failed - check server logs',
        '🔍 Verify environment variables are set',
        '🔍 Check Supabase project is active'
      ]
    }, { status: 500 });
  }
}
