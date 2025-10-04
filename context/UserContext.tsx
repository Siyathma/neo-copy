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

  // Helper function to load user data (shared by both SIGNED_IN and existing session)
  const loadUserData = useCallback(async () => {
    try {
      setCheckingAuth(true);

      const {
        userData: userProgress,
        ensured,
        reason,
      } = await ensureUserDataAndGet();

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        console.log("❌ [UserContext] No user found during data load");
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      let basicUserData: UserData;

      if (!userProgress) {
        console.warn(
          `⚠️ [UserContext] Failed to get user data, reason: ${reason}`
        );
        // Fallback to basic data
        basicUserData = {
          _id: user.id,
          email: user.email || "",
          name: user.user_metadata?.full_name || "",
          phone: user.user_metadata?.phone || "",
          age: user.user_metadata?.age || 0,
          avatar: user.user_metadata?.avatar || "",
          isNewUser: true,
          missionProgress: 0,
          xp: 0,
          hasCompletedMission2: false,
          hasCompletedMission3: false,
          createdAt: new Date().toISOString(),
        };
      } else {
        basicUserData = {
          _id: user.id,
          email: user.email || "",
          name: user.user_metadata?.full_name || "",
          phone: user.user_metadata?.phone || "",
          age: user.user_metadata?.age || 0,
          avatar: user.user_metadata?.avatar || "",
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

      setUserData(basicUserData);
      setLoading(false);
      setCheckingAuth(false);
    } catch (progressError) {
      console.error(
        "❌ [UserContext] Failed to get user progress:",
        progressError
      );
      setLoading(false);
      setCheckingAuth(false);
    }
  }, []);

  // Load existing user data on mount - only after SIGNED_IN event
  useEffect(() => {
    let unsub: (() => void) | undefined;
    let hasHandledAuth = false; // Prevent duplicate loadUserData calls
    let loadAttempted = false;

    // Wait for SIGNED_IN reliably to avoid pre-auth calls during signup
    const { data: sub } = supabase.auth.onAuthStateChange(async (event) => {
      console.log(`🔄 [UserContext] Auth state changed: ${event}`);

      if (event === "SIGNED_IN" && !loadAttempted) {
        // Check if we're on the OAuth callback route - if so, skip heavy loading
        const isOAuthCallback =
          typeof window !== "undefined" &&
          window.location.pathname === "/auth/callback";

        if (isOAuthCallback) {
          console.log(
            "🔄 [UserContext] SIGNED_IN on OAuth callback, deferring load to next page"
          );
          // Set minimal state to allow callback page to proceed
          setLoading(false);
          setCheckingAuth(false);
          // Don't set loadAttempted - let the next page load the data
          return;
        }

        loadAttempted = true;
        hasHandledAuth = true;
        console.log(
          "✅ [UserContext] SIGNED_IN event detected, loading user data..."
        );
        await loadUserData();
      }

      if (event === "SIGNED_OUT") {
        console.log("❌ [UserContext] SIGNED_OUT event detected");
        hasHandledAuth = false;
        loadAttempted = false;
        setUserData(null);
        setLoading(false);
        setCheckingAuth(false);
      }
    });

    unsub = () => sub.subscription.unsubscribe();

    // Check for existing session on mount (for page refreshes) after a delay
    // Production needs more time than localhost for session propagation
    const timeoutId = setTimeout(async () => {
      // Skip on OAuth callback route - let it handle its own redirect
      const isOAuthCallback =
        typeof window !== "undefined" &&
        window.location.pathname === "/auth/callback";

      if (isOAuthCallback) {
        console.log(
          "🔄 [UserContext] On OAuth callback, skipping session load"
        );
        setLoading(false);
        setCheckingAuth(false);
        return;
      }

      if (!loadAttempted) {
        console.log(
          "🔄 [UserContext] Checking for existing session after delay..."
        );
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          loadAttempted = true;
          hasHandledAuth = true;
          console.log("✅ [UserContext] Existing session found on mount");
          await loadUserData();
        } else {
          console.log("❌ [UserContext] No existing session found on mount");
          setLoading(false);
          setCheckingAuth(false);
        }
      } else {
        console.log(
          "🔄 [UserContext] Load already attempted, skipping session check"
        );
      }
    }, 300);

    return () => {
      unsub?.();
      clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount - loadUserData is stable

  const checkAuthSimple = useCallback(async () => {
    // This function is now deprecated - we use onAuthStateChange instead
    console.log(
      "⚠️ [UserContext] checkAuthSimple called - this should not happen"
    );
  }, []);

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
      window.location.href = "/";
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
        refreshUserData: checkAuthSimple,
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
