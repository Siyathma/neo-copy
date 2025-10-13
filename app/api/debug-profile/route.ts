import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';

export async function GET(request: NextRequest) {
  try {
    // Get the session from the request
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'No authorization header' }, { status: 401 });
    }

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.log('🔍 Debug Profile - User ID:', user.id);

    // Get user profile data
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    console.log('🔍 Debug Profile - Profile data:', profile);
    console.log('🔍 Debug Profile - Profile error:', profileError);

    // Get user data
    const { data: userData, error: userDataError } = await supabase
      .from('user_data')
      .select('*')
      .eq('id', user.id)
      .single();

    console.log('🔍 Debug Profile - User data:', userData);
    console.log('🔍 Debug Profile - User data error:', userDataError);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        metadata: user.user_metadata,
        created_at: user.created_at
      },
      profile: profile || null,
      profileError: profileError?.message || null,
      userData: userData || null,
      userDataError: userDataError?.message || null
    });

  } catch (error) {
    console.error('❌ Debug Profile Error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}
