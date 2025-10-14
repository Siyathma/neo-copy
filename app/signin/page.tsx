"use client";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function SignIn() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Check if user is already authenticated on mount
  useEffect(() => {
    checkExistingAuth();

    // Check for error messages from OAuth callback
    const errorParam = searchParams.get("error");
    if (errorParam) {
      const decodedError = decodeURIComponent(errorParam);
      // Provide more user-friendly error messages
      if (decodedError.includes('Flow state not found')) {
        setError('Authentication session expired. Please try signing in again.');
      } else {
        setError(decodedError);
      }
      
      // Auto-clear error after 5 seconds
      setTimeout(() => {
        setError('');
      }, 5000);
    }
  }, [searchParams]);

  const checkExistingAuth = async () => {
    try {
      console.log("🔍 [Sign In] Checking for existing session...");
      
      // Use environment-aware timeout (longer in production for AWS)
      const timeoutMs = process.env.NODE_ENV === 'production' ? 15000 : 5000; // 15s prod, 5s dev
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Session check timeout')), timeoutMs)
      );
      
      const userPromise = supabase.auth.getUser();
      
      const result = await Promise.race([userPromise, timeoutPromise]) as any;
      const { data: { user }, error } = result;
      
      console.log("🔍 [Sign In] Auth check:", {
        hasUser: !!user,
        userId: user?.id,
        error: error?.message,
        timeoutMs,
      });
      
      // REMOVED AUTO-REDIRECT - User requested this
      // Just show sign-in form whether logged in or not
      console.log("🔍 [Sign In] Showing sign-in form (auto-redirect disabled)");
    } catch (err) {
      if (err instanceof Error && err.message.includes('timeout')) {
        const timeoutMs = process.env.NODE_ENV === 'production' ? 15000 : 5000;
        console.error(`❌ [Sign In] Session check timeout after ${timeoutMs}ms`);
      } else {
        console.error("❌ [Sign In] Session check error:", err);
      }
      // Show sign-in form anyway
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const checkUserProfileAndRedirect = async (user: any) => {
    try {
      console.log("🔄 [Sign In] Checking profile for user:", user.id);
      
      // Check if user profile exists - FIX: use user_id not id
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("user_id", user.id)  // Changed from "id" to "user_id"
        .single();

      console.log("🔍 [Sign In] Profile query result:", {
        hasProfile: !!profile,
        errorMessage: profileError?.message,
        errorCode: profileError?.code,
        errorDetails: profileError?.details,
      });

      if (profileError && profileError.code === "PGRST116") {
        // No profile exists - this is a first-time user
        console.log("🆕 [Sign In] First-time user detected (no profile)");

        // Check if this is a Google user (has provider metadata)
        if (user.app_metadata?.provider === "google") {
          console.log("🆕 [Sign In] Google user - redirecting to home");
          router.push("/home");
        } else {
          console.log("🆕 [Sign In] Email user - redirecting to signup flow");
          router.push("/signup/avatar");
        }
      } else if (profileError) {
        // Some other error
        console.error("❌ [Sign In] Profile query error:", profileError);
        console.log("⚠️ [Sign In] Redirecting to home despite error");
        router.push("/home");
      } else if (profile) {
        // Profile exists, redirect to home
        console.log("✅ [Sign In] Existing user with profile");
        console.log("🔍 [Sign In] Profile:", {
          name: profile.full_name,
          email: profile.email,
        });
        console.log("✅ [Sign In] Redirecting to /home");
        router.push("/home");
      } else {
        console.warn("⚠️ [Sign In] No profile and no error - redirecting to home");
        router.push("/home");
      }
    } catch (err) {
      console.error("❌ [Sign In] Exception while checking profile:", err);
      // On error, redirect to home as fallback
      console.log("⚠️ [Sign In] Redirecting to home after exception");
      router.push("/home");
    }
  };

  // Google Sign In function
  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);

    try {
      const redirectUrl = `${window.location.origin}/auth/callback`;
      console.log("🔍 [Google Sign In] Starting OAuth flow...");
      console.log(
        "🔍 [Google Sign In] Current origin:",
        window.location.origin
      );
      console.log("🔍 [Google Sign In] Redirect URL:", redirectUrl);
      console.log(
        "🔍 [Google Sign In] Supabase URL:",
        process.env.NEXT_PUBLIC_SUPABASE_URL
      );
      console.log(
        "🔍 [Google Sign In] Has Anon Key:",
        !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      );

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
          skipBrowserRedirect: false,
        },
      });

      if (error) {
        console.error("❌ [Google Sign In] OAuth initiation error:", error);
        console.error("❌ [Google Sign In] Error details:", {
          message: error.message,
          status: error.status,
          name: error.name,
        });
        setError(`Google sign-in failed: ${error.message}`);
      } else {
        console.log("✅ [Google Sign In] OAuth initiated successfully");
        console.log("✅ [Google Sign In] Response data:", {
          provider: data?.provider,
          url: data?.url ? "URL generated" : "No URL",
        });

        // The browser should redirect automatically
        // If we're still here after 5 seconds, something went wrong
        setTimeout(() => {
          if (!error) {
            console.log(
              "⚠️ [Google Sign In] Still on page after 5 seconds - redirect may have failed"
            );
            setError(
              "Redirect to Google failed. Please check if popups are blocked."
            );
            setGoogleLoading(false);
          }
        }, 5000);
      }
    } catch (err) {
      console.error("❌ [Google Sign In] Unexpected error:", err);
      const errorMsg = err instanceof Error ? err.message : String(err);
      setError(`An unexpected error occurred: ${errorMsg}`);
      setGoogleLoading(false);
    }
  };

  // Sign in function following Supabase tutorial
  async function signInWithEmail() {
    if (!email || !password) {
      setError("Please enter both email and password");
      return;
    }

    // Basic email validation
    if (!email.includes("@") || !email.includes(".")) {
      setError("Please enter a valid email address");
      return;
    }

    // Basic password validation
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log("🔐 Attempting sign in with:", {
        email,
        passwordLength: password.length,
      });

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });

      if (error) {
        console.error("❌ Sign in error:", error);
        console.error("❌ Error details:", {
          message: error.message,
          status: error.status,
          name: error.name,
        });
        setError(error.message);
        return;
      }

      if (data.user) {
        console.log("✅ Sign in successful:", data.user.email);

        // Check if user profile exists and redirect accordingly
        await checkUserProfileAndRedirect(data.user);
      }
    } catch (err) {
      console.error("❌ Unexpected error during sign in:", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signInWithEmail();
  };

  const handleSignUp = () => {
    // Clear any OAuth-related state when switching to email signup
    setError(null);
    setGoogleLoading(false);
    router.push("/signup");
  };

  // Function to check if user exists (for debugging)
  const checkUserExists = async () => {
    if (!email) {
      setError("Please enter an email first");
      return;
    }

    try {
      const { data, error } = await supabase.auth.admin.listUsers();
      if (error) {
        console.log("❌ Admin check failed:", error.message);
        return;
      }

      const userExists = data.users.some(
        (user) => user.email === email.trim().toLowerCase()
      );
      console.log(`👤 User ${email} exists:`, userExists);

      if (userExists) {
        setError("User exists but sign in failed. Check your password.");
      } else {
        setError("User not found. Please sign up first.");
      }
    } catch (err) {
      console.log("❌ User check failed:", err);
    }
  };

  // Function to handle switching to email login
  const handleSwitchToEmail = () => {
    setError(null);
    setGoogleLoading(false);
    setEmail("");
    setPassword("");
    setLoading(false);
    // Focus on email input for better UX
    const emailInput = document.getElementById("email");
    if (emailInput) {
      emailInput.focus();
    }
  };

  return (
    <div className="w-screen h-screen bg-[#F8F9FC] flex items-center justify-center overflow-hidden">
      {/* Logo */}
      <div className="absolute ml-12 mt-8 top-8 left-8 z-30">
        <Image
          src="/side-logo.png"
          alt="BuddyNeo Logo"
          width={400}
          height={75}
          style={{ maxWidth: "100%", height: "auto" }}
        />
      </div>

      <div className="w-full h-full max-w-full max-h-full bg-[#F8F9FC] flex items-center justify-center relative p-8">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-full max-w-[500px] px-4 z-10">
          {/* Sign In Form */}
          <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-extrabold text-[#222E3A] mb-2">
                Welcome Back!
              </h1>
              <p className="text-gray-600 mb-4">
                Sign in to your BuddyNeo account
              </p>
              <p className="text-sm text-gray-500">
                Choose your preferred sign-in method below
              </p>
            </div>

            {/* Google Sign In Button */}
            <button
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="w-full rounded-full py-3 text-lg font-bold font-poppins bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-300 hover:border-gray-400 transition-colors flex items-center justify-center gap-3 mb-6"
              aria-label="Sign in with Google"
              type="button"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <g>
                  <path
                    d="M36.545 20.233c0-1.36-.122-2.36-.388-3.393H20.204v6.16h9.32c-.188 1.52-1.2 3.8-3.45 5.34l-.032.21 5.012 3.89.348.034c3.19-2.94 5.033-7.27 5.033-12.24z"
                    fill="#4285F4"
                  />
                  <path
                    d="M20.204 37c4.56 0 8.39-1.5 11.187-4.09l-5.33-4.14c-1.44 1.02-3.38 1.74-5.857 1.74-4.48 0-8.28-2.94-9.64-7.01l-.198.017-5.22 4.06-.068.19C7.66 33.36 13.48 37 20.204 37z"
                    fill="#34A853"
                  />
                  <path
                    d="M10.564 23.5c-.36-1.02-.57-2.12-.57-3.24 0-1.12 .21-2.22 .55-3.24l-.01-.217-5.29-4.13-.173 .08A16.77 16.77 0 003.204 20.26c0 2.7 .66 5.25 1.82 7.49l5.74-4.25z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M20.204 11.96c3.17 0 5.31 1.36 6.53 2.5l4.77-4.65C28.58 6.97 24.76 5 20.204 5c-6.72 0-12.54 3.64-15.27 8.97l5.87 4.55c1.36-4.07 5.16-7.01 9.64-7.01z"
                    fill="#EB4335"
                  />
                </g>
              </svg>
              <span>
                {googleLoading ? "Signing in..." : "Sign in with Google"}
              </span>
            </button>

            {/* Divider */}
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">
                  Or continue with email
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email Input */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00AEEF] focus:border-transparent transition-colors"
                  placeholder="Enter your email"
                  required
                />
              </div>

              {/* Password Input */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00AEEF] focus:border-transparent transition-colors pr-12"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-red-100 border border-red-300 rounded-lg text-red-700 text-sm text-center">
                  {error}
                </div>
              )}

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#F28B20] hover:bg-[#FF5900] text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>

            {/* Sign Up Link */}
            <div className="text-center mt-6">
              <p className="text-gray-600">
                Don&apos;t have an account?{" "}
                <button
                  onClick={handleSignUp}
                  className="text-[#00AEEF] hover:text-[#0088CC] font-medium transition-colors"
                >
                  Sign up here
                </button>
              </p>
            </div>

            {/* Switch Login Methods */}
            <div className="text-center mt-4">
              <p className="text-gray-600 text-sm">
                Want to try a different method?{" "}
                <button
                  onClick={handleSwitchToEmail}
                  className="text-[#00AEEF] hover:text-[#0088CC] font-medium transition-colors"
                >
                  Clear form
                </button>
              </p>
            </div>

            {/* Forgot Password */}
            <div className="text-center mt-4">
              <button className="text-gray-500 hover:text-gray-700 text-sm transition-colors">
                Forgot your password?
              </button>
            </div>

            {/* Debug Button - Remove this in production */}
            <div className="text-center mt-2">
              <button
                type="button"
                onClick={checkUserExists}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                Debug: Check if user exists
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
