"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function OAuthCallback() {
  const router = useRouter();
  const [status, setStatus] = useState("Processing authentication...");

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        setStatus("Processing authentication...");

        console.log("🔄 [OAuth Callback] Exchanging code for session...");

        // Minimal OAuth callback - just exchange code and redirect
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.error("❌ [OAuth Callback] Session error:", error);
          router.push("/?error=Authentication failed");
          return;
        }

        if (!data?.session?.user) {
          console.error("❌ [OAuth Callback] No session found after OAuth");
          router.push("/?error=Authentication failed");
          return;
        }

        console.log("✅ [OAuth Callback] Authentication successful");
        setStatus("Redirecting...");

        // Redirect to home for consistent user experience across all auth methods
        router.push("/home");
      } catch (err) {
        console.error("❌ [OAuth Callback] Unexpected error:", err);
        router.push("/?error=An unexpected error occurred");
      }
    };

    handleOAuthCallback();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">{status}</p>
      </div>
    </div>
  );
}
