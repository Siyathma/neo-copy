/**
 * Robust user data ensuring with proper chain waiting
 * Handles: session → user_profiles → user_data in that exact order
 */

import { supabase } from "@/lib/supabaseClient";
import { sleep, backoff } from "./wait";

export type EnsureResult = {
  uid: string;
  userDataExists: boolean;
  profileExists: boolean;
};

/**
 * Wait for the complete user chain to be ready: session → user_profiles → user_data
 * This handles the race condition where frontend tries to access user_data before
 * the database triggers have finished creating user_profiles and user_data
 */
export async function waitForReadyUser(timeoutMs = 10000): Promise<EnsureResult> {
  const t0 = Date.now();
  console.log("🔄 [waitForReadyUser] Starting, timeout:", timeoutMs, "ms");
  
  // A) Wait for a real session
  let uid: string | null = null;
  for (const ms of backoff()) {
    const { data: { session } } = await supabase.auth.getSession();
    uid = session?.user?.id ?? null;
    if (uid) {
      console.log("✅ [waitForReadyUser] Session found:", uid, "in", Date.now() - t0, "ms");
      break;
    }
    if (Date.now() - t0 > timeoutMs) {
      console.error("❌ [waitForReadyUser] Timeout waiting for session after", timeoutMs, "ms");
      throw new Error('Timeout waiting for session');
    }
    await sleep(ms);
  }
  if (!uid) throw new Error('No session/uid');

  // B) Wait for user_profiles row (don't create here; just wait)
  let profileExists = false;
  for (const ms of backoff()) {
    const { data, error, status } = await supabase
      .from('user_profiles')
      .select('id')
      .eq('user_id', uid) // Fixed: Changed to user_id
      .maybeSingle();
    
    if (status === 200 && data?.id) { 
      profileExists = true; 
      console.log("✅ [waitForReadyUser] User profile found:", uid);
      break; 
    }
    if (Date.now() - t0 > timeoutMs) {
      console.log("⚠️ [waitForReadyUser] Timeout waiting for user profile");
      break; // Stop waiting; we'll handle in UI or retry later
    }
    await sleep(ms);
  }

  // C) Ensure user_data row (only after profile is present)
  let userDataExists = false;
  if (profileExists) {
    // First, try to read it (trigger may have finished already)
    const first = await supabase
      .from('user_data')
      .select('id')
      .eq('id', uid)
      .maybeSingle();

    if (first.status === 200 && first.data?.id) {
      userDataExists = true;
      console.log("✅ [waitForReadyUser] User data found via trigger:", uid);
    } else {
      // Give trigger a short moment
      console.log("🔄 [waitForReadyUser] User data not found, waiting for trigger...");
      for (const ms of backoff(3)) {
        await sleep(ms);
        const again = await supabase
          .from('user_data')
          .select('id')
          .eq('id', uid)
          .maybeSingle();
        if (again.status === 200 && again.data?.id) { 
          userDataExists = true; 
          console.log("✅ [waitForReadyUser] User data found after waiting:", uid);
          break; 
        }
      }

      // Still missing? Create it client-side (RLS insert allows it).
      if (!userDataExists) {
        console.log("🔄 [waitForReadyUser] Creating user_data manually...");
        const up = await supabase.from('user_data').upsert({ id: uid }, { onConflict: 'id' });
        if (!up.error) {
          const refetch = await supabase.from('user_data').select('id').eq('id', uid).maybeSingle();
          userDataExists = refetch.status === 200 && !!refetch.data?.id;
          console.log("✅ [waitForReadyUser] User data created manually:", userDataExists);
        }
      }
    }
  }

  return { uid, userDataExists, profileExists };
}
