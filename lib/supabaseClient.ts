// /lib/supabaseClient.ts
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
 
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      storageKey: 'supabase.auth.token',
      debug: true,  // Enable debug logging
    }
  }
);

// Add session recovery helper
export async function recoverSession() {
  console.log("🔄 [Session Recovery] Attempting to recover session...");
  
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    console.log("🔍 [Session Recovery] Result:", {
      hasSession: !!session,
      userId: session?.user?.id,
      expiresAt: session?.expires_at,
      error: error?.message,
    });
    
    if (session) {
      // Refresh the session to ensure it's valid
      const { data: { session: refreshedSession }, error: refreshError } = await supabase.auth.refreshSession();
      
      console.log("🔍 [Session Recovery] Refresh result:", {
        refreshed: !!refreshedSession,
        error: refreshError?.message,
      });
      
      return refreshedSession;
    }
    
    return null;
  } catch (err) {
    console.error("❌ [Session Recovery] Error:", err);
    return null;
  }
}
