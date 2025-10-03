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

      // Add timeout to prevent infinite checking
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Auth check timeout")), 5000)
      );

      const authPromise = supabase.auth.getUser();

      const {
        data: { user },
        error,
      } = (await Promise.race([authPromise, timeoutPromise])) as any;

      if (!user || error) {
        console.log(
          "🚫 [BasicAuthGuard] User not authenticated, redirecting to:",
          redirectTo
        );
        window.location.replace(redirectTo);
        return;
      }

      console.log("✅ [BasicAuthGuard] User authenticated:", user.id);
      setIsAuthenticated(true);
      setIsChecking(false);
    } catch (err) {
      console.error("❌ [BasicAuthGuard] Auth check failed:", err);
      window.location.replace(redirectTo);
    }
  };

  useEffect(() => {
    // Single auth check on mount
    checkAuth();

    // Failsafe: If still checking after 6 seconds, force redirect or allow through
    const failsafe = setTimeout(async () => {
      console.warn(
        "⚠️ [BasicAuthGuard] Auth check timeout after 6s, forcing state resolution"
      );
      // Try one more quick check
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          console.log(
            "✅ [BasicAuthGuard] Failsafe found user, allowing access"
          );
          setIsAuthenticated(true);
          setIsChecking(false);
        } else {
          console.log(
            "🚫 [BasicAuthGuard] Failsafe found no user, redirecting"
          );
          window.location.replace(redirectTo);
        }
      } catch {
        console.error("❌ [BasicAuthGuard] Failsafe failed, redirecting");
        window.location.replace(redirectTo);
      }
    }, 6000);

    return () => clearTimeout(failsafe);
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
