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

        // Give Supabase more time in production to process the OAuth callback
        await new Promise((resolve) => setTimeout(resolve, 2000));

        console.log("🔄 [OAuth Callback] Checking session...");

        // Add timeout for getSession in production
        const sessionPromise = supabase.auth.getSession();
        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Session check timeout")), 5000)
        );

        const { data: sessionData } = (await Promise.race([
          sessionPromise,
          timeout,
        ])) as any;

        if (!sessionData?.session?.user) {
          console.error("❌ [OAuth Callback] No session found after OAuth");
          router.push("/?error=Authentication failed");
          return;
        }

        const user = sessionData.session.user;
        console.log(
          "✅ [OAuth Callback] Authentication successful for user:",
          user.id
        );

        // Check if this is a first-time user by looking for a profile row
        setStatus("Checking profile...");
        let hasProfile = false;
        try {
          const { data: profileData, error } = await supabase
            .from("user_profiles")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

          hasProfile = !error && !!profileData;
          console.log("🔍 [OAuth Callback] Profile exists:", hasProfile);
        } catch (err) {
          console.error("❌ [OAuth Callback] Error checking profile:", err);
          hasProfile = false;
        }

        const isFirstTimeUser = !hasProfile;

        if (isFirstTimeUser) {
          console.log(
            "🆕 [OAuth Callback] New user, redirecting to signup flow"
          );

          // Store Google OAuth data for signup flow
          const googleName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.user_metadata?.display_name ||
            "User";
          const googleEmail = user.email || "";

          localStorage.setItem("isGoogleOAuth", "true");
          localStorage.setItem("googleOAuthName", googleName);
          localStorage.setItem("googleOAuthEmail", googleEmail);
          localStorage.setItem("signupEmail", googleEmail);
          localStorage.setItem("userEmail", googleEmail);

          setStatus("Redirecting to signup...");
          router.push("/signup/phone");
        } else {
          console.log(
            "🔄 [OAuth Callback] Returning user, redirecting to home"
          );
          setStatus("Redirecting to home...");

          // Trigger UserContext to reload data after navigation
          setTimeout(() => {
            console.log("🔄 [OAuth Callback] Triggering userDataReload event");
            window.dispatchEvent(new CustomEvent("userDataReload"));
          }, 500);

          router.push("/home");
        }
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
