"use client";

import React, { use, useEffect, useState } from "react";
import SideNavbar from "@/components/SideNavbar";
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

export default function MissionClient({ id }: { id: string }) {
  const missionId = (id || "").toString();
  const { sidebarCollapsed } = useSidebar();
  const { userData } = useUser();

  const [loading, setLoading] = useState<boolean>(true);
  const [mission, setMission] = useState<NormalizedMission | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHeader, setShowHeader] = useState<boolean>(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [showCountdown, setShowCountdown] = useState<boolean>(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setError(null);
        setLoading(true);
        const meta = await getMissionMeta(missionId);
        if (!meta) throw new Error(`Mission ${missionId} not found`);
        const json = await getMissionJsonPublic(
          meta.json_bucket,
          meta.object_path
        );
        const normalized = normalizeMissionFromJson(meta, json);
        if (!alive) return;
        setMission(normalized);
      } catch (e) {
        const err = e as { message?: string };
        console.error("[MissionClient] fetch error:", e);
        if (!alive) return;
        setError(err?.message || "Failed to load mission");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [missionId]);

  const handleStateChange = (state: {
    showIntro: boolean;
    showCountdown: boolean;
  }) => {
    const shouldShowHeader = !state.showIntro && !state.showCountdown;
    setShowHeader(shouldShowHeader);
    setShowIntro(state.showIntro);
    setShowCountdown(state.showCountdown);
  };

  const layout = mission?.layout || "StandardMissionLayout";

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
        }}
      >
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
      <AIChatbot
        workspaceRef={null}
        onClose={() => {}}
        username={userData?.name || "there"}
        visible={!showIntro && !showCountdown}
      />
    </div>
  );
}
