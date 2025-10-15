import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    console.log('[API ensureUserData] Starting request...');
    
    const body = await request.json();
    console.log('[API ensureUserData] Request body:', body);
    
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ 
        error: 'SUPABASE_SERVICE_ROLE_KEY is not set!'
      }, { status: 500 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );
    
    const { userId } = body;
    
    if (!userId) {
      return NextResponse.json({ error: 'userId required' }, { status: 400 });
    }

    // Test basic fetch
    const { data: userData, error: fetchError } = await supabaseAdmin
      .from('user_data')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (fetchError) {
      console.error('[API ensureUserData] Fetch error:', fetchError);
      return NextResponse.json({ error: 'Fetch failed', details: fetchError }, { status: 500 });
    }

    if (!userData) {
      // Create new user_data
      const { error: insertError } = await supabaseAdmin
        .from('user_data')
        .insert({
          id: userId,
          current_mission: 0,
          xp: 0,
          total_time_spent: 0,
          k_level: 0
        });

      if (insertError) {
        console.error('[API ensureUserData] Insert error:', insertError);
        return NextResponse.json({ error: 'Insert failed', details: insertError }, { status: 500 });
      }

      // Fetch the newly created data
      const { data: newUserData, error: newFetchError } = await supabaseAdmin
        .from('user_data')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (newFetchError || !newUserData) {
        return NextResponse.json({ error: 'Failed to fetch newly created data', details: newFetchError }, { status: 500 });
      }

      return NextResponse.json({ userData: newUserData, success: true, created: true });
    } else {
      return NextResponse.json({ userData, success: true, created: false });
    }

  } catch (error) {
    console.error('[API ensureUserData] Exception:', error);
    return NextResponse.json({ 
      error: 'Server error', 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}