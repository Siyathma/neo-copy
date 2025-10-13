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
import { APP_BASE_URL } from "@/lib/env";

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

  // Helper function to load user data (can optionally use existing session to avoid redundant calls)
  const loadUserData = useCallback(async (existingUid?: string) => {
    // Add overall timeout wrapper to prevent infinite hanging
    const overallTimeout = setTimeout(() => {
      console.error("❌ [UserContext] Overall timeout - loadUserData took too long");
      setLoading(false);
      setCheckingAuth(false);
    }, 20000); // 20 seconds overall timeout

    try {
      console.log("🚀 [UserContext] loadUserData function called with existingUid:", existingUid);
      setCheckingAuth(true);
      console.log("🔄 [UserContext] Starting user data load...");
      console.log("🔍 [UserContext] Environment check:", {
        hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 30) + '...',
        hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        anonKeyLength: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length || 0,
      });

      // Simplified approach: Try direct query immediately with fallback
      console.log("🔄 [UserContext] Attempting direct query immediately...");
      
      // Get current session with timeout
      console.log("🔍 [UserContext] Getting session with timeout...");
      const sessionPromise = supabase.auth.getSession();
      const sessionTimeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Session check timeout")), 5000)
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
        console.error("❌ [UserContext] Session check timed out:", timeoutError);
        console.log("🔄 [UserContext] Falling back to ensureUserDataAndGet due to session timeout");
        
        // Fall through to ensureUserDataAndGet
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("User data load timeout")), 5000)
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
        
        // Try to get user data from localStorage
        const storedName = typeof window !== 'undefined' ? localStorage.getItem('name') : null;
        const storedEmail = typeof window !== 'undefined' ? localStorage.getItem('email') : null;
        const storedAvatar = typeof window !== 'undefined' ? localStorage.getItem('avatar') : null;
        
        console.log("🔍 [UserContext] Session timeout fallback - localStorage data:", {
          name: storedName,
          email: storedEmail,
          avatar: storedAvatar,
        });
        
        // Create fallback user data without Supabase calls
        const basicUserData: UserData = {
          _id: existingUid || "unknown-user",
          email: storedEmail || "user@example.com", // Use localStorage email if available
          name: storedName || "User", // Use localStorage name if available
          phone: "",
          age: 0,
          avatar: storedAvatar || "Avatar05.png", // Use localStorage avatar if available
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
        clearTimeout(overallTimeout);
        return;
      }
      
      if (!session || !session.user) {
        console.error("❌ [UserContext] No session available");
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      // Try direct query with the session we already have
      console.log("🔄 [UserContext] Attempting direct user_data query...");
      
      try {
        const userId = session.user.id;
        
        // Add timeout to the direct query
        const queryPromise = supabase
          .from('user_data')
          .select('*')
          .eq('id', userId)
          .single();
        const queryTimeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error("Direct query timeout")), 3000)
        );
        
        const { data: userData, error: queryError } = await Promise.race([queryPromise, queryTimeoutPromise]) as any;
          
        console.log("🔍 [UserContext] Direct query result:", {
          hasData: !!userData,
          error: queryError?.message,
          errorCode: queryError?.code,
        });
        
        if (userData && !queryError) {
          console.log("✅ [UserContext] Direct query successful, using this data");
            
            // Get avatar - prioritize user_profiles table over Google metadata
            let avatar = "";
            
            // First, try to get from user_profiles table (user's selected avatar)
            try {
              const { data: profile } = await supabase
                .from('user_profiles')
                .select('avatar')
                .eq('user_id', session.user.id)
                .single();
              
              if (profile?.avatar) {
                avatar = profile.avatar;
                console.log("✅ [UserContext] Found user-selected avatar in user_profiles:", avatar);
                console.log("🔍 [UserContext] Profile data:", profile);
              }
            } catch (profileError) {
              console.log("🔍 [UserContext] No avatar in user_profiles, checking Google metadata");
            }
            
            // If no user-selected avatar, fall back to Google metadata
            if (!avatar) {
              avatar = session.user.user_metadata?.avatar_url || session.user.user_metadata?.avatar || "";
              if (avatar) {
                console.log("✅ [UserContext] Using Google profile image:", avatar);
              }
            }
            
            // Use default avatar if still none found
            if (!avatar) {
              avatar = "Avatar05.png"; // Default avatar (without leading slash)
              console.log("✅ [UserContext] Using default avatar:", avatar);
            }

            // Get full name from user_profiles table if available
            let fullName = session.user.user_metadata?.full_name || session.user.user_metadata?.name || "";
            try {
              const { data: profile } = await supabase
                .from('user_profiles')
                .select('full_name')
                .eq('user_id', session.user.id)
                .single();
              
              if (profile?.full_name) {
                fullName = profile.full_name;
                console.log("✅ [UserContext] Found full_name in user_profiles:", fullName);
              }
            } catch (profileError) {
              console.log("🔍 [UserContext] No full_name in user_profiles, using metadata");
            }

            // Convert to UserData format
            const basicUserData: UserData = {
              _id: session.user.id,
              email: session.user.email || "",
              name: fullName,
              phone: session.user.user_metadata?.phone || "",
              age: session.user.user_metadata?.age || 0,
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
            setLoading(false);
            setCheckingAuth(false);
            return;
          }
      } catch (directQueryError) {
        console.warn("⚠️ [UserContext] Direct query failed, falling back to ensureUserDataAndGet:", directQueryError);
      }

      // Fallback to ensureUserDataAndGet if direct query fails
      console.log("🔄 [UserContext] Using ensureUserDataAndGet fallback...");
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("User data load timeout")), 5000) // Reduced to 5 seconds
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

      let basicUserData: UserData;

      // Handle timeout case - we get fallback data from ensureUserDataAndGet
      if (reason === "timeout" && userProgress) {
        console.log("✅ [UserContext] Using fallback data due to timeout");
        // Get avatar with fallback - prioritize user_profiles over Google metadata
        let avatar = "";
        
        // First try user_profiles table (user's selected avatar)
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('avatar')
            .eq('user_id', user.id)
            .single();
          
          if (profile?.avatar) {
            avatar = profile.avatar;
            console.log("✅ [UserContext] Found user-selected avatar in user_profiles (timeout fallback):", avatar);
          }
        } catch (profileError) {
          console.log("🔍 [UserContext] No avatar in user_profiles (timeout fallback), checking Google metadata");
        }
        
        // If no user-selected avatar, fall back to Google metadata
        if (!avatar) {
          avatar = user.user_metadata?.avatar_url || user.user_metadata?.avatar || "";
          if (avatar) {
            console.log("✅ [UserContext] Using Google profile image (timeout fallback):", avatar);
          }
        }
        
        // Use default avatar if still none found
        if (!avatar) {
          avatar = "Avatar05.png"; // Default avatar (without leading slash)
          console.log("✅ [UserContext] Using default avatar (timeout fallback):", avatar);
        }
        
        // Get full name from user_profiles table if available
        let fullName = user.user_metadata?.full_name || user.user_metadata?.name || "";
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('full_name')
            .eq('user_id', user.id)
            .single();
          
          if (profile?.full_name) {
            fullName = profile.full_name;
            console.log("✅ [UserContext] Found full_name in user_profiles (timeout fallback):", fullName);
          }
        } catch (profileError) {
          console.log("🔍 [UserContext] No full_name in user_profiles (timeout fallback), using metadata");
        }

        basicUserData = {
          _id: user.id,
          email: user.email || "",
          name: fullName,
          phone: user.user_metadata?.phone || "",
          age: user.user_metadata?.age || 0,
          avatar: avatar,
          isNewUser: true,
          missionProgress: userProgress.current_mission || 0,
          xp: userProgress.xp || 0,
          hasCompletedMission2: (userProgress.current_mission || 0) >= 2,
          hasCompletedMission3: (userProgress.current_mission || 0) >= 3,
          createdAt: new Date().toISOString(),
        };
        setUserData(basicUserData);
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      if (!userProgress) {
        console.warn(
          `⚠️ [UserContext] Failed to get user data, reason: ${reason}`
        );

        // Fallback to basic data for other reasons - prioritize user_profiles over Google metadata
        let avatar = "";
        
        // First try user_profiles table (user's selected avatar)
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('avatar')
            .eq('user_id', user.id)
            .single();
          
          if (profile?.avatar) {
            avatar = profile.avatar;
            console.log("✅ [UserContext] Found user-selected avatar in user_profiles (error fallback):", avatar);
          }
        } catch (profileError) {
          console.log("🔍 [UserContext] No avatar in user_profiles (error fallback), checking Google metadata");
        }
        
        // If no user-selected avatar, fall back to Google metadata
        if (!avatar) {
          avatar = user.user_metadata?.avatar_url || user.user_metadata?.avatar || "";
          if (avatar) {
            console.log("✅ [UserContext] Using Google profile image (error fallback):", avatar);
          }
        }
        
        // Use default avatar if still none found
        if (!avatar) {
          avatar = "Avatar05.png"; // Default avatar (without leading slash)
          console.log("✅ [UserContext] Using default avatar (error fallback):", avatar);
        }
        
        // Get full name from user_profiles table if available
        let fullName = user.user_metadata?.full_name || "";
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('full_name')
            .eq('user_id', user.id)
            .single();
          
          if (profile?.full_name) {
            fullName = profile.full_name;
            console.log("✅ [UserContext] Found full_name in user_profiles (error fallback):", fullName);
          }
        } catch (profileError) {
          console.log("🔍 [UserContext] No full_name in user_profiles (error fallback), using metadata");
        }

        basicUserData = {
          _id: user.id,
          email: user.email || "",
          name: fullName,
          phone: user.user_metadata?.phone || "",
          age: user.user_metadata?.age || 0,
          avatar: avatar,
          isNewUser: true,
          missionProgress: 0,
          xp: 0,
          hasCompletedMission2: false,
          hasCompletedMission3: false,
          createdAt: new Date().toISOString(),
        };
      } else {
        // Get avatar with fallback - prioritize user_profiles over Google metadata
        let avatar = "";
        
        // First try user_profiles table (user's selected avatar)
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('avatar')
            .eq('user_id', user.id)
            .single();
          
          if (profile?.avatar) {
            avatar = profile.avatar;
            console.log("✅ [UserContext] Found user-selected avatar in user_profiles (success fallback):", avatar);
          }
        } catch (profileError) {
          console.log("🔍 [UserContext] No avatar in user_profiles (success fallback), checking Google metadata");
        }
        
        // If no user-selected avatar, fall back to Google metadata
        if (!avatar) {
          avatar = user.user_metadata?.avatar_url || user.user_metadata?.avatar || "";
          if (avatar) {
            console.log("✅ [UserContext] Using Google profile image (success fallback):", avatar);
          }
        }
        
        // Use default avatar if still none found
        if (!avatar) {
          avatar = "Avatar05.png"; // Default avatar (without leading slash)
          console.log("✅ [UserContext] Using default avatar (success fallback):", avatar);
        }
        
        // Get full name from user_profiles table if available
        let fullName = user.user_metadata?.full_name || "";
        try {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('full_name')
            .eq('user_id', user.id)
            .single();
          
          if (profile?.full_name) {
            fullName = profile.full_name;
            console.log("✅ [UserContext] Found full_name in user_profiles (success fallback):", fullName);
          }
        } catch (profileError) {
          console.log("🔍 [UserContext] No full_name in user_profiles (success fallback), using metadata");
        }

        basicUserData = {
          _id: user.id,
          email: user.email || "",
          name: fullName,
          phone: user.user_metadata?.phone || "",
          age: user.user_metadata?.age || 0,
          avatar: avatar,
          isNewUser: true,
          missionProgress: userProgress.current_mission || 0,
          xp: userProgress.xp || 0,
          hasCompletedMission2: (userProgress.current_mission || 0) >= 2,
          hasCompletedMission3: (userProgress.current_mission || 0) >= 3,
          createdAt: new Date().toISOString(),
        };
        console.log(
          `✅ [UserContext] User data loaded (${reason}):`,
          basicUserData
        );
      }

      console.log("✅ [UserContext] Setting user data:", basicUserData);
      setUserData(basicUserData);
      setLoading(false);
      setCheckingAuth(false);
      console.log("✅ [UserContext] User data load complete");
      clearTimeout(overallTimeout);
    } catch (error) {
      clearTimeout(overallTimeout);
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
        
        // Try to get user data from localStorage
        const storedName = typeof window !== 'undefined' ? localStorage.getItem('name') : null;
        const storedEmail = typeof window !== 'undefined' ? localStorage.getItem('email') : null;
        const storedAvatar = typeof window !== 'undefined' ? localStorage.getItem('avatar') : null;
        
        console.log("🔍 [UserContext] Fallback - localStorage data:", {
          name: storedName,
          email: storedEmail,
          avatar: storedAvatar,
        });
        
        const fallbackData: UserData = {
          _id: existingUid || "unknown-user",
          email: storedEmail || "user@example.com", // Use localStorage email if available
          name: storedName || "User", // Use localStorage name if available
          phone: "",
          age: 0,
          avatar: storedAvatar || "Avatar05.png", // Use localStorage avatar if available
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
        clearTimeout(overallTimeout);
      } catch (fallbackError) {
        console.error("❌ [UserContext] Failed to create fallback data:", fallbackError);
        setLoading(false);
        setCheckingAuth(false);
        clearTimeout(overallTimeout);
      }
    }
  }, []);

  // Expose refreshUserData globally for event listeners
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
            
            // Create minimal user data from session to show UI
            const fallbackData: UserData = {
              _id: session.user.id,
              email: session.user.email || "",
              name: session.user.user_metadata?.full_name || "User",
              phone: session.user.user_metadata?.phone || "",
              age: session.user.user_metadata?.age || 0,
              avatar: session.user.user_metadata?.avatar || "/Avatar01.png",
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
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Session check timeout')), 5000)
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
            // Try to load user data with reduced timeout
            const loadPromise = loadUserData(session.user.id);
            const loadTimeout = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Load timeout')), 10000)
            );
            
            await Promise.race([loadPromise, loadTimeout]);
            console.log("✅ [UserContext] User data loaded successfully on mount");
          } catch (loadError) {
            console.error("❌ [UserContext] Failed to load data on mount:", loadError);
            
            // Create fallback data from session
            const fallbackData: UserData = {
              _id: session.user.id,
              email: session.user.email || "",
              name: session.user.user_metadata?.full_name || "User",
              phone: session.user.user_metadata?.phone || "",
              age: session.user.user_metadata?.age || 0,
              avatar: session.user.user_metadata?.avatar || "/Avatar01.png",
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
