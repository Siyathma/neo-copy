"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function OAuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("Processing authentication...");

  const addDebug = (msg: string) => {
    console.log(msg);
    // Only log to console, don't show in UI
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
          }, 2000);
          return;
        }

        // Check if we have an authorization code
        if (!urlParams.code) {
          addDebug("❌ [OAuth Callback] No authorization code in URL");
          setStatus("No authorization code received");
          setTimeout(() => {
            router.push("/signin?error=No authorization code received");
          }, 2000);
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
          }, 2000);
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
            }, 2000);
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

        // Redirect all users to home page after successful Google login
        if (user) {
          addDebug(
            "✅ [OAuth Callback] Authentication successful, waiting for session to stabilize..."
          );
          setStatus("Welcome! Setting up your account...");

          // Wait a bit longer for the session to be fully established
          // This prevents race conditions with BasicAuthGuard
          setTimeout(async () => {
            try {
              // Double-check that session is still valid
              const { data: sessionCheck } = await supabase.auth.getSession();
              if (sessionCheck?.session?.user) {
                addDebug(
                  "✅ [OAuth Callback] Session confirmed, redirecting to home"
                );
                setStatus("Welcome! Redirecting to home...");
                router.push("/home");
              } else {
                addDebug(
                  "❌ [OAuth Callback] Session lost during wait, redirecting to signin"
                );
                router.push("/signin?error=Session expired during setup");
              }
            } catch (error) {
              addDebug(
                "❌ [OAuth Callback] Error during session check: " + error
              );
              router.push("/signin?error=Authentication setup failed");
            }
          }, 3000); // Increased from 1000ms to 3000ms
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        addDebug("❌ [OAuth Callback] Unexpected error: " + errorMsg);
        console.error("❌ [OAuth Callback] Full error:", err);
        setStatus("An unexpected error occurred");
        setTimeout(() => {
          router.push(`/signin?error=${encodeURIComponent(errorMsg)}`);
        }, 2000);
      }
    };

    handleOAuthCallback();
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] p-4">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">BuddyNeo</h1>
        <p className="text-gray-600 text-lg">{status}</p>
      </div>
    </div>
  );
}
