import { supabase } from "@/lib/supabaseClient";
import { waitForReadyUser } from "./ensure";

/**
 * Ensure user_data row exists and fetch it
 * Fast path: Try direct fetch first, only use robust chain waiting if needed
 */
export async function ensureUserDataAndGet(existingUid?: string) {
  try {
    console.log("🔄 [ensureUserDataAndGet] Step 1: Starting...", existingUid ? `with provided uid: ${existingUid}` : "");
    
    let uid: string;
    
    // If uid is provided (from SIGNED_IN event), skip getSession call
    if (existingUid) {
      uid = existingUid;
      console.log("✅ [ensureUserDataAndGet] Step 2: Using provided uid:", uid);
    } else {
      // Fast path: Try to get session and data directly (no waiting)
      console.log("🔄 [ensureUserDataAndGet] Step 2: Getting session...");
      
      // Add timeout to getSession call (Supabase can hang in production)
      const sessionPromise = supabase.auth.getSession();
      const sessionTimeout = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('getSession timeout')), 60000)
      );
      
      let session;
      try {
        const result = await Promise.race([sessionPromise, sessionTimeout]) as any;
        session = result.data?.session;
      } catch (sessionErr) {
        console.error("❌ [ensureUserDataAndGet] Step 2 TIMEOUT: getSession took > 60s - Production Supabase issue!");
        console.error("This indicates a network/Supabase connectivity problem");
        return { userData: null, ensured: false, reason: 'session-timeout' as const };
      }
      
      if (!session?.user?.id) {
        console.log("❌ [ensureUserDataAndGet] Step 2 FAILED: No session found");
        return { userData: null, ensured: false, reason: 'no-session' as const };
      }

      uid = session.user.id;
      console.log("✅ [ensureUserDataAndGet] Step 2 SUCCESS: Session found for user:", uid);
    }

    // Fast path: Try to fetch user_data directly (most common case for existing users)
    console.log("🔄 [ensureUserDataAndGet] Step 3: Fetching user_data from database...");
    
    // Use a shorter timeout with Promise.race for faster feedback
    const queryPromise = supabase
      .from('user_data')
      .select('current_mission,xp,total_time_spent')
      .eq('id', uid)
      .maybeSingle();
    
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Query timeout after 10s')), 10000)
    );
    
    let data, error, status;
    try {
      console.time("[ensureUserDataAndGet] Step 3 query");
      const result = await Promise.race([queryPromise, timeoutPromise]) as any;
      console.timeEnd("[ensureUserDataAndGet] Step 3 query");
      
      data = result.data;
      error = result.error;
      status = result.status;
      console.log("🔄 [ensureUserDataAndGet] Step 3 RESULT: status=", status, "hasData=", !!data, "error=", error);
    } catch (queryErr: any) {
      console.timeEnd("[ensureUserDataAndGet] Step 3 query");
      console.error("❌ [ensureUserDataAndGet] Step 3 ERROR/TIMEOUT:", queryErr.message);
      console.warn("⚠️ Database query failed or timed out - returning fallback data");
      
      // Return fallback immediately to let user continue
      return { 
        userData: { 
          id: uid, 
          current_mission: 0, 
          xp: 0, 
          total_time_spent: 0, 
          k_level: 0 
        }, 
        ensured: false, 
        reason: 'timeout' as const 
      };
    }

    if (status === 200 && data) {
      // ✅ Success - data exists, no waiting needed
      console.log("✅ [ensureUserDataAndGet] Step 3 SUCCESS: User data found immediately:", data);
      return { userData: data, ensured: true, reason: 'already' as const };
    }

    // Slow path: Data doesn't exist, use robust chain waiting (for new signups)
    console.log("🔄 [ensureUserDataAndGet] Data not found (but query succeeded with no data), using robust ensure...");
    
    let ensureResult;
    try {
      // Add timeout wrapper to prevent infinite waiting
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('waitForReadyUser timeout')), 60000)
      );
      ensureResult = await Promise.race([
        waitForReadyUser(),
        timeoutPromise
      ]) as any;
    } catch (timeoutError) {
      console.error("❌ [ensureUserDataAndGet] Timeout waiting for user to be ready:", timeoutError);
      console.warn("⚠️ Database is too slow. Using fallback data to let user in.");
      // Return fallback data instead of null to keep user logged in
      return { 
        userData: { 
          id: uid, 
          current_mission: 0, 
          xp: 0, 
          total_time_spent: 0, 
          k_level: 0 
        }, 
        ensured: false, 
        reason: 'timeout' as const 
      };
    }

    const { uid: ensuredUid, userDataExists, profileExists } = ensureResult;

    if (!profileExists) {
      console.error("❌ [ensureUserDataAndGet] User profile not found after waiting");
      return { userData: null, ensured: false, reason: 'profile-missing' as const };
    }

    // Fetch again after ensuring
    const retry = await supabase
      .from('user_data')
      .select('current_mission,xp,total_time_spent')
      .eq('id', ensuredUid)
      .maybeSingle();

    if (retry.status === 200 && retry.data) {
      const reason = userDataExists ? 'already' : 'created';
      console.log(`✅ [ensureUserDataAndGet] User data ready (${reason})`);
      return { userData: retry.data, ensured: true, reason };
    }

    // Last resort
    console.log("⚠️ [ensureUserDataAndGet] Fallback to default structure");
    return { 
      userData: { 
        id: uid, 
        current_mission: 0, 
        xp: 0, 
        total_time_spent: 0, 
        k_level: 0 
      }, 
      ensured: false, 
      reason: 'fallback' as const 
    };
  } catch (error) {
    console.error("❌ [ensureUserDataAndGet] Error:", error);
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
    const { data, error } = await supabase
      .from("missions")
      .select("mission_uid, order_no, title, description, json_bucket, object_path, assets_bucket, assets_prefix")
      .order("order_no", { ascending: true });
    
    if (error) throw error;
    
    const rows = (data ?? []) as MissionMeta[];
    console.debug("[getAllMissionsMeta] rows:", rows.length);
    return rows;
  } catch (e) {
    explainError("getAllMissionsMeta", e);
    return [];
  }
}

export async function getMissionMeta(uid: string): Promise<MissionMeta | null> {
  try {
    const { data, error } = await supabase
      .from("missions")
      .select("mission_uid, order_no, title, description, json_bucket, object_path, assets_bucket, assets_prefix")
      .eq("mission_uid", uid)
      .maybeSingle();
    
    if (error) throw error;
    return (data as MissionMeta) ?? null;
  } catch (e) {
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
    console.debug("[getMissionJsonPublic] fetching:", url);
    
    // Use force-cache for better performance - mission JSONs rarely change
    const res = await fetch(url, { cache: "force-cache" });
    if (!res.ok) {
      const msg = await res.text().catch(() => "");
      throw new Error(`JSON fetch failed ${res.status}: ${msg || res.statusText}`);
    }
    
    return await res.json();
  } catch (e) {
    explainError("getMissionJsonPublic", e);
    throw e;
  }
}

/** ---------- USER DASHBOARD QUERIES (unchanged) ---------- **/
export async function getUserData(userId: string) {
  const { data, error } = await supabase
    .from('user_data')
    .select('current_mission, xp, k_level, total_time_spent')
    .eq('id', userId)
    .single();
  
  if (error) throw error;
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
    const { data, error } = await supabase
      .from('user_data')
      .select('current_mission, xp, k_level, total_time_spent')
      .eq('id', userId)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') {
        // User not found - try to ensure it exists
        console.log(`🔄 [getUserProgress] User data not found for ${userId}, attempting to ensure it exists...`);
        const { userData } = await ensureUserDataAndGet();
        return userData;
      }
      throw error;
    }
    
    return data;
  } catch (e) {
    console.error("Error in getUserProgress:", e);
    return null;
  }
}

export async function isMissionUnlocked(userId: string, missionId: string): Promise<boolean> {
  try {
    const userData = await getUserProgress(userId);
    const missionNumber = parseInt(missionId);
    
    // If user has no data, they're a new user - only mission 1 is unlocked
    if (!userData) {
      return missionNumber === 1;
    }
    
    const currentMission = userData?.current_mission || 0;
    
    // Mission 1 is always unlocked
    if (missionNumber === 1) {
      return true;
    }
    
    // A mission is unlocked if:
    // 1. It's the next mission after the current one (currentMission + 1)
    // 2. OR it's a mission that has already been completed (missionNumber <= currentMission)
    // This allows users to replay completed missions for practice
    return missionNumber <= (currentMission + 1);
  } catch (e) {
    console.error("Error checking mission unlock status:", e);
    // Default to only mission 1 unlocked if there's an error
    return parseInt(missionId) === 1;
  }
}

export async function getUserBadges(userId: string) {
  const { data, error } = await supabase
    .from('v_user_badges')
    .select('badge_id,badge_name,earned_at,resource_name')
    .eq('user_id', userId)
    .order('earned_at', { ascending: false });
  
  if (error) throw error;
  return (data ?? []).map(row => ({
    src: row.resource_name ?? '/badge-placeholder.png',
    alt: row.badge_name,
    earned: true
  }));
}

export async function getNextMissionLabel(currentMission: number) {
  const next = (currentMission ?? 0) + 1;
  const { data, error } = await supabase
    .from('missions')
    .select('mission_uid, title')
    .eq('mission_uid', next.toString().padStart(2, '0'))
    .maybeSingle();
  
  if (error) throw error;
  return data ? `Mission ${data.mission_uid}` : `Mission ${next.toString().padStart(2, '0')}`;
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
    const userData = await getUserProgress(userId);
    if (!userData) {
      return 0; // New user, no missions completed
    }
    
    // Return the current_mission number as the count of completed missions
    return userData.current_mission || 0;
  } catch (e) {
    console.error("Error getting completed missions count:", e);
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
    // Get all available missions from the database
    const allMissions = await getAllMissionsMeta();
    
    if (allMissions.length === 0) {
      console.warn("No missions found in database");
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
    console.log(`🎯 [isLastMission] Last mission in DB: order_no ${lastMission.order_no}`);
    
    return isLast;
  } catch (e) {
    console.error("Error checking if mission is last:", e);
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
    const allMissions = await getAllMissionsMeta();
    
    if (allMissions.length === 0) {
      return null;
    }
    
    // Sort missions by order_no
    const sortedMissions = allMissions.sort((a, b) => (a.order_no || 0) - (b.order_no || 0));
    
    // Find the next mission
    const nextMission = sortedMissions.find(mission => (mission.order_no || 0) === currentMissionNumber + 1);
    
    if (nextMission) {
      return nextMission.mission_uid;
    }
    
    return null; // No next mission found
  } catch (e) {
    console.error("Error getting next mission ID:", e);
    return null;
  }
}