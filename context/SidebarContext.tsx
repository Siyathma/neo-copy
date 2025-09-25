"use client";
import React, { createContext, useContext, useState, useEffect } from "react";
import { useUser } from "./UserContext";
import { usePathname } from "next/navigation";

interface SidebarContextType {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { userData } = useUser();
  const pathname = usePathname();

  // Load sidebar state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem("sidebarCollapsed");
    if (savedState !== null) {
      setSidebarCollapsed(JSON.parse(savedState));
    }
  }, []);

  // Auto-collapse on smaller screens
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarCollapsed(true);
      }
    };

    // Set initial state based on screen size
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Auto-collapse for Mission 3 and beyond
  useEffect(() => {
    // Check if we're on a mission page
    const missionMatch = pathname.match(/^\/missions\/(\d+)$/);
    if (missionMatch) {
      const missionNumber = parseInt(missionMatch[1]);

      // Auto-collapse for Mission 3 and beyond
      if (missionNumber >= 3) {
        console.log(
          `🎯 [Sidebar] Auto-collapsing sidebar for Mission ${missionNumber} (Mission 3+ requires more space)`
        );
        setSidebarCollapsed(true);
      } else {
        // For Mission 1 and 2, check if user has manually collapsed it
        const savedState = localStorage.getItem("sidebarCollapsed");
        if (savedState !== null) {
          setSidebarCollapsed(JSON.parse(savedState));
        } else {
          // Default to expanded for Mission 1 and 2
          setSidebarCollapsed(false);
        }
      }
    } else {
      // For non-mission pages, use saved state or default to expanded
      const savedState = localStorage.getItem("sidebarCollapsed");
      if (savedState !== null) {
        setSidebarCollapsed(JSON.parse(savedState));
      } else {
        setSidebarCollapsed(false);
      }
    }
  }, [pathname]);

  // Save sidebar state to localStorage whenever it changes (but not for auto-collapse)
  const handleSetSidebarCollapsed = (collapsed: boolean) => {
    setSidebarCollapsed(collapsed);

    // Check if we're on a mission page
    const missionMatch = pathname.match(/^\/missions\/(\d+)$/);
    const isMission3Plus = missionMatch && parseInt(missionMatch[1]) >= 3;

    // Only save to localStorage if it's not an auto-collapse for Mission 3+
    if (!isMission3Plus) {
      localStorage.setItem("sidebarCollapsed", JSON.stringify(collapsed));
    } else {
      // For Mission 3+, only save if user is manually expanding (collapsed = false)
      if (!collapsed) {
        console.log(
          `🎯 [Sidebar] User manually expanded sidebar on Mission 3+`
        );
        localStorage.setItem("sidebarCollapsed", JSON.stringify(collapsed));
      }
    }
  };

  return (
    <SidebarContext.Provider
      value={{
        sidebarCollapsed,
        setSidebarCollapsed: handleSetSidebarCollapsed,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (context === undefined) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}
