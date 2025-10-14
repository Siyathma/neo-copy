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
    if (!loading && !checkingAuth && !userData) {
      console.log(
        "🚫 [SimpleAuthGuard] No user data found, redirecting to:",
        redirectTo
      );
      router.push(redirectTo);
    }
  }, [loading, checkingAuth, userData, redirectTo, router]);

  // Show loading while UserContext is checking authentication
  if (loading || checkingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F8F9FC]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00AEEF] mx-auto mb-4"></div>
          <p className="text-[#666] text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // If no user data, don't render (will redirect)
  if (!userData) {
    return null;
  }

  return <>{children}</>;
}
