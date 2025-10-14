import { supabase } from "@/lib/supabaseClient";

/**
 * OPTIMIZED DATA LOADING
 * - Single combined query instead of multiple sequential queries
 * - Client-side caching to prevent repeated database hits
 * - No dangerous fallback data that resets progress
 */

// Cache for user data (in-memory, persists during session)
const userDataCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 2 * 60 * 1000; // 2 minutes

// Cache for missions (loaded once per session)
let missionsCache: any[] | null = null;
let missionsCacheTimestamp = 0;

/**
 * Get complete user data in a SINGLE optimized query
 * Combines user_data + user_profiles using a JOIN-like approach
 */
export async function getCompleteUserData(userId: string, forceRefresh = false) {
  try {
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = userDataCache.get(userId);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        console.log("✅ [OptimizedQuery] Using cached user data");
        return { data: cached.data, error: null, fromCache: true };
      }
    }

    console.log("🔄 [OptimizedQuery] Fetching fresh user data for:", userId);
    
    // Use Promise.all to fetch BOTH tables in parallel (not sequential)
    const [userDataResult, profileResult] = await Promise.all([
      supabase
        .from('user_data')
        .select('*')
        .eq('id', userId)
        .single(),
      supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single()
    ]);

    const { data: userData, error: userError } = userDataResult;
    const { data: profileData, error: profileError } = profileResult;

    console.log("🔍 [OptimizedQuery] Query results:", {
      hasUserData: !!userData,
      hasProfile: !!profileData,
      userError: userError?.message,
      profileError: profileError?.message
    });

    // If user_data doesn't exist, this is a critical error
    if (userError) {
      console.error("❌ [OptimizedQuery] Critical: user_data not found");
      return { data: null, error: userError, fromCache: false };
    }

    // Combine the data
    const completeData = {
      // Core user data (mission progress, XP)
      id: userData.id,
      current_mission: userData.current_mission || 0,
      xp: userData.xp || 0,
      total_time_spent: userData.total_time_spent || 0,
      k_level: userData.k_level || 0,
      
      // Profile data (avatar, name, etc)
      full_name: profileData?.full_name || "",
      avatar: profileData?.avatar || "Avatar05.png",
      email: profileData?.email || "",
      phone: profileData?.phone || "",
      age: profileData?.age || 0,
      bio: profileData?.bio || "",
      
      // Metadata
      created_at: userData.created_at,
      updated_at: userData.updated_at,
    };

    // Update cache
    userDataCache.set(userId, {
      data: completeData,
      timestamp: Date.now()
    });

    console.log("✅ [OptimizedQuery] Complete user data loaded and cached");
    return { data: completeData, error: null, fromCache: false };

  } catch (error) {
    console.error("❌ [OptimizedQuery] Error fetching user data:", error);
    return { 
      data: null, 
      error: error instanceof Error ? error : new Error(String(error)),
      fromCache: false 
    };
  }
}

/**
 * Get all missions with caching
 */
export async function getCachedMissions(forceRefresh = false) {
  try {
    // Check cache
    if (!forceRefresh && missionsCache && Date.now() - missionsCacheTimestamp < CACHE_TTL) {
      console.log("✅ [OptimizedQuery] Using cached missions");
      return { data: missionsCache, error: null, fromCache: true };
    }

    console.log("🔄 [OptimizedQuery] Fetching fresh missions");
    const { data, error } = await supabase
      .from("missions")
      .select("*")
      .order("order_no", { ascending: true });

    if (error) {
      console.error("❌ [OptimizedQuery] Error fetching missions:", error);
      return { data: null, error, fromCache: false };
    }

    // Update cache
    missionsCache = data;
    missionsCacheTimestamp = Date.now();

    console.log("✅ [OptimizedQuery] Missions loaded and cached:", data.length);
    return { data, error: null, fromCache: false };

  } catch (error) {
    console.error("❌ [OptimizedQuery] Error:", error);
    return { 
      data: null, 
      error: error instanceof Error ? error : new Error(String(error)),
      fromCache: false 
    };
  }
}

/**
 * Update user progress and invalidate cache
 */
export async function updateUserProgress(userId: string, updates: {
  current_mission?: number;
  xp?: number;
  total_time_spent?: number;
}) {
  try {
    console.log("🔄 [OptimizedQuery] Updating user progress:", updates);
    
    const { data, error } = await supabase
      .from('user_data')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      console.error("❌ [OptimizedQuery] Error updating progress:", error);
      return { data: null, error };
    }

    // Invalidate cache to force fresh data on next load
    userDataCache.delete(userId);
    console.log("✅ [OptimizedQuery] Progress updated and cache invalidated");

    return { data, error: null };

  } catch (error) {
    console.error("❌ [OptimizedQuery] Error:", error);
    return { 
      data: null, 
      error: error instanceof Error ? error : new Error(String(error))
    };
  }
}

/**
 * Clear all caches (useful for logout)
 */
export function clearAllCaches() {
  userDataCache.clear();
  missionsCache = null;
  missionsCacheTimestamp = 0;
  console.log("🗑️ [OptimizedQuery] All caches cleared");
}

/**
 * Prefetch data for better UX (call after login)
 */
export async function prefetchUserData(userId: string) {
  console.log("🚀 [OptimizedQuery] Prefetching data for user:", userId);
  await Promise.all([
    getCompleteUserData(userId),
    getCachedMissions()
  ]);
  console.log("✅ [OptimizedQuery] Prefetch complete");
}

