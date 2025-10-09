"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function OAuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("Processing authentication...");
  const [debugInfo, setDebugInfo] = useState<string[]>([]);

  const addDebug = (msg: string) => {
    console.log(msg);
    setDebugInfo((prev) => [...prev, msg]);
  };

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        setStatus("Processing authentication...");

        // Debug: Log URL parameters
        const urlParams = {
          code: searchParams.get("code"),
          error: searchParams.get("error"),
          error_description: searchParams.get("error_description"),
          state: searchParams.get("state"),
        };
        addDebug(
          "🔍 [OAuth Callback] URL Parameters: " +
            JSON.stringify(urlParams, null, 2)
        );

        // Check for OAuth errors in URL
        if (urlParams.error) {
          const errorMsg = urlParams.error_description || urlParams.error;
          addDebug("❌ [OAuth Callback] OAuth error from URL: " + errorMsg);
          setStatus("Authentication failed: " + errorMsg);
          setTimeout(() => {
            router.push(`/signin?error=${encodeURIComponent(errorMsg)}`);
          }, 3000);
          return;
        }

        // Check if we have an authorization code
        if (!urlParams.code) {
          addDebug("❌ [OAuth Callback] No authorization code in URL");
          setStatus("No authorization code received");
          setTimeout(() => {
            router.push("/signin?error=No authorization code received");
          }, 3000);
          return;
        }

        addDebug(
          "🔄 [OAuth Callback] Authorization code found, exchanging for session..."
        );
        addDebug("🔄 [OAuth Callback] Current URL: " + window.location.href);
        addDebug("🔄 [OAuth Callback] Origin: " + window.location.origin);

        // Exchange code for session
        const { data, error } = await supabase.auth.getSession();

        addDebug(
          "🔄 [OAuth Callback] getSession response: " +
            JSON.stringify({
              hasData: !!data,
              hasSession: !!data?.session,
              hasUser: !!data?.session?.user,
              error: error?.message,
            })
        );

        if (error) {
          addDebug(
            "❌ [OAuth Callback] Session error: " + JSON.stringify(error)
          );
          setStatus("Session error: " + error.message);
          setTimeout(() => {
            router.push(`/signin?error=${encodeURIComponent(error.message)}`);
          }, 3000);
          return;
        }

        if (!data?.session?.user) {
          addDebug("❌ [OAuth Callback] No session found after OAuth");

          // Try to get user directly
          const { data: userData, error: userError } =
            await supabase.auth.getUser();
          addDebug(
            "🔄 [OAuth Callback] getUser response: " +
              JSON.stringify({
                hasUser: !!userData?.user,
                error: userError?.message,
              })
          );

          if (userData?.user) {
            addDebug(
              "✅ [OAuth Callback] User found via getUser, proceeding..."
            );
            // User exists, proceed with redirect
          } else {
            setStatus("No session found");
            setTimeout(() => {
              router.push("/signin?error=Authentication failed - no session");
            }, 3000);
            return;
          }
        }

        const user =
          data?.session?.user || (await supabase.auth.getUser()).data.user;
        addDebug(
          "✅ [OAuth Callback] Authentication successful for user: " +
            user?.email
        );
        addDebug(
          "🔄 [OAuth Callback] User provider: " + user?.app_metadata?.provider
        );

        setStatus("Redirecting...");

        // Check if user has a profile
        if (user) {
          const { data: profile, error: profileError } = await supabase
            .from("user_profiles")
            .select("*")
            .eq("id", user.id)
            .single();

          addDebug(
            "🔄 [OAuth Callback] Profile check: " +
              JSON.stringify({
                hasProfile: !!profile,
                error: profileError?.message,
                errorCode: profileError?.code,
              })
          );

          if (profileError && profileError.code === "PGRST116") {
            // No profile - first time user
            addDebug(
              "🆕 [OAuth Callback] First-time user, redirecting to home"
            );
            router.push("/home");
          } else if (profile) {
            // Existing user
            addDebug(
              "✅ [OAuth Callback] Existing user, redirecting to missions"
            );
            router.push("/missions");
          } else {
            // Some other error
            addDebug("⚠️ [OAuth Callback] Profile error, redirecting to home");
            router.push("/home");
          }
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        addDebug("❌ [OAuth Callback] Unexpected error: " + errorMsg);
        console.error("❌ [OAuth Callback] Full error:", err);
        setStatus("An unexpected error occurred");
        setTimeout(() => {
          router.push(`/signin?error=${encodeURIComponent(errorMsg)}`);
        }, 3000);
      }
    };

    handleOAuthCallback();
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg font-medium">{status}</p>
        </div>

        {/* Debug Information */}
        <div className="bg-gray-800 text-green-400 p-4 rounded-lg font-mono text-xs max-h-96 overflow-y-auto">
          <div className="font-bold mb-2">🐛 Debug Log:</div>
          {debugInfo.map((msg, idx) => (
            <div key={idx} className="mb-1 break-words">
              {msg}
            </div>
          ))}
        </div>

        <div className="mt-4 text-center text-sm text-gray-500">
          <p>
            If you see any errors above, please screenshot this page and report
            the issue.
          </p>
          <p className="mt-2">
            Current URL:{" "}
            {typeof window !== "undefined" ? window.location.href : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
