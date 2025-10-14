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

  // Helper function to load user data (with localStorage caching)
  const loadUserData = useCallback(async (existingUid?: string) => {
    try {
      console.log(
        "🚀 [UserContext] loadUserData function called with existingUid:",
        existingUid
      );
      setCheckingAuth(true);
      console.log("🔄 [UserContext] Starting user data load...");

      // Get current session
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        console.log(
          "❌ [UserContext] No session found:",
          sessionError?.message
        );
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      const userId = session.user.id;
      console.log("✅ [UserContext] Session found:", userId);

      // Check localStorage cache first
      const cacheKey = `userData_${userId}`;
      const cachedData =
        typeof window !== "undefined" ? localStorage.getItem(cacheKey) : null;

      if (cachedData) {
        try {
          const parsedData = JSON.parse(cachedData);
          const cacheAge = Date.now() - parsedData.timestamp;
          const maxCacheAge = 24 * 60 * 60 * 1000; // 24 hours

          if (cacheAge < maxCacheAge) {
            console.log(
              "✅ [UserContext] Using cached user data (age:",
              Math.round(cacheAge / 1000 / 60),
              "minutes)"
            );
            setUserData(parsedData.userData);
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

      console.log("🔄 [UserContext] Fetching fresh data from database...");

      // Load user data from database
      const { userData, ensured, reason } = await ensureUserDataAndGet(userId);

      if (!userData) {
        console.warn("⚠️ [UserContext] No user data found:", reason);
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
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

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
    console.log("🔄 [UserContext] Logging out...");
    setLoading(true);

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
