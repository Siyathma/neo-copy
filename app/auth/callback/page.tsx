"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function OAuthCallback() {
  const router = useRouter();
  const [status, setStatus] = useState("Processing authentication...");

  useEffect(() => {
    console.log("🚀 [OAuth Callback] Component mounted");
    console.log("🔍 [OAuth Callback] Current URL:", window.location.href);

    let redirected = false;
    
    // Add failsafe timeout - increased for AWS performance
    const failsafeTimeout = setTimeout(() => {
      if (!redirected) {
        console.error("❌ [OAuth Callback] Failsafe timeout, redirecting to signin");
        window.location.href = "/signin?error=Authentication timeout";
      }
    }, 60000); // Increased to 60 seconds for AWS

    // Check for OAuth errors in URL first
    const searchParamsObj = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    const error = searchParamsObj.get("error") || hashParams.get("error");
    const errorDescription = searchParamsObj.get("error_description") || hashParams.get("error_description");
    
    if (error) {
      const errorMsg = errorDescription || error;
      console.error("❌ [OAuth Callback] OAuth error in URL:", errorMsg);
      setStatus("Authentication failed: " + errorMsg);
      redirected = true;
      setTimeout(() => {
        window.location.href = `/signin?error=${encodeURIComponent(errorMsg)}`;
      }, 2000);
      return () => clearTimeout(failsafeTimeout);
    }

    console.log("🔄 [OAuth Callback] Setting up auth state listener...");
    console.log("🔍 [OAuth Callback] Environment:", {
      nodeEnv: process.env.NODE_ENV,
      isProduction: process.env.NODE_ENV === 'production',
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Set' : 'Missing',
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    });

    // Listen for auth state changes - Supabase will automatically exchange the code
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("🔔 [OAuth Callback] Auth state changed:", event);
      console.log("🔍 [OAuth Callback] Session details:", {
        hasSession: !!session,
        userEmail: session?.user?.email,
        provider: session?.user?.app_metadata?.provider,
        userId: session?.user?.id,
      });
      
      if (event === 'SIGNED_IN' && session) {
        console.log("✅ [OAuth Callback] User signed in!");
        console.log("✅ [OAuth Callback] User:", session.user.email);
        console.log("✅ [OAuth Callback] Provider:", session.user.app_metadata?.provider);
        
        const userId = session.user.id;
        console.log("🔄 [OAuth Callback] Checking if user is new or existing...");
        
        // Check if this is a new or existing Google user
        const { data: existingProfile, error: profileCheckError } = await supabase
          .from('user_profiles')
          .select('user_id, phone, age')
          .eq('user_id', userId)
          .maybeSingle();
        
        const isExistingUser = existingProfile && !profileCheckError;
        const hasCompleteProfile = isExistingUser && existingProfile.phone && existingProfile.age;
        
        console.log("🔍 [OAuth Callback] User check result:", {
          isExistingUser,
          hasCompleteProfile,
          hasPhone: existingProfile?.phone ? 'YES' : 'NO',
          hasAge: existingProfile?.age ? 'YES' : 'NO'
        });
        
        if (isExistingUser && hasCompleteProfile) {
          // Existing user with complete profile - go directly to home
          setStatus("Welcome back! Redirecting to home...");
          console.log("✅ [OAuth Callback] Existing user - redirecting to home");
          setTimeout(() => {
            window.location.href = "/home";
          }, 500);
          redirected = true;
          return;
        }
        
        // New user or incomplete profile - continue with signup
        setStatus("Setting up your account...");
        console.log("🔄 [OAuth Callback] New user or incomplete profile - continuing with signup");
        
        try {
          // CRITICAL: user_data has FK to user_profiles - create profiles first!
          console.log("🔄 [OAuth Callback] Step 1: Ensuring user_profiles exists...");
          
          // Prepare profile data - omit age if not available to avoid constraint violation
          const profileData: any = {
            user_id: userId,
            email: session.user.email || '',
            full_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || '',
            avatar: session.user.user_metadata?.avatar_url || session.user.user_metadata?.avatar || 'Avatar05.png',
            phone: session.user.user_metadata?.phone || '',
          };
          
          // Only add age if it's a valid number >= 5 (database constraint)
          if (session.user.user_metadata?.age && session.user.user_metadata.age >= 5) {
            profileData.age = session.user.user_metadata.age;
          }
          
          const { error: profileError } = await supabase
            .from('user_profiles')
            .insert(profileData);
          
          // Ignore duplicate key error (23505) - profile might already exist
          if (profileError && 'code' in profileError && (profileError as { code?: string }).code !== '23505') {
            console.log("⚠️ [OAuth Callback] user_profiles insert issue:", profileError);
            // Continue anyway - might exist but RLS blocked us
          } else {
            console.log("✅ [OAuth Callback] user_profiles ensured (Step 1 complete)");
          }
          
          // Now check/create user_data (FK constraint now satisfied)
          console.log("🔄 [OAuth Callback] Step 2: Checking user_data...");
          const { data: existingData, error: checkError } = await supabase
            .from('user_data')
            .select('id')
            .eq('id', userId)
            .maybeSingle();

          if (
            !existingData ||
            (
              checkError &&
              typeof checkError === 'object' &&
              (checkError as { code?: string }).code === 'PGRST116'
            )
          ) {
            console.log("⚠️ [OAuth Callback] user_data doesn't exist, creating it now...");

            const { error: insertError } = await supabase
              .from('user_data')
              .insert({
                id: userId,
                current_mission: 0,
                xp: 0,
                total_time_spent: 0,
                k_level: 0
              });
            
            if (insertError && 'code' in insertError && (insertError as { code?: string }).code !== '23505') { // Ignore duplicate key error
              console.error("❌ [OAuth Callback] Failed to create user_data:", insertError);
            } else {
              console.log("✅ [OAuth Callback] user_data created successfully (Step 2 complete)");
            }
          } else {
            console.log("✅ [OAuth Callback] user_data already exists (Step 2 complete)");
          }
        } catch (err) {
          console.error("❌ [OAuth Callback] Error ensuring user_data:", err);
          // Continue anyway - UserContext will handle it
        }
        
        // For new Google users, redirect to phone page to complete signup
        setStatus("Success! Redirecting to complete your profile...");
        redirected = true;
        
        // Redirect to phone page for new Google users to complete signup
        setTimeout(() => {
          console.log("🔄 [OAuth Callback] New Google user - redirecting to phone page");
          window.location.href = "/signup/phone?fromGoogle=true";
        }, 500);
      } else if (event === 'SIGNED_OUT') {
        console.error("❌ [OAuth Callback] User signed out unexpectedly");
      }
    });

    // Also check if session already exists (in case the event already fired)
    const checkExistingSession = async () => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (redirected) return;
      
      try {
        // Add timeout for session check in production - increased for AWS
        const timeoutMs = process.env.NODE_ENV === 'production' ? 45000 : 5000;
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session check timeout')), timeoutMs)
        );
        
        const result = await Promise.race([sessionPromise, timeoutPromise]) as any;
        const { data: { session } } = result;
        
        console.log("🔍 [OAuth Callback] Checking existing session:", {
          hasSession: !!session,
          userEmail: session?.user?.email,
          timeoutMs,
        });
        
        if (session && !redirected) {
          console.log("✅ [OAuth Callback] Session already exists, redirecting...");
          setStatus("Success! Redirecting to home...");
          redirected = true;
          
          setTimeout(() => {
            console.log("🔄 [OAuth Callback] Redirecting to /home");
            window.location.href = "/home";
          }, 500);
        }
      } catch (err) {
        console.error("❌ [OAuth Callback] Session check failed:", err);
        // On timeout or error, still try to redirect to home after a delay
        if (!redirected) {
          console.log("⚠️ [OAuth Callback] Session check failed, but proceeding with redirect...");
          setStatus("Processing... Redirecting to home...");
          redirected = true;
          
          setTimeout(() => {
            console.log("🔄 [OAuth Callback] Fallback redirect to /home");
            window.location.href = "/home";
          }, 2000);
        }
      }
    };

    checkExistingSession();

    return () => {
      clearTimeout(failsafeTimeout);
      subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] p-4">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">BuddyNeo</h1>
        <p className="text-gray-600 text-lg">{status}</p>
        <p className="text-gray-400 text-sm mt-4">Please wait while we set up your account...</p>
      </div>
    </div>
  );
}
