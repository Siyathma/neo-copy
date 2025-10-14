"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { supabase } from "@/lib/supabaseClient";
import { getUserProgress, ensureUserDataAndGet } from "@/utils/queries";
import { getCompleteUserData, clearAllCaches, prefetchUserData } from "@/utils/optimizedQueries";
import { APP_BASE_URL } from "@/lib/env";
import { CONFIG, createTimeout, logWithContext } from "@/lib/config";

type UserRegistrationData = {
  name?: string;
  email?: string;
  age?: number;
  avatar?: string;
  password?: string;
  mpin?: string;
  fullPhone?: string;
  uid?: string;
  isVerified?: boolean;
};

type UserData = {
  _id?: string;
  name?: string;
  email?: string;
  age?: number;
  avatar?: string;
  phone?: string;
  firebaseUid?: string;
  isNewUser?: boolean;
  hasCompletedMission2?: boolean;
  hasCompletedMission3?: boolean;
  createdAt?: string;
  missionProgress?: number;
  xp?: number;
};

type UserContextType = {
  registrationData: UserRegistrationData;
  userData: UserData | null;
  updateRegistrationData: (data: Partial<UserRegistrationData>) => void;
  clearRegistrationData: () => void;
  setUserData: (user: UserData | null) => void;
  updateUserData: (data: Partial<UserData>) => void;
  refreshUserData: () => Promise<void>;
  loading: boolean;
  checkingAuth: boolean;
  logout: () => Promise<void>;
};

const UserContext = createContext<UserContextType | null>(null);

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [registrationData, setRegistrationData] =
    useState<UserRegistrationData>({});
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // OPTIMIZED: Single query with caching, no dangerous fallbacks
  const loadUserData = useCallback(async (existingUid?: string) => {
    try {
      console.log("🚀 [UserContext] OPTIMIZED loadUserData called");
      setCheckingAuth(true);
      setLoading(true);

      // Check environment variables
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        console.error("❌ [UserContext] Missing Supabase credentials!");
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      // Get current user session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session?.user) {
        console.error("❌ [UserContext] No valid session");
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      const userId = existingUid || session.user.id;
      console.log("🔄 [UserContext] Loading complete user data for:", userId);

      // Use the OPTIMIZED single query with caching
      const { data: completeData, error, fromCache } = await getCompleteUserData(userId);

      if (error || !completeData) {
        console.error("❌ [UserContext] Failed to load user data:", error?.message);
        
        // DON'T use dangerous fallback data - instead show error and keep user logged in
        // with minimal safe data from session
        const safeData: UserData = {
          _id: userId,
          email: session.user.email || "",
          name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || "User",
          avatar: session.user.user_metadata?.avatar_url || "Avatar05.png",
          phone: "",
          age: 0,
          isNewUser: false,
          missionProgress: 0, // ⚠️ This is safe because we don't have real data
          xp: 0,
          hasCompletedMission2: false,
          hasCompletedMission3: false,
          createdAt: session.user.created_at || new Date().toISOString(),
        };
        
        console.warn("⚠️ [UserContext] Using safe minimal data from session only");
        setUserData(safeData);
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      // SUCCESS: Build UserData from complete data
      const userData: UserData = {
        _id: completeData.id,
        email: completeData.email || session.user.email || "",
        name: completeData.full_name || session.user.user_metadata?.full_name || "",
        phone: completeData.phone || "",
        age: completeData.age || 0,
        avatar: completeData.avatar || "Avatar05.png",
        isNewUser: false,
        missionProgress: completeData.current_mission || 0,
        xp: completeData.xp || 0,
        hasCompletedMission2: (completeData.current_mission || 0) >= 2,
        hasCompletedMission3: (completeData.current_mission || 0) >= 3,
        createdAt: completeData.created_at || session.user.created_at || new Date().toISOString(),
      };

      console.log("✅ [UserContext] User data loaded successfully", fromCache ? "(from cache)" : "(fresh)");
      console.log("📊 [UserContext] Mission progress:", userData.missionProgress, "XP:", userData.xp);
      
      setUserData(userData);
      setLoading(false);
      setCheckingAuth(false);

    } catch (error) {
      console.error("❌ [UserContext] User data load failed:", error);
      
      // On error, try to keep user logged in with safe session data
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && existingUid) {
          console.log("⚠️ [UserContext] Creating safe fallback data from session");
          const safeData: UserData = {
            _id: existingUid,
            email: session.user.email || "",
            name: session.user.user_metadata?.full_name || "User",
            avatar: session.user.user_metadata?.avatar_url || "Avatar05.png",
            phone: "",
            age: 0,
            isNewUser: false,
            missionProgress: 0,
            xp: 0,
            hasCompletedMission2: false,
            hasCompletedMission3: false,
            createdAt: session.user.created_at || new Date().toISOString(),
          };
          setUserData(safeData);
        }
      } catch (fallbackError) {
        console.error("❌ [UserContext] Fallback also failed:", fallbackError);
      }
      
      setLoading(false);
      setCheckingAuth(false);
    }
  }, []);

  // Load existing user data on mount - only after SIGNED_IN event
  useEffect(() => {
    let unsub: (() => void) | undefined;
    let signedInEventFired = false;
    let isLoadingUserData = false; // Guard to prevent duplicate calls
    let retryCount = 0; // Circuit breaker to prevent infinite retries
    const maxRetries = 1; // Reduced from 3 to 1 - fail fast

    // Listen for auth state changes
    const { data: sub } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log(
          `🔄 [UserContext] Auth state changed: ${event}, has session:`,
          !!session,
          "route:",
          window.location.pathname
        );

        if (event === "SIGNED_IN" && session?.user) {
          // Circuit breaker - stop retrying after max attempts
          if (retryCount >= maxRetries) {
            console.error("❌ [UserContext] Max retries reached, creating fallback data");
            
            // Try to load profile data from database even during max retries fallback
            let profileData: any = null;
            try {
              console.log("🔍 [UserContext] Max retries fallback - attempting to load profile data from database for UID:", session.user.id);
              const { data: profile, error: profileError } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('user_id', session.user.id)
                .single();
              
              if (profile && !profileError) {
                profileData = profile;
                console.log("✅ [UserContext] Found profile data in database during max retries fallback:", profileData);
              } else {
                console.log("🔍 [UserContext] No profile data found in database for UID:", session.user.id, "Error:", profileError?.message);
              }
            } catch (profileError) {
              console.log("🔍 [UserContext] Error loading profile data during max retries fallback:", profileError);
            }

            // Use database data first, then session metadata, then defaults
            const avatar = profileData?.avatar || session.user.user_metadata?.avatar || "Avatar05.png";
            const fullName = profileData?.full_name || session.user.user_metadata?.full_name || "User";
            const email = profileData?.email || session.user.email || "";
            const phone = profileData?.phone || session.user.user_metadata?.phone || "";
            const age = profileData?.age || session.user.user_metadata?.age || 0;

            console.log("🔍 [UserContext] Max retries fallback - resolved data:", {
              avatar,
              fullName,
              email,
              phone,
              age,
              fromDatabase: !!profileData,
              fromSession: !profileData
            });

            // Create minimal user data from session to show UI
            const fallbackData: UserData = {
              _id: session.user.id,
              email: email,
              name: fullName,
              phone: phone,
              age: age,
              avatar: avatar,
              isNewUser: true,
              missionProgress: 0,
              xp: 0,
              hasCompletedMission2: false,
              hasCompletedMission3: false,
              createdAt: new Date().toISOString(),
            };
            
            setUserData(fallbackData);
            console.log("✅ [UserContext] Fallback user data set:", fallbackData);
            setLoading(false);
            setCheckingAuth(false);
            return;
          }

          // Prevent duplicate SIGNED_IN processing
          if (isLoadingUserData) {
            console.log(
              "⚠️ [UserContext] SIGNED_IN event ignored - already loading user data"
            );
            return;
          }

          signedInEventFired = true; // Mark that event fired
          isLoadingUserData = true; // Set guard
          retryCount++; // Increment retry counter

          console.log(
            `🔄 [UserContext] SIGNED_IN event (attempt ${retryCount}/${maxRetries})`
          );

          // Skip loading on callback route to prevent concurrent calls
          const isCallback = window.location.pathname === "/auth/callback";

          if (isCallback) {
            console.log(
              "🔄 [UserContext] SIGNED_IN on callback route, skipping load (callback will handle)"
            );
            setLoading(false);
            setCheckingAuth(false);
            isLoadingUserData = false; // Reset guard
            return;
          }

          console.log(
            "✅ [UserContext] SIGNED_IN event detected, loading user data with session from event..."
          );
          
          try {
            // Use the uid from the event session to avoid calling getSession() again
            await loadUserData(session.user.id);
            isLoadingUserData = false; // Reset guard after completion
            retryCount = 0; // Reset retry counter on success
          } catch (loadError) {
            console.error("❌ [UserContext] Failed to load user data:", loadError);
            isLoadingUserData = false;
            // Don't retry - will be caught by max retries
          }
        }

        if (event === "SIGNED_OUT") {
          console.log("❌ [UserContext] SIGNED_OUT event detected");
          signedInEventFired = false;
          setUserData(null);
          setLoading(false);
          setCheckingAuth(false);
        }
      }
    );

    unsub = () => sub.subscription.unsubscribe();

    // Also check for existing session on mount (for page refreshes)
    // Add delay to let SIGNED_IN event fire first (if it's going to)
    const checkInitialSession = async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Skip if SIGNED_IN event already handled it
      if (signedInEventFired) {
        console.log(
          "🔄 [UserContext] SIGNED_IN event already handled, skipping initial check"
        );
        return;
      }

      // Skip on callback route
      const isCallback = window.location.pathname === "/auth/callback";
      if (isCallback) {
        console.log(
          "🔄 [UserContext] On callback route, skipping initial session check"
        );
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      console.log("🔄 [UserContext] Checking for existing session on mount (page reload)...");
      
      // Check localStorage for session token
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('supabase.auth.token') : null;
      console.log("🔍 [UserContext] Stored session token:", storedToken ? 'exists' : 'not found');
      
      try {
        // Add timeout for session check
        logWithContext('log', `[UserContext] Initial session check with ${CONFIG.timeouts.sessionCheck}ms timeout...`);
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = createTimeout(
          CONFIG.timeouts.sessionCheck,
          'Session check timeout'
        );
        
        const result = await Promise.race([sessionPromise, timeoutPromise]) as any;
        let { data: { session }, error: sessionError } = result;
        
        console.log("🔍 [UserContext] Initial session check result:", {
          hasSession: !!session,
          userId: session?.user?.id,
          expiresAt: session?.expires_at,
          error: sessionError?.message,
        });
        
        // If no session but we have a stored token, try to refresh
        if (!session && storedToken) {
          console.log("🔄 [UserContext] No active session but token exists, trying to refresh...");
          
          try {
            const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
            
            if (refreshData.session && !refreshError) {
              console.log("✅ [UserContext] Session refreshed successfully!");
              session = refreshData.session;
              sessionError = null;
            } else {
              console.error("❌ [UserContext] Session refresh failed:", refreshError?.message);
            }
          } catch (refreshErr) {
            console.error("❌ [UserContext] Exception during refresh:", refreshErr);
          }
        }
        
        if (session?.user && !sessionError) {
          console.log("✅ [UserContext] Session available on mount, loading user data");
          
          // Store session info for future reloads
          if (typeof window !== 'undefined') {
            localStorage.setItem('last_user_id', session.user.id);
            localStorage.setItem('last_user_email', session.user.email || '');
            localStorage.setItem('session_valid_until', session.expires_at?.toString() || '');
            console.log("✅ [UserContext] Session info cached in localStorage");
          }
          
          try {
            // Try to load user data with environment-aware timeout
            logWithContext('log', `[UserContext] Loading user data on mount with ${CONFIG.timeouts.userDataLoad}ms timeout...`);
            const loadPromise = loadUserData(session.user.id);
            const loadTimeout = createTimeout(
              CONFIG.timeouts.userDataLoad,
              'Load timeout'
            );
            
            await Promise.race([loadPromise, loadTimeout]);
            console.log("✅ [UserContext] User data loaded successfully on mount");
          } catch (loadError) {
            console.error("❌ [UserContext] Failed to load data on mount:", loadError);
            
            // Try to load profile data from database even during mount fallback
            let profileData: any = null;
            try {
              console.log("🔍 [UserContext] Mount fallback - attempting to load profile data from database for UID:", session.user.id);
              const { data: profile, error: profileError } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('user_id', session.user.id)
                .single();
              
              if (profile && !profileError) {
                profileData = profile;
                console.log("✅ [UserContext] Found profile data in database during mount fallback:", profileData);
              } else {
                console.log("🔍 [UserContext] No profile data found in database for UID:", session.user.id, "Error:", profileError?.message);
              }
            } catch (profileError) {
              console.log("🔍 [UserContext] Error loading profile data during mount fallback:", profileError);
            }

            // Use database data first, then session metadata, then defaults
            const avatar = profileData?.avatar || session.user.user_metadata?.avatar || "Avatar05.png";
            const fullName = profileData?.full_name || session.user.user_metadata?.full_name || "User";
            const email = profileData?.email || session.user.email || "";
            const phone = profileData?.phone || session.user.user_metadata?.phone || "";
            const age = profileData?.age || session.user.user_metadata?.age || 0;

            console.log("🔍 [UserContext] Mount fallback - resolved data:", {
              avatar,
              fullName,
              email,
              phone,
              age,
              fromDatabase: !!profileData,
              fromSession: !profileData
            });

            // Create fallback data from session
            const fallbackData: UserData = {
              _id: session.user.id,
              email: email,
              name: fullName,
              phone: phone,
              age: age,
              avatar: avatar,
              isNewUser: true,
              missionProgress: 0,
              xp: 0,
              hasCompletedMission2: false,
              hasCompletedMission3: false,
              createdAt: new Date().toISOString(),
            };
            
            setUserData(fallbackData);
            console.log("✅ [UserContext] Set fallback data on mount");
            setLoading(false);
            setCheckingAuth(false);
          }
        } else {
          console.log("❌ [UserContext] No session available on mount");
          
          // Check if we have cached user ID
          const cachedUserId = typeof window !== 'undefined' ? localStorage.getItem('last_user_id') : null;
          if (cachedUserId) {
            console.log("⚠️ [UserContext] Found cached user ID but no valid session");
            console.log("⚠️ [UserContext] Session may have expired - user needs to re-login");
          }
          
          setLoading(false);
          setCheckingAuth(false);
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('timeout')) {
          console.error("❌ [UserContext] Session check timeout on mount");
        } else {
          console.error("❌ [UserContext] Session check error on mount:", err);
        }
        setLoading(false);
        setCheckingAuth(false);
      }
    };

    checkInitialSession();

    // Listen for custom reload event (triggered after OAuth callback redirect)
    const handleReloadRequest = async () => {
      console.log(
        "🔄 [UserContext] Received userDataReload event, loading data..."
      );
      await loadUserData();
    };

    window.addEventListener("userDataReload", handleReloadRequest);

    return () => {
      unsub?.();
      window.removeEventListener("userDataReload", handleReloadRequest);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount - loadUserData is stable

  const refreshUserData = useCallback(async () => {
    console.log("🔄 [UserContext] refreshUserData called - reloading user data");
    try {
      await loadUserData();
    } catch (error) {
      console.error("❌ [UserContext] Failed to refresh user data:", error);
    }
  }, [loadUserData]);

  // Expose refreshUserData globally for event listeners (now that it's defined)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).refreshUserData = refreshUserData;
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete (window as any).refreshUserData;
      }
    };
  }, [refreshUserData]);

  const updateRegistrationData = useCallback(
    (data: Partial<UserRegistrationData>) => {
      const updated = { ...registrationData, ...data };
      setRegistrationData(updated);
      localStorage.setItem("registrationData", JSON.stringify(updated));
    },
    [registrationData]
  );

  const clearRegistrationData = useCallback(() => {
    setRegistrationData({});
    localStorage.removeItem("registrationData");
  }, []);

  const updateUserData = useCallback(
    (data: Partial<UserData>) => {
      const updated = { ...userData, ...data };
      setUserData(updated);
      localStorage.setItem("userData", JSON.stringify(updated));
    },
    [userData]
  );

  const handleSetUserData = useCallback((user: UserData | null) => {
    setUserData(user);
    if (user) {
      localStorage.setItem("userData", JSON.stringify(user));
    } else {
      localStorage.removeItem("userData");
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      setUserData(null);
      localStorage.clear();
      clearAllCaches(); // Clear optimized query caches
      window.location.href = "https://neo.magicbit.cc/";
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }, []);

  return (
    <UserContext.Provider
      value={{
        registrationData,
        userData,
        updateRegistrationData,
        clearRegistrationData,
        setUserData: handleSetUserData,
        updateUserData,
        refreshUserData,
        loading,
        checkingAuth,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within a UserProvider");
  return context;
};
