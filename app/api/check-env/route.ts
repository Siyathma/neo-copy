import { NextResponse } from 'next/server';

/**
 * Debug endpoint to check if environment variables are properly configured
 * This is especially useful for AWS Amplify deployments
 * 
 * Access at: https://your-domain.com/api/check-env
 */
export async function GET() {
  try {
    // Check all critical environment variables
    const envCheck = {
      timestamp: new Date().toISOString(),
      hostname: process.env.VERCEL_URL || process.env.NEXT_PUBLIC_SITE_URL || 'unknown',
      nodeEnv: process.env.NODE_ENV,
      
      // Client-side variables (must start with NEXT_PUBLIC_)
      clientVars: {
        NEXT_PUBLIC_SUPABASE_URL: {
          exists: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
          value: process.env.NEXT_PUBLIC_SUPABASE_URL 
            ? process.env.NEXT_PUBLIC_SUPABASE_URL.substring(0, 30) + '...' 
            : 'MISSING',
          length: process.env.NEXT_PUBLIC_SUPABASE_URL?.length || 0,
        },
        NEXT_PUBLIC_SUPABASE_ANON_KEY: {
          exists: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY 
            ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.substring(0, 30) + '...' 
            : 'MISSING',
          length: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length || 0,
        },
        NEXT_PUBLIC_SITE_URL: {
          exists: !!process.env.NEXT_PUBLIC_SITE_URL,
          value: process.env.NEXT_PUBLIC_SITE_URL || 'MISSING',
        },
      },
      
      // Server-side variables
      serverVars: {
        SUPABASE_SERVICE_ROLE_KEY: {
          exists: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
          value: process.env.SUPABASE_SERVICE_ROLE_KEY 
            ? process.env.SUPABASE_SERVICE_ROLE_KEY.substring(0, 30) + '...' 
            : 'MISSING',
          length: process.env.SUPABASE_SERVICE_ROLE_KEY?.length || 0,
        },
      },
      
      // Overall status
      status: {
        allClientVarsSet: !!(
          process.env.NEXT_PUBLIC_SUPABASE_URL && 
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ),
        allServerVarsSet: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        readyForProduction: !!(
          process.env.NEXT_PUBLIC_SUPABASE_URL && 
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && 
          process.env.SUPABASE_SERVICE_ROLE_KEY
        ),
      },
    };

    // Determine if there are critical issues
    const hasCriticalIssues = !envCheck.status.allClientVarsSet;

    if (hasCriticalIssues) {
      return NextResponse.json({
        success: false,
        error: 'Missing critical environment variables',
        details: envCheck,
        instructions: {
          title: 'AWS Amplify Configuration Required',
          steps: [
            '1. Go to AWS Amplify Console (https://console.aws.amazon.com/amplify/)',
            '2. Select your application',
            '3. Navigate to: App settings → Environment variables',
            '4. Click "Manage variables"',
            '5. Add the following variables:',
            '   - NEXT_PUBLIC_SUPABASE_URL (from Supabase Dashboard → Settings → API)',
            '   - NEXT_PUBLIC_SUPABASE_ANON_KEY (from Supabase Dashboard → Settings → API)',
            '   - SUPABASE_SERVICE_ROLE_KEY (from Supabase Dashboard → Settings → API)',
            '   - NEXT_PUBLIC_SITE_URL (your AWS Amplify domain)',
            '6. Click "Save"',
            '7. Redeploy your application',
            '8. Wait for deployment to complete (~5-10 minutes)',
            '9. Visit this endpoint again to verify: /api/check-env',
          ],
        },
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'All environment variables are properly configured',
      details: envCheck,
    });

  } catch (error) {
    console.error('❌ [check-env] Error checking environment variables:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to check environment variables',
      details: error instanceof Error ? error.message : String(error),
    }, { status: 500 });
  }
}

