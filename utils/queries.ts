import { supabase } from "@/lib/supabaseClient";
import { CONFIG, createTimeout, logWithContext } from "@/lib/config";

/**
 * Simple user data fetching - no complex waiting logic
 * After removing triggers, user_data should already exist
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
        error: error?.message,
        errorCode: error?.code,
        errorDetails: error?.details,
        errorHint: error?.hint,
      });
    } catch (timeoutError) {
      logWithContext('error', `[ensureUserDataAndGet] Query timeout after ${shortTimeout}ms`);
      logWithContext('error', "[ensureUserDataAndGet] Database query timed out - likely row doesn't exist");
      
      // Timeout means the row probably doesn't exist - try to create it
      console.log("🔄 [ensureUserDataAndGet] Attempting to create missing user_data row...");
      try {
        // Get current user info for profile creation
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!user || userError) {
          console.error("❌ [ensureUserDataAndGet] Cannot get user info:", userError);
          return { userData: null, ensured: false, reason: 'no-user' as const };
        }
        
        // CRITICAL: Create user_profiles first to satisfy FK constraint
        console.log("🔄 [ensureUserDataAndGet] Ensuring user_profiles exists first (timeout path)...");
        
        // Prepare profile data - omit age if not available to avoid constraint violation
        const profileData: any = {
          user_id: uid,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || user.user_metadata?.name || '',
          avatar: user.user_metadata?.avatar_url || user.user_metadata?.avatar || 'Avatar05.png',
          phone: user.user_metadata?.phone || '',
        };
        
        // Only add age if it's a valid number >= 5 (database constraint)
        if (user.user_metadata?.age && user.user_metadata.age >= 5) {
          profileData.age = user.user_metadata.age;
        }
        
        const { error: profileInsertError } = await supabase
          .from('user_profiles')
          .insert(profileData);
        
        // Ignore duplicate key error (23505) - profile might already exist
        if (profileInsertError && 'code' in profileInsertError && (profileInsertError as any).code !== '23505') {
          console.log("⚠️ [ensureUserDataAndGet] user_profiles insert issue:", profileInsertError);
          // Continue anyway - might exist but RLS blocked us
        } else {
          console.log("✅ [ensureUserDataAndGet] user_profiles ensured");
        }
        
        // Now create user_data (FK constraint satisfied)
        const { data: newData, error: insertError } = await supabase
          .from('user_data')
          .insert({
            id: uid,
            current_mission: 0,
            xp: 0,
            total_time_spent: 0,
            k_level: 0
          })
          .select()
          .maybeSingle();
        
        if (newData && !insertError) {
          console.log("✅ [ensureUserDataAndGet] Created missing user_data row:", newData);
          return { userData: newData, ensured: true, reason: 'created' as const };
        } else {
          console.error("❌ [ensureUserDataAndGet] Failed to create user_data:", insertError);
          return { userData: null, ensured: false, reason: 'create-failed' as const };
        }
      } catch (createError) {
        console.error("❌ [ensureUserDataAndGet] Exception creating user_data:", createError);
        return { userData: null, ensured: false, reason: 'create-error' as const };
      }
    }

    if (error && error.code === 'PGRST116') {
      // No data exists (or RLS is blocking us) - try to create with client-side client first
      console.warn("⚠️ [ensureUserDataAndGet] No user_data found (PGRST116) - attempting to create with client-side client");
      
      try {
        // Get current user info
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!user || userError) {
          console.error("❌ [ensureUserDataAndGet] Cannot get user info:", userError);
          return { userData: null, ensured: false, reason: 'no-user' as const };
        }
        
        // First, ensure user_profiles exists
        console.log("🔄 [ensureUserDataAndGet] Ensuring user_profiles exists...");
        const profileData: any = {
          user_id: uid,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || user.user_metadata?.name || '',
          avatar: user.user_metadata?.avatar_url || user.user_metadata?.avatar || 'Avatar05.png',
          phone: user.user_metadata?.phone || '',
        };
        
        // Only add age if >= 5
        if (user.user_metadata?.age && user.user_metadata.age >= 5) {
          profileData.age = user.user_metadata.age;
        }
        
        const { error: profileError } = await supabase
          .from('user_profiles')
          .insert(profileData);
        
        if (profileError && profileError.code !== '23505') {
          console.warn("⚠️ [ensureUserDataAndGet] Profile insert error (may already exist):", profileError);
        } else {
          console.log("✅ [ensureUserDataAndGet] Profile ensured");
        }
        
        // Now try to create user_data
        console.log("🔄 [ensureUserDataAndGet] Creating user_data...");
        const { error: insertError } = await supabase
          .from('user_data')
          .insert({
            id: uid,
            current_mission: 0,
            xp: 0,
            total_time_spent: 0,
            k_level: 0
          });
        
        if (insertError && insertError.code !== '23505') {
          console.error("❌ [ensureUserDataAndGet] Failed to create user_data:", insertError);
          // If insert fails, try to fetch existing data
          console.log("🔄 [ensureUserDataAndGet] Insert failed, trying to fetch existing data...");
          const { data: existingData, error: fetchError } = await supabase
            .from('user_data')
            .select('*')
            .eq('id', uid)
            .maybeSingle();
          
          if (fetchError) {
            console.error("❌ [ensureUserDataAndGet] Failed to fetch existing data:", fetchError);
            return { userData: null, ensured: false, reason: 'fetch-failed' as const };
          }
          
          if (existingData) {
            console.log("✅ [ensureUserDataAndGet] Found existing user_data:", existingData);
            return { userData: existingData, ensured: true, reason: 'found-existing' as const };
          } else {
            return { userData: null, ensured: false, reason: 'no-data' as const };
          }
        } else {
          console.log("✅ [ensureUserDataAndGet] user_data created successfully");
        }
        
        // Fetch the newly created data
        const { data: newData, error: newFetchError } = await supabase
          .from('user_data')
          .select('*')
          .eq('id', uid)
          .maybeSingle();
        
        if (newFetchError) {
          console.error("❌ [ensureUserDataAndGet] Failed to fetch newly created data:", newFetchError);
          return { userData: null, ensured: false, reason: 'fetch-new-failed' as const };
        }
        
        if (newData) {
          console.log("✅ [ensureUserDataAndGet] Successfully created and fetched user_data:", newData);
          return { userData: newData, ensured: true, reason: 'created' as const };
        } else {
          console.error("❌ [ensureUserDataAndGet] No data found after creation");
          return { userData: null, ensured: false, reason: 'no-data-after-create' as const };
        }
        
      } catch (createError) {
        console.error("❌ [ensureUserDataAndGet] Exception creating user_data:", createError);
        return { userData: null, ensured: false, reason: 'create-error' as const };
      }
    }

    if (error) {
      console.error("❌ [ensureUserDataAndGet] Query error:", error);
      return { userData: null, ensured: false, reason: 'query-error' as const };
    }

    console.log("✅ [ensureUserDataAndGet] Found user_data:", data);
    return { userData: data, ensured: true, reason: 'found' as const };
    
  } catch (error) {
    console.error("❌ [ensureUserDataAndGet] Unexpected error:", error);
    return { userData: null, ensured: false, reason: 'error' as const };
  }
}

export type MissionMeta = {
  mission_uid: string;
  order_no: number;
  title?: string | null;
  description?: string | null;
  json_bucket: string;       // missions-json
  object_path: string;       // 1.json
  assets_bucket?: string | null;  // missions-assets
  assets_prefix?: string | null;  // M01/
};

function explainError(where: string, err: any) {
  try {
    if (err instanceof Error) {
      console.error(`${where} error:`, err.message || err);
    } else {
      console.error(`${where} error:`, JSON.stringify(err));
    }
  } catch {
    console.error(`${where} error:`, err);
  }
}

export async function getAllMissionsMeta(): Promise<MissionMeta[]> {
  try {
    console.log("🔄 [getAllMissionsMeta] Fetching all missions from database...");
    const { data, error } = await supabase
      .from("missions")
      .select("mission_uid, order_no, title, description, json_bucket, object_path, assets_bucket, assets_prefix")
      .order("order_no", { ascending: true });
    
    if (error) {
      console.error("❌ [getAllMissionsMeta] Query error:", {
        message: error.message,
        code: error.code,
        details: error.details,
      });
      throw error;
    }
    
    const rows = (data ?? []) as MissionMeta[];
    console.log("✅ [getAllMissionsMeta] Successfully fetched", rows.length, "missions");
    console.debug("[getAllMissionsMeta] Mission data:", rows);
    return rows;
  } catch (e) {
    console.error("❌ [getAllMissionsMeta] Failed to fetch missions");
    explainError("getAllMissionsMeta", e);
    return [];
  }
}

export async function getMissionMeta(uid: string): Promise<MissionMeta | null> {
  try {
    console.log(`🔄 [getMissionMeta] Fetching mission metadata for: ${uid}`);
    const { data, error } = await supabase
      .from("missions")
      .select("mission_uid, order_no, title, description, json_bucket, object_path, assets_bucket, assets_prefix")
      .eq("mission_uid", uid)
      .maybeSingle();
    
    if (error) {
      console.error(`❌ [getMissionMeta] Query error for mission ${uid}:`, {
        message: error.message,
        code: error.code,
      });
      throw error;
    }
    
    if (data) {
      console.log(`✅ [getMissionMeta] Found mission ${uid}:`, data.title);
    } else {
      console.warn(`⚠️ [getMissionMeta] No mission found with uid: ${uid}`);
    }
    
    return (data as MissionMeta) ?? null;
  } catch (e) {
    console.error(`❌ [getMissionMeta] Failed to fetch mission ${uid}`);
    explainError("getMissionMeta", e);
    return null;
  }
}

export function publicUrl(bucket: string, path: string) {
  const clean = path.replace(/^\/+/, "");
  const { data } = supabase.storage.from(bucket).getPublicUrl(clean);
  return data.publicUrl;
}

export async function getMissionJsonPublic(bucket: string, path: string) {
  try {
    const clean = path.replace(/^\/+/, "");
    const url = publicUrl(bucket, clean);
    console.log(`🔄 [getMissionJsonPublic] Fetching mission JSON from: ${bucket}/${clean}`);
    console.debug("[getMissionJsonPublic] Full URL:", url);
    
    // Use force-cache for better performance - mission JSONs rarely change
    const res = await fetch(url, { cache: "force-cache" });
    
    console.log(`🔍 [getMissionJsonPublic] Fetch response:`, {
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
    });
    
    if (!res.ok) {
      const msg = await res.text().catch(() => "");
      console.error(`❌ [getMissionJsonPublic] Fetch failed (${res.status}):`, msg || res.statusText);
      throw new Error(`JSON fetch failed ${res.status}: ${msg || res.statusText}`);
    }
    
    const jsonData = await res.json();
    console.log(`✅ [getMissionJsonPublic] Successfully loaded mission JSON from ${bucket}/${clean}`);
    return jsonData;
  } catch (e) {
    console.error(`❌ [getMissionJsonPublic] Failed to load mission JSON from ${bucket}/${path}`);
    explainError("getMissionJsonPublic", e);
    throw e;
  }
}

/** ---------- USER DASHBOARD QUERIES ---------- **/
export async function getUserData(userId: string) {
  console.log(`🔄 [getUserData] Fetching user data for: ${userId}`);
  
  const { data, error } = await supabase
    .from('user_data')
    .select('current_mission, xp, k_level, total_time_spent')
    .eq('id', userId)
    .maybeSingle();
  
  if (error) {
    console.error(`❌ [getUserData] Query error for user ${userId}:`, {
      message: error.message,
      code: error.code,
      details: error.details,
    });
    throw error;
  }
  
  console.log(`✅ [getUserData] Successfully fetched data for user ${userId}:`, data);
  return data;
}

/**
 * Robust progress update function that handles the "update affects 0 rows" issue
 */
export async function updateUserProgress(partial: {
  current_mission?: number;
  xp?: number;
  total_time_spent?: number;
  k_level?: number;
}) {
  const { data: { session } } = await supabase.auth.getSession();
  const uid = session?.user?.id;
  if (!uid) throw new Error('No session');

  console.log("🔄 [updateUserProgress] Attempting to update progress:", partial);

  // Try to update
  let { data, error, status } = await supabase
    .from('user_data')
    .update(partial)
    .eq('id', uid)
    .select()
    .maybeSingle();

  const noRow =
    status === 404 || status === 406 ||
    (error && (error.code === 'PGRST116' || error.message?.includes('No rows')));

  if (noRow) {
    console.log("🔄 [updateUserProgress] Update failed (no row), ensuring existence chain...");
    // Ensure existence chain
    await ensureUserDataAndGet();
    // Retry once
    const retry = await supabase
      .from('user_data')
      .update(partial)
      .eq('id', uid)
      .select()
      .maybeSingle();
    data = retry.data;
    error = retry.error;
    status = retry.status;
  }
  
  if (error) {
    console.error("❌ [updateUserProgress] Final update error:", error);
    throw error;
  }
  
  console.log("✅ [updateUserProgress] Successfully updated:", data);
  return data!;
}

export async function updateUserXP(userId: string, missionId: string, xpToAdd: number) {
  try {
    console.log(`🎯 [updateUserXP] User ${userId} attempting to complete mission ${missionId}`);
    
    // Check if mission already completed
    const alreadyCompleted = await isMissionAlreadyCompleted(userId, missionId);
    if (alreadyCompleted) {
      console.log(`🎯 [updateUserXP] Mission ${missionId} already completed, ignoring duplicate completion`);
      return { 
        success: false, 
        message: `Mission ${missionId} already completed`,
        xpAdded: 0,
        missionProgress: 0
      };
    }
    
    // Mark mission as completed (this is now just logging)
    await markMissionAsCompleted(userId, missionId);
    console.log(`🎯 [updateUserXP] Mission ${missionId} marked as completed`);
    
    // Ensure user data exists and get it
    const { userData } = await ensureUserDataAndGet();
    if (!userData) {
      throw new Error("Failed to ensure user data exists");
    }

    // Calculate new values
    const newXP = (userData.xp || 0) + xpToAdd;
    // Handle different mission ID formats (e.g., "01", "1", "M1")
    let missionNumber: number;
    if (missionId.startsWith('M')) {
      missionNumber = parseInt(missionId.substring(1));
    } else {
      missionNumber = parseInt(missionId);
    }
    const currentMission = userData.current_mission || 0;
    
    // Validate mission completion order - only allow completing the next mission in sequence
    console.log(`🎯 [updateUserXP] Mission validation: missionId=${missionId}, missionNumber=${missionNumber}, currentMission=${currentMission}, expected=${currentMission + 1}`);
    if (missionNumber !== (currentMission + 1)) {
      console.warn(`🎯 [updateUserXP] Mission ${missionId} is not the next mission in sequence (current: ${currentMission}, attempting: ${missionNumber})`);
      return { 
        success: false, 
        message: `Mission ${missionId} is not the next mission in sequence`,
        xpAdded: 0,
        missionProgress: currentMission
      };
    }
    
    // Update current_mission to the mission that was just completed
    let newCurrentMission = missionNumber;
    
    console.log(`🎯 [updateUserXP] Mission ${missionId} completed. Updating current_mission from ${currentMission} to ${newCurrentMission}`);

    console.log(`Updating user ${userId}: XP ${userData.xp || 0} + ${xpToAdd} = ${newXP}, Mission ${currentMission} → ${newCurrentMission}`);

    // Use the robust update function
    const updatedData = await updateUserProgress({
      xp: newXP,
      current_mission: newCurrentMission
    });
    
    console.log("Successfully updated user XP:", updatedData);
    return { 
      success: true, 
      message: `Mission ${missionId} completed successfully`,
      xpAdded: xpToAdd,
      missionProgress: newCurrentMission
    };
  } catch (e) {
    console.error("Error in updateUserXP:", e);
    throw e;
  }
}

export async function getUserProgress(userId: string) {
  try {
    console.log(`🔄 [getUserProgress] Fetching progress for user: ${userId}`);
    
    const { data, error } = await supabase
      .from('user_data')
      .select('current_mission, xp, k_level, total_time_spent')
      .eq('id', userId)
      .maybeSingle();
    
    if (error) {
      console.error(`❌ [getUserProgress] Query error:`, {
        userId,
        message: error.message,
        code: error.code,
      });
      
      if (error.code === 'PGRST116') {
        // User not found - try to ensure it exists
        console.log(`🔄 [getUserProgress] User data not found for ${userId}, attempting to ensure it exists...`);
        const { userData } = await ensureUserDataAndGet();
        console.log(`✅ [getUserProgress] Ensured user data:`, userData);
        return userData;
      }
      throw error;
    }
    
    console.log(`✅ [getUserProgress] Successfully fetched progress:`, data);
    return data;
  } catch (e) {
    console.error("❌ [getUserProgress] Unexpected error:", e);
    return null;
  }
}

export async function isMissionUnlocked(userId: string, missionId: string): Promise<boolean> {
  try {
    console.log(`🔄 [isMissionUnlocked] Checking if mission ${missionId} is unlocked for user ${userId}`);
    
    const userData = await getUserProgress(userId);
    const missionNumber = parseInt(missionId);
    
    // If user has no data, they're a new user - only mission 1 is unlocked
    if (!userData) {
      console.log(`🔍 [isMissionUnlocked] No user data, mission 1 unlocked: ${missionNumber === 1}`);
      return missionNumber === 1;
    }
    
    const currentMission = userData?.current_mission || 0;
    console.log(`🔍 [isMissionUnlocked] User progress - Current mission: ${currentMission}, Checking: ${missionNumber}`);
    
    // Mission 1 is always unlocked
    if (missionNumber === 1) {
      console.log(`✅ [isMissionUnlocked] Mission 1 always unlocked`);
      return true;
    }
    
    // A mission is unlocked if:
    // 1. It's the next mission after the current one (currentMission + 1)
    // 2. OR it's a mission that has already been completed (missionNumber <= currentMission)
    // This allows users to replay completed missions for practice
    const isUnlocked = missionNumber <= (currentMission + 1);
    console.log(`${isUnlocked ? '✅' : '❌'} [isMissionUnlocked] Mission ${missionId} unlocked: ${isUnlocked} (${missionNumber} <= ${currentMission + 1})`);
    
    return isUnlocked;
  } catch (e) {
    console.error("❌ [isMissionUnlocked] Error checking mission unlock status:", e);
    // Default to only mission 1 unlocked if there's an error
    return parseInt(missionId) === 1;
  }
}

export async function getUserBadges(userId: string) {
  console.log(`🔄 [getUserBadges] Fetching badges for user: ${userId}`);
  
  const { data, error } = await supabase
    .from('v_user_badges')
    .select('badge_id,badge_name,earned_at,resource_name')
    .eq('user_id', userId)
    .order('earned_at', { ascending: false });
  
  if (error) {
    console.error(`❌ [getUserBadges] Query error:`, {
      userId,
      message: error.message,
      code: error.code,
    });
    throw error;
  }
  
  const badges = (data ?? []).map(row => ({
    src: row.resource_name ?? '/badge-placeholder.png',
    alt: row.badge_name,
    earned: true
  }));
  
  console.log(`✅ [getUserBadges] Fetched ${badges.length} badges for user ${userId}`);
  return badges;
}

export async function getNextMissionLabel(currentMission: number) {
  const next = (currentMission ?? 0) + 1;
  console.log(`🔄 [getNextMissionLabel] Getting label for next mission after ${currentMission}`);
  
  const { data, error } = await supabase
    .from('missions')
    .select('mission_uid, title')
    .eq('mission_uid', next.toString().padStart(2, '0'))
    .maybeSingle();
  
  if (error) {
    console.error(`❌ [getNextMissionLabel] Query error:`, error.message);
    throw error;
  }
  
  const label = data ? `Mission ${data.mission_uid}` : `Mission ${next.toString().padStart(2, '0')}`;
  console.log(`✅ [getNextMissionLabel] Next mission label: ${label}`);
  
  return label;
}

export async function isMissionAlreadyCompleted(userId: string, missionId: string): Promise<boolean> {
  console.log(`🎯 [isMissionAlreadyCompleted] Called with userId: ${userId}, missionId: ${missionId}`);
  try {
    const userData = await getUserProgress(userId);
    console.log(`🎯 [isMissionAlreadyCompleted] User data retrieved:`, userData);
    if (!userData) {
      console.log(`🎯 [isMissionAlreadyCompleted] No user data found, returning false`);
      return false; // New user, no missions completed
    }
    
    // Handle different mission ID formats (e.g., "01", "1", "M1")
    let missionNumber: number;
    if (missionId.startsWith('M')) {
      missionNumber = parseInt(missionId.substring(1));
    } else {
      missionNumber = parseInt(missionId);
    }
    
    const currentMission = userData.current_mission || 0;
    
    console.log(`🎯 [isMissionAlreadyCompleted] Mission ${missionId} (parsed: ${missionNumber}) vs currentMission: ${currentMission}`);
    
    // A mission is completed if its number is less than or equal to current_mission
    // This means if current_mission = 2, then missions 1 and 2 are completed
    const isCompleted = missionNumber <= currentMission;
    console.log(`🎯 [isMissionAlreadyCompleted] Mission ${missionId} completed: ${isCompleted}`);
    
    return isCompleted;
  } catch (e) {
    console.error("Error checking mission completion status:", e);
    return false; // Default to not completed if there's an error
  }
}

export async function markMissionAsCompleted(userId: string, missionId: string): Promise<void> {
  try {
    console.log(`🎯 [markMissionAsCompleted] Marking mission ${missionId} as completed for user ${userId}`);
    
    // This function is now just a placeholder since we handle completion in updateUserXP
    // The actual database update happens when we update current_mission
    console.log(`Mission ${missionId} marked as completed for user ${userId}`);
  } catch (e) {
    console.error("Error marking mission as completed:", e);
    // Don't throw error - just log it and continue
  }
}

export async function getCompletedMissionsCount(userId: string): Promise<number> {
  try {
    console.log(`🔄 [getCompletedMissionsCount] Counting completed missions for user: ${userId}`);
    
    const userData = await getUserProgress(userId);
    if (!userData) {
      console.log(`🔍 [getCompletedMissionsCount] No user data, returning 0`);
      return 0; // New user, no missions completed
    }
    
    const count = userData.current_mission || 0;
    console.log(`✅ [getCompletedMissionsCount] User has completed ${count} missions`);
    
    // Return the current_mission number as the count of completed missions
    return count;
  } catch (e) {
    console.error("❌ [getCompletedMissionsCount] Error:", e);
    return 0;
  }
}

/**
 * Check if a mission is the last available mission
 * @param missionId - The mission ID to check
 * @returns Promise<boolean> - True if this is the last mission
 */
export async function isLastMission(missionId: string): Promise<boolean> {
  try {
    console.log(`🔄 [isLastMission] Checking if mission ${missionId} is the last mission`);
    
    // Get all available missions from the database
    const allMissions = await getAllMissionsMeta();
    
    if (allMissions.length === 0) {
      console.warn("⚠️ [isLastMission] No missions found in database");
      return false;
    }
    
    // Sort missions by order_no to get the last one
    const sortedMissions = allMissions.sort((a, b) => (a.order_no || 0) - (b.order_no || 0));
    const lastMission = sortedMissions[sortedMissions.length - 1];
    
    // Handle different mission ID formats
    let missionNumber: number;
    if (missionId.startsWith('M')) {
      missionNumber = parseInt(missionId.substring(1));
    } else {
      missionNumber = parseInt(missionId);
    }
    
    // Check if this mission matches the last mission's order_no
    const isLast = lastMission.order_no === missionNumber;
    
    console.log(`🎯 [isLastMission] Mission ${missionId} (order: ${missionNumber}) is last mission: ${isLast}`);
    console.log(`🎯 [isLastMission] Last mission in DB: ${lastMission.mission_uid} (order_no: ${lastMission.order_no})`);
    
    return isLast;
  } catch (e) {
    console.error("❌ [isLastMission] Error checking if mission is last:", e);
    return false; // Default to not last if there's an error
  }
}

/**
 * Get the next mission after the current one, or null if no next mission exists
 * @param currentMissionNumber - The current mission number
 * @returns Promise<string | null> - Next mission ID or null if no next mission
 */
export async function getNextMissionId(currentMissionNumber: number): Promise<string | null> {
  try {
    console.log(`🔄 [getNextMissionId] Finding next mission after mission ${currentMissionNumber}`);
    
    const allMissions = await getAllMissionsMeta();
    
    if (allMissions.length === 0) {
      console.warn(`⚠️ [getNextMissionId] No missions found in database`);
      return null;
    }
    
    // Sort missions by order_no
    const sortedMissions = allMissions.sort((a, b) => (a.order_no || 0) - (b.order_no || 0));
    
    // Find the next mission
    const nextMission = sortedMissions.find(mission => (mission.order_no || 0) === currentMissionNumber + 1);
    
    if (nextMission) {
      console.log(`✅ [getNextMissionId] Next mission: ${nextMission.mission_uid} (${nextMission.title})`);
      return nextMission.mission_uid;
    }
    
    console.log(`🔍 [getNextMissionId] No next mission found after ${currentMissionNumber}`);
    return null; // No next mission found
  } catch (e) {
    console.error("❌ [getNextMissionId] Error getting next mission ID:", e);
    return null;
  }
}