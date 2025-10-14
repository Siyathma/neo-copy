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
<<<<<<< HEAD
import { getCompleteUserData, clearAllCaches, prefetchUserData } from "@/utils/optimizedQueries";
import { APP_BASE_URL } from "@/lib/env";
import { CONFIG, createTimeout, logWithContext } from "@/lib/config";
=======
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e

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

<<<<<<< HEAD
  // OPTIMIZED: Single query with caching, no dangerous fallbacks
  const loadUserData = useCallback(async (existingUid?: string) => {
    // Add overall timeout wrapper to prevent infinite hanging
    const overallTimeout = setTimeout(() => {
      logWithContext('error', "[UserContext] Overall timeout - loadUserData took too long");
      setLoading(false);
      setCheckingAuth(false);
    }, CONFIG.timeouts.overall);

    try {
      console.log("🚀 [UserContext] OPTIMIZED loadUserData called");
=======
  // Helper function to load user data (with localStorage caching)
  const loadUserData = useCallback(async (existingUid?: string) => {
    try {
      console.log(
        "🚀 [UserContext] loadUserData function called with existingUid:",
        existingUid
      );
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e
      setCheckingAuth(true);
      console.log("🔄 [UserContext] Starting user data load...");

      // Get current session
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

<<<<<<< HEAD
      // Simplified approach: Try direct query immediately with fallback
      console.log("🔄 [UserContext] Attempting direct query immediately...");
      
      // Get current session with timeout
      logWithContext('log', `[UserContext] Getting session with timeout (${CONFIG.timeouts.sessionCheck}ms)...`);
      const sessionPromise = supabase.auth.getSession();
      const sessionTimeoutPromise = createTimeout(
        CONFIG.timeouts.sessionCheck,
        "Session check timeout"
      );
      
      let session, sessionError;
      try {
        const result = await Promise.race([sessionPromise, sessionTimeoutPromise]) as any;
        session = result.data.session;
        sessionError = result.error;
        console.log("🔍 [UserContext] Current session:", {
          hasSession: !!session,
          userId: session?.user?.id,
          email: session?.user?.email,
          error: sessionError?.message,
        });
      } catch (timeoutError) {
        logWithContext('error', "[UserContext] Session check timed out:", timeoutError);
        logWithContext('log', "[UserContext] Falling back to ensureUserDataAndGet due to session timeout");
        
        // Check if we have a valid existingUid before proceeding
        if (!existingUid) {
          console.warn("⚠️ [UserContext] No existingUid available for fallback, creating minimal user data");
          const minimalUserData: UserData = {
            _id: "session-timeout-user",
            email: "user@example.com",
            name: "User",
            avatar: "Avatar05.png",
            phone: "",
            age: 0,
            isNewUser: true,
            missionProgress: 0,
            xp: 0,
            hasCompletedMission2: false,
            hasCompletedMission3: false,
            createdAt: new Date().toISOString(),
          };
          setUserData(minimalUserData);
          setLoading(false);
          setCheckingAuth(false);
          return;
        }
        
        // Fall through to ensureUserDataAndGet
        const timeoutPromise = createTimeout(
          CONFIG.timeouts.userDataLoad,
          "User data load timeout"
        );
        const dataPromise = ensureUserDataAndGet(existingUid);
        const result = (await Promise.race([dataPromise, timeoutPromise])) as any;
        
        const { userData: userProgress, ensured, reason } = result;
        console.log("🔍 [UserContext] ensureUserDataAndGet result (session timeout fallback):", { 
          hasUserData: !!userProgress, 
          ensured, 
          reason 
        });

        // Get user info for fallback - use existingUid instead of Supabase call
        console.log("🔍 [UserContext] Session timeout fallback - using existingUid:", existingUid);
        
        // Even with session timeout, try to load profile data from database using the UID
        let profileData: any = null;
        if (existingUid) {
          try {
            console.log("🔍 [UserContext] Session timeout fallback - attempting to load profile data from database for UID:", existingUid);
            const { data: profile, error: profileError } = await supabase
              .from('user_profiles')
              .select('*')
              .eq('user_id', existingUid)
              .single();
            
            if (profile && !profileError) {
              profileData = profile;
              console.log("✅ [UserContext] Found profile data in database despite session timeout:", profileData);
            } else {
              console.log("🔍 [UserContext] No profile data found in database for UID:", existingUid, "Error:", profileError?.message);
            }
          } catch (profileError) {
            console.log("🔍 [UserContext] Error loading profile data during session timeout:", profileError);
          }
        }

        // Try to get user data from localStorage as backup
        const storedName = typeof window !== 'undefined' ? localStorage.getItem('name') : null;
        const storedEmail = typeof window !== 'undefined' ? localStorage.getItem('email') : null;
        const storedAvatar = typeof window !== 'undefined' ? localStorage.getItem('avatar') : null;
        
        console.log("🔍 [UserContext] Session timeout fallback - localStorage data:", {
          name: storedName,
          email: storedEmail,
          avatar: storedAvatar,
        });
        
        // Use database data first, then localStorage, then defaults
        const avatar = profileData?.avatar || storedAvatar || "Avatar05.png";
        const fullName = profileData?.full_name || storedName || "User";
        const email = profileData?.email || storedEmail || "user@example.com";
        const phone = profileData?.phone || "";
        const age = profileData?.age || 0;

        console.log("🔍 [UserContext] Session timeout fallback - resolved data:", {
          avatar,
          fullName,
          email,
          phone,
          age,
          fromDatabase: !!profileData,
          fromLocalStorage: !profileData && (!!storedName || !!storedAvatar)
        });
        
        // Create fallback user data
        const basicUserData: UserData = {
          _id: existingUid || "unknown-user",
          email: email,
          name: fullName,
          phone: phone,
          age: age,
          avatar: avatar,
          isNewUser: true,
          missionProgress: userProgress?.current_mission || 0,
          xp: userProgress?.xp || 0,
          hasCompletedMission2: (userProgress?.current_mission || 0) >= 2,
          hasCompletedMission3: (userProgress?.current_mission || 0) >= 3,
          createdAt: new Date().toISOString(),
        };
        
        console.log("✅ [UserContext] Setting fallback user data due to session timeout");
        console.log("🔍 [UserContext] Session timeout fallback data:", basicUserData);
        setUserData(basicUserData);
        setLoading(false);
        setCheckingAuth(false);
        // clearTimeout(overallTimeout); // Remove this if overallTimeout is not defined
        return;
      }

      if (sessionError || !session || !session.user) {
        console.error("❌ [UserContext] No valid session");
=======
      if (sessionError || !session) {
        console.log(
          "❌ [UserContext] No session found:",
          sessionError?.message
        );
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

<<<<<<< HEAD
      // Try direct query with the session we already have
      console.log("🔄 [UserContext] Attempting direct user_data query...");

      try {
        const userId = session.user.id;

        // Add timeout to the direct query
        logWithContext('log', `[UserContext] Attempting direct query with ${CONFIG.timeouts.directQuery}ms timeout...`);
        const queryPromise = supabase
          .from('user_data')
          .select('*')
          .eq('id', userId)
          .single();
        const queryTimeoutPromise = createTimeout(
          CONFIG.timeouts.directQuery,
          "Direct query timeout"
        );

        const { data: userData, error: queryError } = await Promise.race([queryPromise, queryTimeoutPromise]) as any;

        console.log("🔍 [UserContext] Direct query result:", {
          hasData: !!userData,
          error: queryError?.message,
          errorCode: queryError?.code,
        });

        if (userData && !queryError) {
          console.log("✅ [UserContext] Direct query successful, using this data");

            // Get ALL profile data from user_profiles table in one query
            let profileData: any = null;
            try {
              const { data: profile, error: profileError } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('user_id', session.user.id)
                .single();

              if (profile && !profileError) {
                profileData = profile;
                console.log("✅ [UserContext] Found complete profile in user_profiles:", profileData);
              } else {
                console.log("🔍 [UserContext] No profile in user_profiles, error:", profileError?.message);
              }
            } catch (profileError) {
              console.log("🔍 [UserContext] Error fetching user_profiles:", profileError);
            }
=======
      const userId = session.user.id;
      console.log("✅ [UserContext] Session found:", userId);
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e

      // Check localStorage cache first
      const cacheKey = `userData_${userId}`;
      const cachedData =
        typeof window !== "undefined" ? localStorage.getItem(cacheKey) : null;

      if (cachedData) {
        try {
          const parsedData = JSON.parse(cachedData);
          const cacheAge = Date.now() - parsedData.timestamp;
          const maxCacheAge = 24 * 60 * 60 * 1000; // 24 hours

<<<<<<< HEAD
            // Convert to UserData format
            const basicUserData: UserData = {
              _id: session.user.id,
              email: session.user.email || "",
              name: fullName,
              phone: phone,
              age: age,
              avatar: avatar,
              isNewUser: false,
              missionProgress: userData.current_mission || 0,
              xp: userData.xp || 0,
              hasCompletedMission2: (userData.current_mission || 0) >= 2,
              hasCompletedMission3: (userData.current_mission || 0) >= 3,
              createdAt: session.user.created_at || new Date().toISOString(),
            };

            console.log("✅ [UserContext] Final avatar set:", avatar);

            setUserData(basicUserData);
=======
          if (cacheAge < maxCacheAge) {
            console.log(
              "✅ [UserContext] Using cached user data (age:",
              Math.round(cacheAge / 1000 / 60),
              "minutes)"
            );
            setUserData(parsedData.userData);
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e
            setLoading(false);
            setCheckingAuth(false);
            return;
          } else {
            console.log(
              "🔄 [UserContext] Cached data expired, fetching fresh data"
            );
          }
        } catch (error) {
          console.warn(
            "⚠️ [UserContext] Invalid cached data, fetching fresh data:",
            error
          );
        }
      }

<<<<<<< HEAD
      // Continue with normal data loading flow
      logWithContext('log', `[UserContext] Using ensureUserDataAndGet fallback with ${CONFIG.timeouts.userDataLoad}ms timeout...`);
      const timeoutPromise = createTimeout(
        CONFIG.timeouts.userDataLoad,
        "User data load timeout"
      );

      const dataPromise = ensureUserDataAndGet(existingUid);
      const result = (await Promise.race([dataPromise, timeoutPromise])) as any;

      const { userData: userProgress, ensured, reason } = result;
      console.log("🔍 [UserContext] ensureUserDataAndGet result:", { 
        hasUserData: !!userProgress, 
        ensured, 
        reason 
      });

      const {
        data: { user },
      } = await supabase.auth.getUser();
      console.log("🔍 [UserContext] Auth user:", {
        hasUser: !!user,
        userId: user?.id,
        email: user?.email,
      });
      
      if (!user) {
        console.log("❌ [UserContext] No user found during data load");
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
        setUserData(safeData);
=======
      console.log("🔄 [UserContext] Fetching fresh data from database...");

      // Load user data from database
      const { userData, ensured, reason } = await ensureUserDataAndGet(userId);

      if (!userData) {
        console.warn("⚠️ [UserContext] No user data found:", reason);
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      // Get user profile data
      const { data: profileData, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (profileError) {
        console.warn(
<<<<<<< HEAD
          `⚠️ [UserContext] Failed to get user data, reason: ${reason}`
        );

        // Fallback to basic data for other reasons - prioritize user_profiles over Google metadata
        let profileData: any = null;
        try {
          const { data: profile, error: profileError } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('user_id', user.id)
            .single();
          
          if (profile && !profileError) {
            profileData = profile;
            console.log("✅ [UserContext] Found complete profile in user_profiles (error fallback):", profileData);
          } else {
            console.log("🔍 [UserContext] No profile in user_profiles (error fallback), error:", profileError?.message);
          }
        } catch (profileError) {
          console.log("🔍 [UserContext] Error fetching user_profiles (error fallback):", profileError);
        }

        // Use profile data from database as primary source, fallback to Google metadata
        const avatar = profileData?.avatar || user.user_metadata?.avatar_url || user.user_metadata?.avatar || "Avatar05.png";
        const fullName = profileData?.full_name || user.user_metadata?.full_name || "";
        const phone = profileData?.phone || user.user_metadata?.phone || "";
        const age = profileData?.age || user.user_metadata?.age || 0;

        console.log("🔍 [UserContext] Final resolved data (error fallback):", {
          avatar,
          fullName,
          phone,
          age,
          fromProfile: !!profileData
        });

        const basicUserData: UserData = {
          _id: user.id,
          email: user.email || "",
          name: fullName,
          phone: phone,
          age: age,
          avatar: avatar,
          isNewUser: true,
          missionProgress: 0,
          xp: 0,
          hasCompletedMission2: false,
          hasCompletedMission3: false,
          createdAt: session.user.created_at || new Date().toISOString(),
        };
        
        console.warn("⚠️ [UserContext] Using safe minimal data from session only");
        setUserData(basicUserData);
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
      console.error("❌ [UserContext] Error details:", {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        name: error instanceof Error ? error.name : undefined,
      });
      console.log("⚠️ [UserContext] Attempting to create fallback user data");

      try {
        // Create basic fallback user data without any Supabase calls
        // Use the existingUid from the SIGNED_IN event if available
        console.log("✅ [UserContext] Creating fallback data without Supabase calls");
        
        // Try to load profile data from database even during main fallback
        let profileData: any = null;
        if (existingUid) {
          try {
            console.log("🔍 [UserContext] Main fallback - attempting to load profile data from database for UID:", existingUid);
            const { data: profile, error: profileError } = await supabase
              .from('user_profiles')
              .select('*')
              .eq('user_id', existingUid)
              .single();
            
            if (profile && !profileError) {
              profileData = profile;
              console.log("✅ [UserContext] Found profile data in database during main fallback:", profileData);
            } else {
              console.log("🔍 [UserContext] No profile data found in database for UID:", existingUid, "Error:", profileError?.message);
            }
          } catch (profileError) {
            console.log("🔍 [UserContext] Error loading profile data during main fallback:", profileError);
          }
        }

        // Try to get user data from localStorage as backup
        const storedName = typeof window !== 'undefined' ? localStorage.getItem('name') : null;
        const storedEmail = typeof window !== 'undefined' ? localStorage.getItem('email') : null;
        const storedAvatar = typeof window !== 'undefined' ? localStorage.getItem('avatar') : null;
        
        console.log("🔍 [UserContext] Main fallback - localStorage data:", {
          name: storedName,
          email: storedEmail,
          avatar: storedAvatar,
        });
        
        // Use database data first, then localStorage, then defaults
        const avatar = profileData?.avatar || storedAvatar || "Avatar05.png";
        const fullName = profileData?.full_name || storedName || "User";
        const email = profileData?.email || storedEmail || "user@example.com";
        const phone = profileData?.phone || "";
        const age = profileData?.age || 0;

        console.log("🔍 [UserContext] Main fallback - resolved data:", {
          avatar,
          fullName,
          email,
          phone,
          age,
          fromDatabase: !!profileData,
          fromLocalStorage: !profileData && (!!storedName || !!storedAvatar)
        });
        
        const fallbackData: UserData = {
          _id: existingUid || "unknown-user",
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
        console.log("✅ [UserContext] Set fallback data to prevent infinite loading:", fallbackData);
        console.log("🔍 [UserContext] Main fallback data name:", fallbackData.name);
        setLoading(false);
        setCheckingAuth(false);
      } catch (fallbackError) {
        console.error("❌ [UserContext] Fallback also failed:", fallbackError);
        setLoading(false);
        setCheckingAuth(false);
      }
      
=======
          "⚠️ [UserContext] No profile found:",
          profileError.message
        );
      }

      // Create combined user data
      const combinedUserData: UserData = {
        _id: userId,
        email: session.user.email || profileData?.email || "",
        name: profileData?.full_name || "",
        phone: profileData?.phone || "",
        age: profileData?.age || 0,
        avatar: profileData?.avatar || "Avatar05.png",
        isNewUser: false,
        missionProgress: userData.current_mission || 0,
        xp: userData.xp || 0,
        hasCompletedMission2: (userData.current_mission || 0) >= 2,
        hasCompletedMission3: (userData.current_mission || 0) >= 3,
        createdAt: profileData?.created_at || new Date().toISOString(),
      };

      // Cache the data in localStorage
      if (typeof window !== "undefined") {
        const cacheData = {
          userData: combinedUserData,
          timestamp: Date.now(),
        };
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));
        console.log("✅ [UserContext] User data cached in localStorage");
      }

      console.log(
        "✅ [UserContext] User data loaded successfully:",
        combinedUserData
      );
      setUserData(combinedUserData);
      setLoading(false);
      setCheckingAuth(false);
    } catch (error) {
      console.error("❌ [UserContext] Error loading user data:", error);
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e
      setLoading(false);
      setCheckingAuth(false);
    }
  }, []);

  // Listen for auth state changes (simplified)
  useEffect(() => {
    let unsub: (() => void) | undefined;

    // Listen for auth state changes
    const sub = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log(
        `🔄 [UserContext] Auth state change: ${event} (session: ${
          session ? "yes" : "no"
        })`
      );

      if (event === "SIGNED_IN" && session?.user) {
        console.log("🔄 [UserContext] SIGNED_IN event");
        await loadUserData(session.user.id);
      } else if (event === "SIGNED_OUT") {
        console.log("🔄 [UserContext] SIGNED_OUT event");
        setUserData(null);
        setLoading(false);
        setCheckingAuth(false);
      } else if (event === "TOKEN_REFRESHED") {
        console.log("🔄 [UserContext] TOKEN_REFRESHED event");
        // Don't reload user data on token refresh to avoid unnecessary calls
      }
    });

    unsub = () => sub.data.subscription.unsubscribe();

    // Check for existing session on mount (for page refreshes)
    const checkInitialSession = async () => {
      // Skip if we're on callback route to avoid conflicts
      if (
        typeof window !== "undefined" &&
        window.location.pathname.includes("/auth/callback")
      ) {
        console.log(
          "⏸️ [UserContext] Skipping initial session check on callback route"
        );
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      console.log("🔄 [UserContext] Checking initial session...");
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.log(
          "❌ [UserContext] Error getting initial session:",
          error.message
        );
<<<<<<< HEAD
        
        const result = await Promise.race([sessionPromise, timeoutPromise]) as any;
        let { data: { session }, error: sessionError } = result;
        
        // Log session check details for debugging
        console.log("🔍 [UserContext] Initial session check result:", {
          hasSession: !!session,
          userId: session?.user?.id,
          expiresAt: session?.expires_at,
          error: sessionError?.message,
          timeoutMs: CONFIG.timeouts.sessionCheck,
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
=======
        setLoading(false);
        setCheckingAuth(false);
        return;
      }
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e

      if (session?.user) {
        console.log(
          "✅ [UserContext] Initial session found, loading user data"
        );
        await loadUserData(session.user.id);
      } else {
        console.log("❌ [UserContext] No initial session found");
        setLoading(false);
        setCheckingAuth(false);
      }
    };

    checkInitialSession();

    return () => {
      if (unsub) unsub();
    };
  }, [loadUserData]);

  const refreshUserData = useCallback(async () => {
    console.log("🔄 [UserContext] Refreshing user data...");
    setLoading(true);

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      console.error(
        "❌ [UserContext] No user found for refresh:",
        error?.message
      );
      setLoading(false);
      return;
    }

    await loadUserData(user.id);
  }, [loadUserData]);

  const updateRegistrationData = useCallback(
    (data: Partial<UserRegistrationData>) => {
      setRegistrationData((prev) => ({ ...prev, ...data }));
    },
    []
  );

  const clearRegistrationData = useCallback(() => {
    setRegistrationData({});
  }, []);

  const updateUserData = useCallback((data: Partial<UserData>) => {
    setUserData((prev) => {
      if (!prev) return null;

      const updatedData = { ...prev, ...data };

      // Update cache with new data
      if (typeof window !== "undefined" && prev._id) {
        const cacheKey = `userData_${prev._id}`;
        const cacheData = {
          userData: updatedData,
          timestamp: Date.now(),
        };
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));
        console.log("✅ [UserContext] Cache updated with new user data");
      }

      return updatedData;
    });
  }, []);

  const handleSetUserData = useCallback((user: UserData | null) => {
    setUserData(user);
  }, []);

  // Helper function to clear user data cache
  const clearUserCache = useCallback((userId?: string) => {
    if (typeof window !== "undefined") {
      if (userId) {
        localStorage.removeItem(`userData_${userId}`);
        console.log("🗑️ [UserContext] Cleared cache for user:", userId);
      } else {
        // Clear all user data caches (in case of logout without userId)
        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith("userData_")) {
            localStorage.removeItem(key);
          }
        });
        console.log("🗑️ [UserContext] Cleared all user data caches");
      }
    }
  }, []);

  const logout = useCallback(async () => {
<<<<<<< HEAD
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
=======
    console.log("🔄 [UserContext] Logging out...");
    setLoading(true);
>>>>>>> 97fd6d5290a265e3af86aa89e87b0d2c65e1839e

    // Clear cache before logout
    const currentUser = userData?._id;
    if (currentUser) {
      clearUserCache(currentUser);
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("❌ [UserContext] Logout error:", error.message);
    } else {
      console.log("✅ [UserContext] Logged out successfully");
    }

    setUserData(null);
    setLoading(false);
    setCheckingAuth(false);
  }, [userData, clearUserCache]);

  const value: UserContextType = {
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
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};
