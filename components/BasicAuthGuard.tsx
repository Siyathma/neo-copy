"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { CONFIG, createTimeout, logWithContext } from "@/lib/config";

interface BasicAuthGuardProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export default function BasicAuthGuard({
  children,
  redirectTo = "/",
}: BasicAuthGuardProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const checkAuth = async () => {
    try {
      console.log("🔄 [BasicAuthGuard] Checking authentication...");
      console.log("🔍 [BasicAuthGuard] Supabase client status:", {
        isDefined: !!supabase,
        hasAuth: !!supabase?.auth,
        url: process.env.NEXT_PUBLIC_SUPABASE_URL ? "Set" : "MISSING",
        key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Set" : "MISSING",
      });

      // Add timeout to prevent hanging (Supabase can be slow in production, especially AWS Amplify)
      logWithContext('log', `[BasicAuthGuard] Using ${CONFIG.timeouts.authGuard}ms timeout for auth check...`);
      const timeoutPromise = createTimeout(
        CONFIG.timeouts.authGuard,
        "Auth check timeout"
      );

      const authPromise = supabase.auth.getUser();

      const {
        data: { user },
        error,
      } = (await Promise.race([authPromise, timeoutPromise])) as any;

      if (!user || error) {
        console.log(
          "🚫 [BasicAuthGuard] User not authenticated or error:",
          error?.message || "no user",
          "- redirecting to:",
          redirectTo
        );
        window.location.replace(redirectTo);
        return;
      }

      console.log("✅ [BasicAuthGuard] User authenticated:", user.id);
      setIsAuthenticated(true);
      setIsChecking(false);
    } catch (err) {
      logWithContext('error', "[BasicAuthGuard] Auth check failed or timeout:", err);

      // EMERGENCY BYPASS: If timeout, allow access anyway if we have any session
      if (err instanceof Error && err.message.includes("timeout")) {
        logWithContext('warn', "[BasicAuthGuard] EMERGENCY BYPASS: Allowing access despite timeout");
        
        // Check localStorage for any session token
        const storedToken = typeof window !== 'undefined' ? 
          localStorage.getItem('sb-ylukbxkoijoaiuigoswk-auth-token') : null;
        
        if (storedToken) {
          logWithContext('warn', "[BasicAuthGuard] Found stored token, allowing access");
          setIsAuthenticated(true);
          setIsChecking(false);
          return;
        }
        
        // Last resort: Check if user was recently authenticated
        const lastAuth = typeof window !== 'undefined' ? 
          localStorage.getItem('last_user_id') : null;
        
        if (lastAuth) {
          logWithContext('warn', "[BasicAuthGuard] Found recent auth, allowing access");
          setIsAuthenticated(true);
          setIsChecking(false);
          return;
        }
      }

      window.location.replace(redirectTo);
    }
  };

  useEffect(() => {
    let mounted = true;

    const runAuthCheck = async () => {
      await checkAuth();

      // Failsafe: If still checking after 15 seconds, force resolution (increased for AWS Amplify)
      setTimeout(async () => {
        if (!mounted) return;

        console.warn(
          "⚠️ [BasicAuthGuard] Auth check timeout after 15s, forcing state resolution"
        );
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user && mounted) {
            console.log(
              "✅ [BasicAuthGuard] Failsafe found user, allowing access"
            );
            setIsAuthenticated(true);
            setIsChecking(false);
          } else if (mounted) {
            console.log(
              "🚫 [BasicAuthGuard] Failsafe found no user, redirecting"
            );
            window.location.replace(redirectTo);
          }
        } catch {
          if (mounted) {
            console.error("❌ [BasicAuthGuard] Failsafe failed, redirecting");
            window.location.replace(redirectTo);
          }
        }
      }, 15000); // 15s for AWS Amplify cold starts
    };

    runAuthCheck();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show loading
  if (isChecking || !isAuthenticated) {
    return (
      <div className="flex min-h-screen bg-[#F8F9FC] items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00AEEF] mx-auto mb-4"></div>
          <p className="text-lg text-[#222E3A]">Checking access...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
