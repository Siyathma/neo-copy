"use client";

import { useUser } from "@/context/UserContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface SimpleAuthGuardProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export default function SimpleAuthGuard({
  children,
  redirectTo = "/",
}: SimpleAuthGuardProps) {
  const { userData, loading, checkingAuth } = useUser();
  const router = useRouter();

  useEffect(() => {
    // Only redirect if we've finished checking and there's no user data
    // Add a small delay to ensure UserContext has time to load data
    const timeoutId = setTimeout(() => {
      if (!loading && !checkingAuth && !userData) {
        console.log(
          "🚫 [SimpleAuthGuard] No user data found after timeout, redirecting to:",
          redirectTo
        );
        router.push(redirectTo);
      }
    }, 1000); // Give UserContext 1 second to load data

    return () => clearTimeout(timeoutId);
  }, [loading, checkingAuth, userData, redirectTo, router]);

  // Show loading while UserContext is checking authentication OR while userData is being loaded
  if (loading || checkingAuth || !userData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F8F9FC]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00AEEF] mx-auto mb-4"></div>
          <p className="text-[#666] text-lg">
            {loading || checkingAuth ? "Loading..." : "Loading user data..."}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
