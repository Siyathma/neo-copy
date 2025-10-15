import { supabase } from "@/lib/supabaseClient";
import { CONFIG, createTimeout, logWithContext } from "@/lib/config";

/**
 * Simple user data fetching with emergency fallback
 * This function handles the case where user_data doesn't exist
 */
export async function ensureUserDataAndGet(existingUid?: string) {
  try {
    console.log("🔄 [ensureUserDataAndGet] Starting...", existingUid ? `with provided uid: ${existingUid}` : "");
    
    let uid: string;
    
    // Get user ID
    if (existingUid) {
      uid = existingUid;
      console.log("✅ [ensureUserDataAndGet] Using provided uid:", uid);
    } else {
      const { data: { user }, error } = await supabase.auth.getUser();
      console.log("🔍 [ensureUserDataAndGet] getUser result:", {
        hasUser: !!user,
        userId: user?.id,
        error: error?.message,
      });
      
      if (error || !user) {
        console.log("❌ [ensureUserDataAndGet] No user found");
        return { userData: null, ensured: false, reason: 'no-session' as const };
      }
      uid = user.id;
      console.log("✅ [ensureUserDataAndGet] Got user ID:", uid);
    }

    // Simple query - user_data should exist after signup
    console.log("🔍 [ensureUserDataAndGet] Querying user_data table for uid:", uid);
    
    // Use a shorter timeout (10s) - if it takes longer, the row probably doesn't exist
    const shortTimeout = 10000; // 10 seconds max
    logWithContext('log', `[ensureUserDataAndGet] Using ${shortTimeout}ms timeout for query...`);
    
    const queryPromise = supabase
      .from('user_data')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    const timeoutPromise = createTimeout(shortTimeout, 'Query timeout');
    
    let data, error;
    try {
      const result = await Promise.race([queryPromise, timeoutPromise]) as any;
      data = result.data;
      error = result.error;
      
      console.log("🔍 [ensureUserDataAndGet] Query result:", {
        hasData: !!data,
        dataId: data?.id,
        error: error?.message,
        errorCode: error?.code,
        errorDetails: error?.details,
        errorHint: error?.hint,
      });
    } catch (timeoutError) {
      logWithContext('error', `[ensureUserDataAndGet] Query timeout after ${shortTimeout}ms`);
      logWithContext('error', "[ensureUserDataAndGet] Database query timed out - likely row doesn't exist");
      
      // EMERGENCY BYPASS: Return fallback data instead of trying to create
      console.log("🚨 [ensureUserDataAndGet] EMERGENCY BYPASS: Returning fallback data");
      return {
        id: uid,
        current_mission: 0,
        xp: 0,
        total_time_spent: 0,
        k_level: 0,
        missionProgress: 0,
        isNewUser: true
      };
    }

    // Check if we have data or if there's an error
    if (!data && !error) {
      console.log("⚠️ [ensureUserDataAndGet] No user_data found - this is expected for new users");
      
      // EMERGENCY: Try to create user_data directly
      console.log("🔧 [ensureUserDataAndGet] Attempting to create user_data...");
      
      try {
        const { error: insertError } = await supabase
          .from('user_data')
          .insert({
            id: uid,
            current_mission: 0,
            xp: 0,
            total_time_spent: 0,
            k_level: 0
          });
        
        if (insertError) {
          console.error("❌ [ensureUserDataAndGet] Failed to create user_data:", insertError);
          // Return fallback data anyway
          return {
            id: uid,
            current_mission: 0,
            xp: 0,
            total_time_spent: 0,
            k_level: 0,
            missionProgress: 0,
            isNewUser: true
          };
        } else {
          console.log("✅ [ensureUserDataAndGet] Successfully created user_data");
          // Return the newly created data
          return {
            id: uid,
            current_mission: 0,
            xp: 0,
            total_time_spent: 0,
            k_level: 0,
            missionProgress: 0,
            isNewUser: true
          };
        }
      } catch (createError) {
        console.error("❌ [ensureUserDataAndGet] Error creating user_data:", createError);
        // Return fallback data anyway
        return {
          id: uid,
          current_mission: 0,
          xp: 0,
          total_time_spent: 0,
          k_level: 0,
          missionProgress: 0,
          isNewUser: true
        };
      }
    }

    if (error) {
      console.error("❌ [ensureUserDataAndGet] Database error:", error);
      return { userData: null, ensured: false, reason: 'db-error' as const };
    }

    if (!data) {
      console.log("⚠️ [ensureUserDataAndGet] No data returned from query");
      return { userData: null, ensured: false, reason: 'no-data' as const };
    }

    console.log("✅ [ensureUserDataAndGet] Successfully retrieved user data");
    return {
      ...data,
      missionProgress: data.current_mission || 0,
      isNewUser: false
    };

  } catch (err) {
    console.error("❌ [ensureUserDataAndGet] Unexpected error:", err);
    return { userData: null, ensured: false, reason: 'unexpected-error' as const };
  }
}

/**
 * Get user profile data
 */
export async function getUserProfile(uid: string) {
  try {
    console.log("🔍 [getUserProfile] Fetching profile for:", uid);
    
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', uid)
      .single();
    
    if (error) {
      console.error("❌ [getUserProfile] Error:", error);
      return null;
    }
    
    console.log("✅ [getUserProfile] Profile found:", data);
    return data;
  } catch (err) {
    console.error("❌ [getUserProfile] Unexpected error:", err);
    return null;
  }
}

/**
 * Update user mission progress
 */
export async function updateMissionProgress(uid: string, missionId: number) {
  try {
    console.log("🔄 [updateMissionProgress] Updating mission:", missionId, "for user:", uid);
    
    const { error } = await supabase
      .from('user_data')
      .update({ current_mission: missionId })
      .eq('id', uid);
    
    if (error) {
      console.error("❌ [updateMissionProgress] Error:", error);
      return false;
    }
    
    console.log("✅ [updateMissionProgress] Success");
    return true;
  } catch (err) {
    console.error("❌ [updateMissionProgress] Unexpected error:", err);
    return false;
  }
}

/**
 * Update user XP
 */
export async function updateUserXP(uid: string, xpGained: number) {
  try {
    console.log("🔄 [updateUserXP] Adding XP:", xpGained, "for user:", uid);
    
    const { error } = await supabase
      .from('user_data')
      .update({ xp: xpGained })
      .eq('id', uid);
    
    if (error) {
      console.error("❌ [updateUserXP] Error:", error);
      return false;
    }
    
    console.log("✅ [updateUserXP] Success");
    return true;
  } catch (err) {
    console.error("❌ [updateUserXP] Unexpected error:", err);
    return false;
  }
}

/**
 * Get user progress data
 */
export async function getUserProgress(uid: string) {
  try {
    console.log("🔍 [getUserProgress] Fetching progress for:", uid);
    
    const { data, error } = await supabase
      .from('user_data')
      .select('current_mission, xp, total_time_spent, k_level')
      .eq('id', uid)
      .single();
    
    if (error) {
      console.error("❌ [getUserProgress] Error:", error);
      return {
        current_mission: 0,
        xp: 0,
        total_time_spent: 0,
        k_level: 0,
        missionProgress: 0
      };
    }
    
    console.log("✅ [getUserProgress] Progress found:", data);
    return {
      ...data,
      missionProgress: data.current_mission || 0
    };
  } catch (err) {
    console.error("❌ [getUserProgress] Unexpected error:", err);
    return {
      current_mission: 0,
      xp: 0,
      total_time_spent: 0,
      k_level: 0,
      missionProgress: 0
    };
  }
}

/**
 * Emergency function to create user data when everything else fails
 */
export async function createEmergencyUserData(uid: string, email: string, name: string) {
  try {
    console.log("🚨 [createEmergencyUserData] Creating emergency user data for:", uid);
    
    // Try to create user_profiles first
    const { error: profileError } = await supabase
      .from('user_profiles')
      .insert({
        user_id: uid,
        email: email,
        full_name: name,
        avatar: 'Avatar05.png',
        phone: '',
        age: null
      });
    
    if (profileError && profileError.code !== '23505') {
      console.log("⚠️ [createEmergencyUserData] Profile creation warning:", profileError.message);
    } else {
      console.log("✅ [createEmergencyUserData] Profile created/ensured");
    }
    
    // Try to create user_data
    const { error: dataError } = await supabase
      .from('user_data')
      .insert({
        id: uid,
        current_mission: 0,
        xp: 0,
        total_time_spent: 0,
        k_level: 0
      });
    
    if (dataError && dataError.code !== '23505') {
      console.log("⚠️ [createEmergencyUserData] Data creation warning:", dataError.message);
      return false;
    } else {
      console.log("✅ [createEmergencyUserData] User data created successfully");
      return true;
    }
    
  } catch (err) {
    console.error("❌ [createEmergencyUserData] Error:", err);
    return false;
  }
}