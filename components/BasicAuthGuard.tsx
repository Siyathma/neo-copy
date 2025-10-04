"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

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

      // Add aggressive timeout to prevent hanging (Supabase can hang in production)
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Auth check timeout")), 3000)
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
      console.error("❌ [BasicAuthGuard] Auth check failed or timeout:", err);
      window.location.replace(redirectTo);
    }
  };

  useEffect(() => {
    let mounted = true;

    const runAuthCheck = async () => {
      await checkAuth();

      // Failsafe: If still checking after 6 seconds, force resolution
      setTimeout(async () => {
        if (!mounted) return;

        console.warn(
          "⚠️ [BasicAuthGuard] Auth check timeout after 6s, forcing state resolution"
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
      }, 6000);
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
