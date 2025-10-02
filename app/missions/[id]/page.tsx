"use client";

import React, { use, useEffect, useMemo, useState } from "react";
import SideNavbar from "@/components/SideNavbar";
import StatusHeaderBar from "@/components/StatusHeaderBar";
import { useSidebar } from "@/context/SidebarContext";
import { getMissionMeta, getMissionJsonPublic } from "@/utils/queries";
import {
  normalizeMissionFromJson,
  NormalizedMission,
} from "@/utils/normalizeMission";
import StandardMissionLayout from "@/components/StandardMissionLayout";
import BlocklySplitLayout from "@/components/BlocklySplitLayout";
import AIChatbot from "@/components/AI/chatbot";
import "@/components/AI/chatbot.css";
import { useUser } from "@/context/UserContext";

/**
 * This version obeys React Rules of Hooks:
 *  - All hooks are called unconditionally at the top.
 *  - params is a Promise in Next 15; unwrap with React.use().
 *  - No hooks inside conditionals/try/catch/returns.
 *  - Conditional layout rendering is done by returning different child components.
 */
export default function MissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // ✅ Unwrap params once, at top-level
  const resolved = use(params);
  const missionId = (resolved?.id || "").toString();

  // ✅ All hooks at top-level (never inside if/try/catch)
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebar();
  const { userData } = useUser();

  const [loading, setLoading] = useState<boolean>(true);
  const [mission, setMission] = useState<NormalizedMission | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHeader, setShowHeader] = useState<boolean>(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [showCountdown, setShowCountdown] = useState<boolean>(false);

  // Auto-collapse sidebar for Mission 3 and higher (only once on mount)
  useEffect(() => {
    const missionNumber = parseInt(missionId);
    if (!isNaN(missionNumber) && missionNumber >= 3 && !sidebarCollapsed) {
      console.log(
        `🎯 [MissionPage] Auto-collapsing sidebar for Mission ${missionNumber}`
      );
      setSidebarCollapsed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionId]); // Only run when missionId changes, not when sidebar state changes

  // ✅ Single effect to fetch data; no hooks inside try/catch
  useEffect(() => {
    let alive = true;

    async function load() {
      console.log("🎯 [MissionPage] Starting to load mission:", missionId);
      try {
        setError(null);
        setLoading(true);
        console.log("🎯 [MissionPage] Loading state set to true");

        // 1) Fetch mission meta
        console.log("🎯 [MissionPage] Fetching mission meta...");
        const meta = await getMissionMeta(missionId);
        console.log("🎯 [MissionPage] Mission meta fetched:", meta);

        if (!meta) {
          throw new Error(`Mission ${missionId} not found`);
        }

        // 2) Fetch mission JSON from Storage
        console.log("🎯 [MissionPage] Fetching mission JSON from storage...");
        const json = await getMissionJsonPublic(
          meta.json_bucket,
          meta.object_path
        );
        console.log("🎯 [MissionPage] Mission JSON fetched successfully");

        // 3) Normalize (resolves steps[].text/image, layout, intro, etc.)
        console.log("🎯 [MissionPage] Normalizing mission data...");
        const normalized = normalizeMissionFromJson(meta, json);
        console.log("🎯 [MissionPage] Mission normalized:", normalized);

        if (!alive) {
          console.log(
            "🎯 [MissionPage] Component unmounted, skipping state update"
          );
          return;
        }
        setMission(normalized);
        console.log("🎯 [MissionPage] Mission state updated successfully");
      } catch (e: any) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        console.error("❌ [MissionDetails] fetch error:", e);
        if (!alive) return;
        setError(e?.message || "Failed to load mission");
      } finally {
        if (alive) {
          setLoading(false);
          console.log("🎯 [MissionPage] Loading state set to false");
        }
      }
    }

    console.log(
      "🎯 [MissionPage] useEffect triggered for missionId:",
      missionId
    );
    load();
    return () => {
      console.log("🎯 [MissionPage] Cleanup: Component unmounting");
      alive = false;
    };
  }, [missionId]);

  // State change handlers
  const handleStateChange = (state: {
    showIntro: boolean;
    showCountdown: boolean;
  }) => {
    // Show header when we're in mission content (not intro or countdown)
    const shouldShowHeader = !state.showIntro && !state.showCountdown;
    console.log("🎯 MissionPage: State change received:", state);
    console.log("🎯 MissionPage: Should show header:", shouldShowHeader);
    setShowHeader(shouldShowHeader);
    setShowIntro(state.showIntro);
    setShowCountdown(state.showCountdown);
  };

  // Debug header state
  useEffect(() => {
    console.log("🎯 MissionPage: showHeader changed to:", showHeader);
    console.log("🎯 MissionPage: mission exists:", !!mission);
    if (mission) {
      console.log("🎯 MissionPage: mission.id:", mission.id);
      console.log("🎯 MissionPage: mission.title:", mission.title);
    }
  }, [showHeader, mission]);

  // Initialize header state when mission loads
  useEffect(() => {
    if (mission && !loading) {
      console.log("🎯 MissionPage: Mission loaded, initializing header state");
      setShowHeader(false); // Start with header hidden to allow intro/countdown
    }
  }, [mission, loading]);

  // ✅ derive layout AFTER hooks
  const layout = mission?.layout || "StandardMissionLayout";
  console.log("🎯 MissionPage: Using layout:", layout);
  console.log("🎯 MissionPage: Mission data:", mission);

  // ✅ Render only; no hooks here
  return (
    <div className="flex min-h-screen bg-white">
      <SideNavbar />
      <main
        className="flex-1 flex flex-col overflow-hidden"
        style={{
          marginLeft: sidebarCollapsed ? "5vw" : "15vw",
          width: sidebarCollapsed ? "calc(100vw - 5vw)" : "calc(100vw - 15vw)",
          minWidth: sidebarCollapsed
            ? "calc(100vw - 80px)"
            : "calc(100vw - 280px)",
          maxWidth: sidebarCollapsed
            ? "calc(100vw - 50px)"
            : "calc(100vw - 180px)",
          overflow: "hidden", // Prevent horizontal expansion
        }}
      >
        {/* Loading / Error */}
        {loading && (
          <div className="flex-1 flex items-center justify-center text-sm text-[#222E3A]">
            Loading mission…
          </div>
        )}

        {!loading && error && (
          <div className="flex-1 flex items-center justify-center text-red-600">
            {error}
          </div>
        )}

        {/* Ready */}
        {!loading && !error && mission && (
          <>
            {layout === "BlocklySplitLayout" ? (
              <BlocklySplitLayout
                mission={mission}
                onStateChange={handleStateChange}
                sidebarCollapsed={sidebarCollapsed}
              />
            ) : (
              <StandardMissionLayout
                mission={mission}
                onStateChange={handleStateChange}
                showHeader={showHeader}
                sidebarCollapsed={sidebarCollapsed}
              />
            )}
          </>
        )}
      </main>

      {/* AI Chatbot - Only show when not in intro/countdown */}
      <AIChatbot
        workspaceRef={null}
        onClose={() => {}}
        username={userData?.name || "there"}
        visible={!showIntro && !showCountdown}
      />
    </div>
  );
}
