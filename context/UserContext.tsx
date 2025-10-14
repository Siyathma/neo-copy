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
    // ⚠️ CRITICAL: Check environment variables FIRST (AWS Amplify issue detection)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    console.log("🔍 [UserContext] IMMEDIATE Environment check:", {
      hasSupabaseUrl: !!supabaseUrl,
      supabaseUrlPreview: supabaseUrl ? supabaseUrl.substring(0, 30) + '...' : 'MISSING',
      hasAnonKey: !!supabaseKey,
      anonKeyLength: supabaseKey?.length || 0,
      nodeEnv: process.env.NODE_ENV,
      isProduction: process.env.NODE_ENV === 'production',
      hostname: typeof window !== 'undefined' ? window.location.hostname : 'unknown',
    });

    // ⚠️ CRITICAL: Stop immediately if environment variables are missing
    if (!supabaseUrl || !supabaseKey) {
      console.error("❌❌❌ [UserContext] CRITICAL ERROR: Supabase environment variables are MISSING!");
      console.error("❌ This is a deployment configuration issue.");
      console.error("❌ Environment variables found:", {
        NEXT_PUBLIC_SUPABASE_URL: supabaseUrl ? 'SET' : 'MISSING',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseKey ? 'SET' : 'MISSING',
      });
      
      if (process.env.NODE_ENV === 'production') {
        console.error("❌ AWS AMPLIFY FIX REQUIRED:");
        console.error("❌ 1. Go to AWS Amplify Console");
        console.error("❌ 2. Select your app");
        console.error("❌ 3. Go to: App settings → Environment variables");
        console.error("❌ 4. Add: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY");
        console.error("❌ 5. Redeploy your app");
      }
      
      // Create emergency fallback data to prevent infinite loading
      const emergencyData: UserData = {
        _id: existingUid || "env-error-user",
        email: "error@config.issue",
        name: "Configuration Error",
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
      
      setUserData(emergencyData);
      setLoading(false);
      setCheckingAuth(false);
      return;
    }

    console.log("✅ [UserContext] Environment variables confirmed - proceeding with data load");
    
    // Add overall timeout wrapper to prevent infinite hanging
    const overallTimeout = setTimeout(() => {
      logWithContext('error', "[UserContext] Overall timeout - loadUserData took too long");
      setLoading(false);
      setCheckingAuth(false);
    }, CONFIG.timeouts.overall);

    try {
      console.log("🚀 [UserContext] loadUserData function called with existingUid:", existingUid);
      setCheckingAuth(true);
      console.log("🔄 [UserContext] Starting user data load...");

      // AWS/Production specific checks
      if (process.env.NODE_ENV === 'production' && (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
        console.error("❌ [UserContext] CRITICAL: Missing Supabase environment variables in production!");
        console.error("❌ [UserContext] This will cause profile sync issues on AWS deployment");
        console.error("❌ [UserContext] Go to AWS Amplify Console → App Settings → Environment Variables");
        console.error("❌ [UserContext] Add: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY");
      }

      // Simplified approach: Try direct query immediately with fallback
      console.log("🔄 [UserContext] Attempting direct query immediately...");
      
      // Get current session with timeout
      console.log(`🔍 [UserContext] Getting session with timeout (${CONFIG.timeouts.sessionCheck}ms)...`);
      const sessionPromise = supabase.auth.getSession();
      const sessionTimeoutPromise = createTimeout(
        CONFIG.timeouts.sessionCheck,
        "Session check timeout"
      );
      
      let session, sessionError;
      try {
        console.log("⏱️ [UserContext] Starting Promise.race for session check...");
        const result = await Promise.race([sessionPromise, sessionTimeoutPromise]) as any;
        console.log("✅ [UserContext] Promise.race completed for session check");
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
        return;
      }

      if (sessionError || !session || !session.user) {
        console.error("❌ [UserContext] No valid session");
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      // Try direct query with the session we already have
      console.log("🔄 [UserContext] Attempting direct user_data query...");

      try {
        const userId = session.user.id;
        console.log("🔍 [UserContext] User ID from session:", userId);

        // Add timeout to the direct query
        console.log(`🔍 [UserContext] Attempting direct query with ${CONFIG.timeouts.directQuery}ms timeout...`);
        console.log("🔍 [UserContext] Query: SELECT * FROM user_data WHERE id =", userId);
        
        const queryPromise = supabase
          .from('user_data')
          .select('*')
          .eq('id', userId)
          .single();
        const queryTimeoutPromise = createTimeout(
          CONFIG.timeouts.directQuery,
          "Direct query timeout"
        );

        console.log("⏱️ [UserContext] Starting Promise.race for user_data query...");
        const { data: userData, error: queryError } = await Promise.race([queryPromise, queryTimeoutPromise]) as any;
        console.log("✅ [UserContext] Promise.race completed for user_data query");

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

            // Use profile data from database as primary source, fallback to Google metadata
            const avatar = profileData?.avatar || session.user.user_metadata?.avatar_url || session.user.user_metadata?.avatar || "Avatar05.png";
            const fullName = profileData?.full_name || session.user.user_metadata?.full_name || session.user.user_metadata?.name || "";
            const phone = profileData?.phone || session.user.user_metadata?.phone || "";
            const age = profileData?.age || session.user.user_metadata?.age || 0;
            const bio = profileData?.bio || "";

            console.log("🔍 [UserContext] Final resolved data:", {
              avatar,
              fullName,
              phone,
              age,
              bio,
              fromProfile: !!profileData
            });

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
            setLoading(false);
            setCheckingAuth(false);
            return;
          }
      } catch (directQueryError) {
        console.warn("⚠️ [UserContext] Direct query failed, falling back to ensureUserDataAndGet:", directQueryError);
      }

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
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      if (!userProgress) {
        console.warn(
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
      
      setLoading(false);
      setCheckingAuth(false);
    } finally {
      clearTimeout(overallTimeout);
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
          console.warn("⚠️ [UserContext] Session check timeout - this is normal, continuing...");
        } else {
          console.error("❌ [UserContext] Session check error on mount:", err);
        }
        // Even with timeout/error, allow the app to continue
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