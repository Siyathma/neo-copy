"use client";

import Image from "next/image";
import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";
import { APP_BASE_URL } from "@/lib/env";
import { useSidebar } from "@/context/SidebarContext";
import { supabase } from "@/lib/supabaseClient";

/** Vertical ellipsis icon */
const EllipsisV = ({ size = 20 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="10" cy="4" r="2" fill="#222E3A" />
    <circle cx="10" cy="10" r="2" fill="#222E3A" />
    <circle cx="10" cy="16" r="2" fill="#222E3A" />
  </svg>
);

/** Small check icon */
const CheckIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M5 12l4 4L19 6"
      stroke="#16a34a"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Small error icon */
const ErrorIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M12 9v4m0 4h.01M12 2a10 10 0 100 20 10 10 0 000-20z"
      stroke="#dc2626"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function SideNavbar({
  avatar,
  name,
  playgroundActive = true,
  onCollapse,
  onDashboardClick,
  dashboardActive = false,
}: {
  avatar?: string;
  name?: string;
  playgroundActive?: boolean;
  onCollapse?: (collapsed: boolean) => void;
  onDashboardClick?: () => void;
  dashboardActive?: boolean;
}) {
  const { registrationData, userData, updateUserData } = useUser();
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebar();
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);

  // Contact modal state
  const [contactOpen, setContactOpen] = useState(false);
  const [contactEmail, setContactEmail] = useState<string>("");
  const [contactMessage, setContactMessage] = useState<string>("");
  const [contactFile, setContactFile] = useState<File | null>(null);
  const [contactFileUrl, setContactFileUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendOk, setSendOk] = useState<string | null>(null);

  // Function to close contact modal and reset form
  const closeContactModal = () => {
    // Clean up object URL if it exists
    if (contactFileUrl) {
      try {
        URL.revokeObjectURL(contactFileUrl);
      } catch (error) {
        console.error("Error revoking object URL:", error);
      }
    }

    setContactOpen(false);
    setContactEmail("");
    setContactMessage("");
    setContactFile(null);
    setContactFileUrl(null);
    setSendError(null);
    setSendOk(null);
  };

  // localStorage-backed values
  const [lsName, setLsName] = useState<string | null>(null);
  const [lsAvatar, setLsAvatar] = useState<string | null>(null);

  // Supabase user data
  const [supabaseUserData, setSupabaseUserData] = useState<{
    full_name?: string;
    avatar?: string;
    email?: string;
  } | null>(null);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pathname = usePathname();
  const router = useRouter();
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const helpMenuRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLLabelElement>(null);

  // Fetch user data from Supabase table
  const fetchUserDataFromSupabase = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log("🔍 Fetching user data from Supabase...");

      // Get current authenticated user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        console.log("❌ No authenticated user found in Supabase Auth");
        setError("No authenticated user found");
        setLoading(false);
        return;
      }

      console.log("✅ Found authenticated user:", user.id);

      // Fetch user profile from user_profiles table
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name, avatar, email")
        .eq("user_id", user.id)
        .single();

      if (profileError) {
        console.error("❌ Error fetching user profile:", profileError);

        // If profile doesn't exist, try to get user metadata from auth
        if (profileError.code === "PGRST116") {
          console.log(
            "🔄 Profile not found, trying to get user metadata from auth..."
          );

          const userMetadata = user.user_metadata;
          if (userMetadata && (userMetadata.full_name || userMetadata.avatar)) {
            const fallbackProfile = {
              full_name: userMetadata.full_name || null,
              avatar: userMetadata.avatar || null,
              email: user.email,
            };
            setSupabaseUserData(fallbackProfile);
            console.log(
              "✅ Using fallback data from auth metadata:",
              fallbackProfile
            );
            setLoading(false);
            return;
          }
        }
        setError("Failed to load user profile");
        setLoading(false);
        return;
      }

      if (profile) {
        // Ensure avatar has proper path
        let avatarPath = profile.avatar;
        if (
          avatarPath &&
          !avatarPath.startsWith("/") &&
          !avatarPath.startsWith("http")
        ) {
          avatarPath = `/${avatarPath}`;
        }

        const updatedProfile = {
          ...profile,
          avatar: avatarPath,
        };

        setSupabaseUserData(updatedProfile);
        console.log("✅ User profile fetched from Supabase:", updatedProfile);

        // Update localStorage with Supabase data for consistency
        if (profile.full_name) {
          localStorage.setItem("name", profile.full_name);
        }
        if (profile.avatar) {
          localStorage.setItem("avatar", profile.avatar);
        }
        if (profile.email) {
          localStorage.setItem("email", profile.email);
        }
      } else {
        console.log("❌ No profile found for user");
        setError("No user profile found");
      }
    } catch (error) {
      console.error("❌ Error fetching user data from Supabase:", error);
      setError("Failed to load user data");
    } finally {
      setLoading(false);
    }
  };

  // Fetch user data when component mounts
  useEffect(() => {
    fetchUserDataFromSupabase();
  }, []);

  // Listen for profile updates from settings page
  useEffect(() => {
    const handleProfileUpdate = () => {
      console.log(
        "🔄 Profile update event received, refreshing sidebar data..."
      );
      fetchUserDataFromSupabase();
    };

    // Listen for custom event when profile is updated
    window.addEventListener("profileUpdated", handleProfileUpdate);

    return () => {
      window.removeEventListener("profileUpdated", handleProfileUpdate);
    };
  }, []);

  // Refresh data periodically to catch changes - increased interval to reduce excessive calls
  useEffect(() => {
    const interval = setInterval(() => {
      fetchUserDataFromSupabase();
    }, 60000); // Refresh every 60 seconds instead of 30

    return () => clearInterval(interval);
  }, []);

  // Try to create user profile if it doesn't exist
  const createUserProfileIfNeeded = async () => {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) return;

      // Check if profile exists
      const { data: existingProfile, error: profileCheckError } = await supabase
        .from("user_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileCheckError && profileCheckError.code === "PGRST116") {
        console.log("🔄 Creating missing user profile...");

        // Try to get data from localStorage or context
        const name =
          localStorage.getItem("name") ||
          userData?.name ||
          registrationData?.name;
        const avatar =
          localStorage.getItem("avatar") ||
          userData?.avatar ||
          registrationData?.avatar;
        const email =
          localStorage.getItem("email") ||
          userData?.email ||
          registrationData?.email;

        if (name && avatar && email) {
          const { data: newProfile, error: createError } = await supabase
            .from("user_profiles")
            .insert([
              {
                user_id: user.id,
                email: email,
                full_name: name,
                avatar: avatar,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            ])
            .select("full_name, avatar")
            .single();

          if (createError) {
            console.error("❌ Failed to create profile:", createError);
          } else {
            console.log("✅ Created user profile:", newProfile);
            setSupabaseUserData(newProfile);
          }
        }
      }
    } catch (error) {
      console.error("❌ Error creating user profile:", error);
    }
  };

  // Try to create profile after fetching data
  useEffect(() => {
    if (supabaseUserData === null) {
      // Wait a bit then try to create profile
      const timer = setTimeout(createUserProfileIfNeeded, 1000);
      return () => clearTimeout(timer);
    }
  }, [supabaseUserData]);

  // Debug contact modal state
  useEffect(() => {
    console.log("🔍 contactOpen state changed to:", contactOpen);
  }, [contactOpen]);

  // We'll use the user data from Supabase table (what user selected during signup)
  console.log("🔍 Using user data from Supabase table:", {
    supabaseUserData,
    userData,
    registrationData,
  });

  // ---- load from localStorage
  const refreshFromLocalStorage = () => {
    try {
      const n = localStorage.getItem("name");
      const a = localStorage.getItem("avatar");

      console.log("🔍 localStorage raw values:", { name: n, avatar: a });

      setLsName(n && n.trim() ? n.trim() : null);

      // normalize avatar path
      let av = a && a.trim() ? a.trim() : null;
      if (av) {
        if (!av.startsWith("/") && !av.startsWith("http")) av = `/${av}`;
        setLsAvatar(av);
      } else {
        setLsAvatar(null);
      }

      console.log("🔍 localStorage processed values:", {
        lsName: n && n.trim() ? n.trim() : null,
        lsAvatar: av,
      });

      // seed contact email from localStorage if present
      const e = localStorage.getItem("email");
      if (e && e.trim()) {
        setContactEmail(e.trim());
      }
    } catch (error) {
      console.error("❌ Error reading localStorage:", error);
    }
  };

  useEffect(() => {
    refreshFromLocalStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // refresh when window regains focus or another tab updates storage
  useEffect(() => {
    // const onFocus = () => refreshFromLocalStorage();
    const onStorage = () => refreshFromLocalStorage();
    const onAvatarChanged = (event: CustomEvent) => {
      console.log("🔄 Avatar changed event received:", event.detail);
      refreshFromLocalStorage();
    };

    // window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    window.addEventListener("avatarChanged", onAvatarChanged as EventListener);

    return () => {
      // window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(
        "avatarChanged",
        onAvatarChanged as EventListener
      );
    };
  }, []);

  // close menus on outside click / Esc
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!menuContainerRef.current?.contains(e.target as Node))
        setMenuOpen(false);
      if (!helpMenuRef.current?.contains(e.target as Node))
        setHelpMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setHelpMenuOpen(false);
        setContactOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // final sources (prefer Supabase table → context → localStorage → default)
  const userAvatar = (() => {
    // Priority: Supabase > localStorage > props > context > default
    if (supabaseUserData?.avatar) {
      return supabaseUserData.avatar;
    }
    if (lsAvatar) {
      return lsAvatar;
    }
    if (avatar) {
      return avatar;
    }
    if (userData?.avatar) {
      return userData.avatar;
    }
    if (registrationData?.avatar) {
      return registrationData.avatar;
    }
    return "/User.png";
  })();

  const userName = (() => {
    // Priority: Supabase > localStorage > props > context > default
    if (supabaseUserData?.full_name) {
      return supabaseUserData.full_name;
    }
    if (lsName) {
      return lsName;
    }
    if (name) {
      return name;
    }
    if (userData?.name) {
      return userData.name;
    }
    if (registrationData?.name) {
      return registrationData.name;
    }
    return "User";
  })();

  // Ensure avatar has proper path
  const finalAvatar = (() => {
    if (!userAvatar) return "/Avatar02.png";
    if (userAvatar.startsWith("/") || userAvatar.startsWith("http")) {
      return userAvatar;
    }
    return `/${userAvatar}`;
  })();

  const finalName = userName || "User";

  // Debug logging
  console.log("🔍 SideNavbar data sources:", {
    supabaseUserData,
    lsAvatar,
    lsName,
    userData: { avatar: userData?.avatar, name: userData?.name },
    registrationData: {
      avatar: registrationData.avatar,
      name: registrationData.name,
    },
    finalAvatar: finalAvatar,
    finalName: finalName,
  });

  // TEMPORARILY DISABLED: Mission 2 completion check - playground is now enabled from the beginning
  // TODO: Re-enable this logic if playground unlock is needed again
  // const hasCompletedMission2 = userData?.hasCompletedMission2 || false;

  const navItems = [
    {
      icon: "/home.svg",
      label: "Home",
      href: "/home",
      active: pathname === "/home",
    },
    {
      icon: "/missions.svg",
      label: "Missions",
      href: "/missions",
      active: pathname === "/missions",
    },
    {
      icon: "/progress.svg",
      label: "Progress",
      href: "/progress",
      active: pathname === "/progress",
    },
    // TEMPORARILY DISABLED: Playground unlock logic - playground is now always enabled
    // hasCompletedMission2
    //   ? {
    //       icon: "/playground.svg",
    //       label: "Playground",
    //       href: "/playground",
    //       active: pathname === "/playground",
    //     }
    //   : {
    //       icon: "/playground.svg",
    //       label: "Playground",
    //       href: "#",
    //       disabled: true as const,
    //     },
    {
      icon: "/playground.svg",
      label: "Playground",
      href: "/playground",
      active: pathname === "/playground",
    },
    // TEMPORARILY HIDDEN: Demo page - will be re-implemented later
    // TODO: Re-enable Demo page when needed
    // {
    //   icon: "/demo.svg",
    //   label: "Demo",
    //   href: "/demo",
    //   active: pathname === "/demo",
    // },
    {
      icon: "/projects.svg",
      label: "Projects",
      href: "/projects",
      active: pathname === "/projects",
    },
  ];

  const handleLogout = () => {
    updateUserData({});
    localStorage.clear();
    router.push(`${APP_BASE_URL}/`);
  };

  // FAQ and Contact Us click handlers with useCallback
  const handleFAQClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      console.log("🔍 FAQ clicked!");
      setHelpMenuOpen(false);
      console.log("🔍 Navigating to /faq...");
      router.push("/faq");
    },
    [router]
  );

  const handleContactClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      console.log("🔍 Contact Us clicked!");
      setHelpMenuOpen(false);
      console.log("🔍 Navigating to /contact...");
      router.push("/contact");
    },
    [router]
  );

  // Open contact modal from Help menu
  const openContact = () => {
    console.log("🔍 Contact Us clicked!");
    setHelpMenuOpen(false);
    setSendError(null);
    setSendOk(null);

    // Always refresh email from localStorage when opening modal
    const storedEmail = localStorage.getItem("email");
    console.log("🔍 Opening contact modal, stored email:", storedEmail);
    if (storedEmail && storedEmail.trim()) {
      setContactEmail(storedEmail.trim());
      console.log("✅ Set contact email to:", storedEmail.trim());
    } else {
      console.log("❌ No email found in localStorage");
    }

    console.log("🔍 Setting contactOpen to true");
    setContactOpen(true);
    console.log("🔍 contactOpen state should now be true");
  };

  // File selection
  const onFileChange = (file: File | null) => {
    // Clean up previous file URL if it exists
    if (contactFileUrl) {
      try {
        URL.revokeObjectURL(contactFileUrl);
      } catch (error) {
        console.error("Error revoking previous object URL:", error);
      }
    }

    if (!file) {
      setContactFile(null);
      setContactFileUrl(null);
      return;
    }
    // basic size/type checks (optional)
    if (!file.type.startsWith("image/")) {
      setSendError("Please upload an image (PNG/JPG/WebP).");
      return;
    }
    // ~5MB soft cap
    if (file.size > 5 * 1024 * 1024) {
      setSendError("Image is too large (max 5MB).");
      return;
    }
    setSendError(null);
    setContactFile(file);

    // Create and store object URL
    try {
      const objectUrl = URL.createObjectURL(file);
      setContactFileUrl(objectUrl);
    } catch (error) {
      console.error("Error creating object URL:", error);
      setSendError("Failed to process image file.");
    }
  };

  // Drag & drop handlers
  useEffect(() => {
    const el = dropRef.current;
    if (!el) return;
    const prevent = (ev: DragEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    const onDrop = (ev: DragEvent) => {
      prevent(ev);
      const dt = ev.dataTransfer;
      if (!dt || !dt.files?.length) return;
      const file = dt.files[0];
      onFileChange(file);
    };
    el.addEventListener("dragenter", prevent);
    el.addEventListener("dragover", prevent);
    el.addEventListener("drop", onDrop);
    return () => {
      el.removeEventListener("dragenter", prevent as EventListener);
      el.removeEventListener("dragover", prevent as EventListener);
      el.removeEventListener("drop", onDrop as EventListener);
    };
  }, []);

  // Clean up object URLs when component unmounts
  useEffect(() => {
    return () => {
      if (contactFileUrl) {
        try {
          URL.revokeObjectURL(contactFileUrl);
        } catch (error) {
          console.error("Error revoking object URL:", error);
        }
      }
    };
  }, []); // Empty dependency array to prevent infinite loops

  // Send contact form to backend
  const submitContact = async () => {
    setSendError(null);
    setSendOk(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactEmail.trim())) {
      setSendError("Please enter a valid email.");
      return;
    }
    if (contactMessage.trim().length < 5) {
      setSendError("Please enter a longer message.");
      return;
    }

    setSending(true);
    try {
      const form = new FormData();
      form.append("email", contactEmail.trim());
      form.append("message", contactMessage.trim());
      if (contactFile) form.append("file", contactFile);

      // Use the local API route
      const res = await fetch("/api/support/contact", {
        method: "POST",
        body: form,
      });

      const data = await res
        .json()
        .catch(() => ({} as Record<string, unknown>));
      if (!res.ok) {
        setSendError(
          (data as { message?: string })?.message ||
            "Failed to send. Please try again."
        );
        setSending(false);
        return;
      }

      setSendOk("Your message has been sent. We’ll get back to you soon.");
      // reset fields
      setContactEmail("");
      setContactMessage("");
      // Clean up object URL before clearing file
      if (contactFileUrl) {
        try {
          URL.revokeObjectURL(contactFileUrl);
        } catch (error) {
          console.error("Error revoking object URL:", error);
        }
      }
      setContactFile(null);
      setContactFileUrl(null);
    } catch {
      setSendError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <aside
      className={`fixed left-0 top-0 flex flex-col justify-between items-center h-screen bg-[#F8F9FC] rounded-r-3xl px-[0.5vw] shadow-2xl z-50`}
      style={{
        zIndex: 50,
        width: sidebarCollapsed ? "5vw" : "15vw",
        minWidth: sidebarCollapsed ? "50px" : "180px",
        maxWidth: sidebarCollapsed ? "80px" : "280px",
      }}
    >
      {/* rounded-corner fillers */}
      <div
        className="absolute top-0 right-0 bg-[#F8F9FC]"
        style={{
          width: "1.5vw",
          height: "1.5vw",
          minWidth: "20px",
          minHeight: "20px",
          maxWidth: "30px",
          maxHeight: "30px",
          borderTopRightRadius: "1.5vw",
          borderBottomLeftRadius: "1.5vw",
          zIndex: 1,
        }}
      />
      <div
        className="absolute bottom-0 right-0 bg-white"
        style={{
          width: "1.5vw",
          height: "1.5vw",
          minWidth: "20px",
          minHeight: "20px",
          maxWidth: "30px",
          maxHeight: "30px",
          borderBottomRightRadius: "1.5vw",
          borderTopLeftRadius: "1.5vw",
          zIndex: 1,
        }}
      />

      {/* Logo */}
      <div
        className="w-full flex justify-center"
        style={{
          zIndex: 2,
          marginBottom: "3vh",
          paddingTop: "2vh",
          paddingLeft: sidebarCollapsed ? "0" : "0.5vw",
          paddingRight: sidebarCollapsed ? "0" : "0.5vw",
        }}
      >
        <div
          className="bg-white rounded-2xl flex items-center justify-center"
          style={{
            width: sidebarCollapsed ? "3.5vw" : "10vw",
            height: sidebarCollapsed ? "3.5vw" : "3.5vw",
            minWidth: sidebarCollapsed ? "50px" : "120px",
            minHeight: sidebarCollapsed ? "50px" : "40px",
            maxWidth: sidebarCollapsed ? "70px" : "180px",
            maxHeight: sidebarCollapsed ? "70px" : "60px",
          }}
        >
          <Image
            src={
              sidebarCollapsed
                ? "/BuddyNeo-collapsed.svg"
                : "/BuddyNeo-expanded.svg"
            }
            alt="BuddyNeo Logo"
            width={sidebarCollapsed ? 40 : 120}
            height={sidebarCollapsed ? 40 : 40}
          />
        </div>
      </div>

      {/* Navigation */}
      <div
        className="flex-1 flex flex-col justify-center items-center w-full"
        style={{ zIndex: 2 }}
      >
        <nav
          className="flex flex-col items-start w-full"
          style={{
            gap: sidebarCollapsed ? "2.5vh" : "3vh",
            paddingLeft: sidebarCollapsed ? "0.5vw" : "2vw",
          }}
        >
          {navItems.map((item) =>
            "disabled" in item && item.disabled ? (
              <div
                key={item.label}
                className="flex flex-row items-center cursor-not-allowed select-none"
                style={{
                  width: sidebarCollapsed ? "2.5vw" : "85%",
                  minWidth: sidebarCollapsed ? "35px" : "110px",
                  maxWidth: sidebarCollapsed ? "50px" : "180px",
                  gap: "1.2vw",
                  padding: sidebarCollapsed ? "0.8vh 0" : "0.8vh 1vw",
                  justifyContent: sidebarCollapsed ? "center" : "flex-start",
                }}
                title={sidebarCollapsed ? item.label : ""}
              >
                <Image
                  src={item.icon}
                  alt={item.label}
                  width={25}
                  height={25}
                  style={{
                    filter: "grayscale(1)",
                    opacity: 1,
                    width: "1.5vw",
                    height: "1.5vw",
                    minWidth: "20px",
                    minHeight: "20px",
                    maxWidth: "30px",
                    maxHeight: "30px",
                  }}
                />
                {!sidebarCollapsed && (
                  <span
                    className="font-semibold"
                    style={{
                      color: "#BDC8D5",
                      fontSize: "0.95vw",
                    }}
                  >
                    {item.label}
                  </span>
                )}
              </div>
            ) : (
              <Link
                key={item.label}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                href={(item as any).href}
                className={`flex flex-row items-center rounded-2xl ${
                  item.active
                    ? "border border-[#00AEEF] bg-white shadow-sm"
                    : "hover:bg-[#F0F4F8] transition-colors"
                }`}
                style={{
                  width: sidebarCollapsed ? "2.5vw" : "85%",
                  minWidth: sidebarCollapsed ? "35px" : "110px",
                  maxWidth: sidebarCollapsed ? "50px" : "180px",
                  gap: "1.2vw",
                  padding: sidebarCollapsed ? "0.8vh 0" : "0.8vh 1vw",
                  justifyContent: sidebarCollapsed ? "center" : "flex-start",
                }}
                title={sidebarCollapsed ? item.label : ""}
              >
                <Image
                  src={item.icon}
                  alt={item.label}
                  width={24}
                  height={24}
                  style={{
                    width: "1.5vw",
                    height: "1.5vw",
                    minWidth: "20px",
                    minHeight: "20px",
                    maxWidth: "30px",
                    maxHeight: "30px",
                  }}
                />
                {!sidebarCollapsed && (
                  <span
                    className="font-semibold text-[#222E3A]"
                    style={{
                      fontSize: "0.95vw",
                    }}
                  >
                    {item.label}
                  </span>
                )}
              </Link>
            )
          )}

          {/* Help Menu Item */}
          <div
            ref={helpMenuRef}
            className="flex flex-col"
            style={{
              width: sidebarCollapsed ? "2.5vw" : "85%",
              minWidth: sidebarCollapsed ? "35px" : "110px",
              maxWidth: sidebarCollapsed ? "50px" : "180px",
            }}
          >
            {/* Help Button */}
            <div
              className="flex flex-row items-center rounded-2xl transition-colors cursor-pointer hover:bg-[#F0F4F8]"
              style={{
                width: "100%",
                gap: "1.2vw",
                padding: sidebarCollapsed ? "0.8vh 0" : "0.8vh 1vw",
                justifyContent: sidebarCollapsed ? "center" : "flex-start",
                flexDirection: sidebarCollapsed ? "column" : "row",
              }}
              onClick={() => setHelpMenuOpen(!helpMenuOpen)}
              title={sidebarCollapsed ? "Help" : ""}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                style={{
                  width: "1.5vw",
                  height: "1.5vw",
                  minWidth: "20px",
                  minHeight: "20px",
                  maxWidth: "30px",
                  maxHeight: "30px",
                }}
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="#222E3A"
                  strokeWidth="2"
                  fill="none"
                />
                <path
                  d="M12 6v6M12 16h.01"
                  stroke="#222E3A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {!sidebarCollapsed && (
                <span
                  className="font-semibold text-[#222E3A]"
                  style={{
                    fontSize: "0.95vw",
                  }}
                >
                  Help
                </span>
              )}

              {/* Caret Icon - Show below help icon when collapsed */}
              {sidebarCollapsed && (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className={`transition-transform ${
                    helpMenuOpen ? "rotate-180" : ""
                  }`}
                  style={{
                    marginTop: "0.2vh",
                  }}
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="#222E3A"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              {/* Caret Icon - Show inline when expanded */}
              {!sidebarCollapsed && (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className={`ml-auto transition-transform ${
                    helpMenuOpen ? "rotate-180" : ""
                  }`}
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="#222E3A"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>

            {/* FAQ and Contact Us - Inline below Help, not in popup */}
            {helpMenuOpen && (
              <div
                className="mt-1"
                style={{
                  marginLeft: sidebarCollapsed ? "0" : "0.5vw",
                  marginTop: "0.5vh",
                  gap: "0.5vh",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: sidebarCollapsed ? "center" : "flex-start",
                }}
              >
                {/* FAQ Item */}
                <div
                  className="flex items-center rounded-lg hover:bg-[#F0F4F8] cursor-pointer"
                  style={{
                    gap: sidebarCollapsed ? "0" : "1.2vw",
                    padding: sidebarCollapsed ? "0.6vh 0" : "0.6vh 0.8vw",
                    justifyContent: sidebarCollapsed ? "center" : "flex-start",
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log("🔍 FAQ mousedown!");
                    // Handle navigation on mousedown instead of click
                    setHelpMenuOpen(false);
                    router.push("/faq");
                  }}
                >
                  <div
                    className="rounded-full bg-white flex items-center justify-center"
                    style={{
                      width: "1.5vw",
                      height: "1.5vw",
                      minWidth: "20px",
                      minHeight: "20px",
                      maxWidth: "30px",
                      maxHeight: "30px",
                    }}
                  >
                    <Image
                      src="/help-icon.png"
                      alt="FAQ"
                      width={16}
                      height={16}
                      className="object-contain"
                    />
                  </div>
                  {!sidebarCollapsed && (
                    <span
                      className="text-[#222E3A]"
                      style={{
                        fontSize: "0.8vw",
                      }}
                    >
                      FAQ
                    </span>
                  )}
                </div>

                {/* Contact Us Item */}
                <div
                  className="flex items-center rounded-lg hover:bg-[#F0F4F8] cursor-pointer"
                  style={{
                    gap: sidebarCollapsed ? "0" : "1.2vw",
                    padding: sidebarCollapsed ? "0.6vh 0" : "0.6vh 0.8vw",
                    justifyContent: sidebarCollapsed ? "center" : "flex-start",
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log("🔍 Contact Us mousedown!");
                    // Handle navigation on mousedown instead of click
                    setHelpMenuOpen(false);
                    router.push("/contact");
                  }}
                >
                  <div
                    className="rounded-full bg-white flex items-center justify-center"
                    style={{
                      width: "1.5vw",
                      height: "1.5vw",
                      minWidth: "20px",
                      minHeight: "20px",
                      maxWidth: "30px",
                      maxHeight: "30px",
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        stroke="#222E3A"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  {!sidebarCollapsed && (
                    <span
                      className="text-[#222E3A]"
                      style={{
                        fontSize: "0.8vw",
                      }}
                    >
                      Contact Us
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* Profile card with dropdown menu */}
      <div
        className="w-full flex flex-col items-center"
        style={{
          zIndex: 2,
          marginBottom: "1vh",
          gap: "0.8vh",
        }}
      >
        <div
          ref={menuContainerRef}
          className="relative bg-white rounded-2xl shadow-sm flex items-center"
          style={{
            width: sidebarCollapsed ? "2.5vw" : "95%",
            minWidth: sidebarCollapsed ? "35px" : "140px",
            maxWidth: sidebarCollapsed ? "50px" : "220px",
            marginTop: "1vh",
            paddingLeft: sidebarCollapsed ? "0" : "0.8vw",
            paddingRight: sidebarCollapsed ? "0" : "0.8vw",
            flexDirection: sidebarCollapsed ? "column" : "row",
            justifyContent: sidebarCollapsed ? "center" : "space-between",
          }}
        >
          {/* Avatar + Name link */}
          <Link
            href="/profile"
            className="flex"
            style={{
              flexDirection: sidebarCollapsed ? "column" : "row",
              alignItems: "center",
              gap: sidebarCollapsed ? "0.5vh" : "0.9vw",
              padding: "0.8vh 0",
            }}
            title={sidebarCollapsed ? "Profile" : ""}
          >
            <div
              className="rounded-full bg-[#FFFBEA] flex items-center justify-center overflow-hidden"
              style={{
                width: "2.5vw",
                height: "2.5vw",
                minWidth: "35px",
                minHeight: "35px",
                maxWidth: "50px",
                maxHeight: "50px",
              }}
            >
              {loading ? (
                <div
                  className="border-2 border-[#222E3A] border-t-transparent rounded-full animate-spin"
                  style={{
                    width: "1.5vw",
                    height: "1.5vw",
                    minWidth: "20px",
                    minHeight: "20px",
                    maxWidth: "30px",
                    maxHeight: "30px",
                  }}
                />
              ) : (
                <Image
                  src={finalAvatar}
                  alt="User Avatar"
                  width={36}
                  height={36}
                  className="object-cover"
                />
              )}
            </div>
            {!sidebarCollapsed && (
              <span
                className="font-semibold text-[#222E3A]"
                style={{
                  fontSize: "0.95vw",
                }}
              >
                {loading ? "Loading..." : finalName}
              </span>
            )}
          </Link>

          {/* 3-dot button (inside card) */}
          <button
            type="button"
            className={`flex items-center justify-center rounded-full hover:bg-[#ECEFF3] transition-colors ${
              sidebarCollapsed ? "mb-2 mt-1 w-8 h-8" : "w-9 h-9"
            }`}
            aria-label="Profile menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <EllipsisV />
          </button>

          {/* Dropdown menu */}
          {menuOpen && (
            <div
              className={`absolute ${
                sidebarCollapsed
                  ? "left-full ml-2 bottom-14"
                  : "right-2 bottom-12"
              } w-48 bg-white rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-gray-100 overflow-hidden z-[200]`}
              role="menu"
            >
              {/* tiny arrow */}
              <div
                className={`absolute ${
                  sidebarCollapsed ? "left-4 -bottom-2" : "right-4 -bottom-2"
                } w-3 h-3 bg-white rotate-45 border-r border-b border-gray-100`}
              />
              <button
                className="w-full flex items-center gap-2 text-left px-4 py-2.5 hover:bg-gray-50 text-sm text-black"
                onClick={() => {
                  setMenuOpen(false);
                  router.push("/settings");
                }}
                role="menuitem"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z"
                    stroke="#111827"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M19.4 15l1.6.9-1.6 2.8-1.6-.9a7.8 0 01-1.9 1.1l-.3 1.8h-3.2l-.3-1.8a7.8 0 01-1.9-1.1l-1.6.9L3 15.9l1.6-.9A7.4 0 014 12c0-1.1.2-2.1.6-3.1L3 8l1.6-2.8 1.6.9c.6-.5 1.2-.8 1.9-1.1l.3-1.8h3.2l.3 1.8c.7.3 1.3.6 1.9 1.1l1.6-.9L21 8l-1.6.9c.4 1 .6 2 .6 3.1 0 1.1-.2 2.1-.6 3z"
                    stroke="#111827"
                    strokeWidth="1.2"
                  />
                </svg>
                Settings
              </button>
              <div className="h-px bg-gray-100" />
              <button
                className="w-full flex items-center gap-2 text-left px-4 py-2.5 hover:bg-gray-50 text-sm text-red-600"
                onClick={handleLogout}
                role="menuitem"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M15 17l5-5-5-5"
                    stroke="#DC2626"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M20 12H9"
                    stroke="#DC2626"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 19a7 7 0 110-14"
                    stroke="#DC2626"
                    strokeWidth="1.2"
                  />
                </svg>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Collapse/Expand Handle */}
      <button
        className={`absolute flex items-center justify-center group transition-transform ${
          sidebarCollapsed ? "" : "scale-x-[-1]"
        }`}
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        style={{
          outline: "none",
          border: "none",
          background: "transparent",
          cursor: "pointer",
          zIndex: 3,
          width: "2vw",
          height: "2vw",
          minWidth: "25px",
          minHeight: "25px",
          maxWidth: "35px",
          maxHeight: "35px",
          top: "calc(2vh + 3.5vw + 3vh + 1vw)", // Below logo: paddingTop + logoHeight + marginBottom + gap
          right: "-0.75vw", // Position so middle line aligns with sidebar margin
          transform: "translateY(-50%)",
        }}
      >
        <div
          className="bg-white border border-gray-200 rounded-full shadow-sm group-hover:bg-[#00AEEF] group-hover:border-[#00AEEF] transition-all duration-200 flex items-center justify-center"
          style={{
            width: "1.5vw",
            height: "1.5vw",
            minWidth: "20px",
            minHeight: "20px",
            maxWidth: "30px",
            maxHeight: "30px",
          }}
        >
          <svg
            width="8"
            height="8"
            viewBox="0 0 8 8"
            fill="none"
            className="text-gray-500 group-hover:text-white"
            style={{
              width: "0.5vw",
              height: "0.5vw",
              minWidth: "6px",
              minHeight: "6px",
              maxWidth: "10px",
              maxHeight: "10px",
            }}
          >
            <path
              d="M2 1L6 4L2 7"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </button>

      {/* Contact Us Modal */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          {/* backdrop */}
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setContactOpen(false)}
          />
          {/* card */}
          <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-100 w-[92vw] max-w-[520px] p-6 z-[10000]">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-xl font-extrabold text-[#0F172A]">
                Contact Neo Support
              </h3>
              <button
                aria-label="Close"
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center"
                onClick={closeContactModal}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="#64748B"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <p className="text-sm text-[#475569] mb-4">
              Send us a message and we’ll email you back at{" "}
              <span className="font-semibold">neo@magicbit.cc</span>.
            </p>

            {sendError && (
              <div className="mb-3 flex items-center gap-2 text-sm text-red-600">
                <ErrorIcon /> <span>{sendError}</span>
              </div>
            )}
            {sendOk && (
              <div className="mb-3 flex items-center gap-2 text-sm text-green-600">
                <CheckIcon /> <span>{sendOk}</span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              {/* Email */}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-[#6B7280]">Your email</label>
                <input
                  type="email"
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 outline-none focus:ring-2 focus:ring-[#CFE2FF] focus:border-[#93C5FD] text-black"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              {/* Message */}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-[#6B7280]">Message</label>
                <textarea
                  className="rounded-xl border border-[#E5E7EB] px-4 py-3 outline-none focus:ring-2 focus:ring-[#CFE2FF] focus:border-[#93C5FD] min-h-[120px] resize-vertical text-black"
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Tell us how we can help…"
                  maxLength={1500}
                />
                <div className="text-xs text-[#94a3b8] self-end">
                  {contactMessage.length}/1500
                </div>
              </div>

              {/* Attachment */}
              <div className="flex flex-col gap-1">
                <label className="text-sm text-[#6B7280]">
                  Attachment (optional)
                </label>

                {contactFile ? (
                  // Show image preview when file is selected
                  <div className="relative">
                    <div className="rounded-xl border border-[#E5E7EB] p-4 bg-gray-50">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-[#374151]">
                          {contactFile.name}
                        </span>
                        <button
                          onClick={() => setContactFile(null)}
                          className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                          title="Remove attachment"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M18 6L6 18M6 6l12 12"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                        </button>
                      </div>
                      <div className="relative w-full h-32 bg-white rounded-lg overflow-hidden border border-gray-200">
                        <img
                          src={contactFileUrl || ""}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="mt-2 text-xs text-gray-500">
                        Size: {(contactFile.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>
                ) : (
                  // Show upload area when no file is selected
                  <label
                    ref={dropRef}
                    htmlFor="contact-file"
                    className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] px-4 py-6 text-center cursor-pointer hover:border-[#93C5FD] hover:bg-gray-50 transition-colors"
                    title="Click or drop an image"
                  >
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 5v14M5 12h14"
                        stroke="#64748B"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="text-sm text-[#64748B]">
                      Click to upload or drag & drop an image
                    </span>
                    <span className="text-xs text-gray-400">
                      PNG, JPG, WebP up to 5MB
                    </span>
                    <input
                      id="contact-file"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        onFileChange(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                )}
              </div>

              {/* Actions */}
              <div className="mt-2 flex items-center justify-end gap-3">
                <button
                  className="px-4 py-2 rounded-xl border border-[#E5E7EB] hover:bg-gray-50"
                  onClick={closeContactModal}
                >
                  Cancel
                </button>
                <button
                  className={`px-4 py-2 rounded-xl text-white ${
                    sending
                      ? "bg-[#7ccfea]"
                      : "bg-[#00AEEF] hover:brightness-110"
                  }`}
                  onClick={submitContact}
                  disabled={sending}
                >
                  {sending ? "Sending…" : "Send"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
