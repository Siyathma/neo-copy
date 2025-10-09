"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import SideNavbar from "@/components/SideNavbar";
import SegmentedProgressBar from "@/components/SegmentedProgressBar";
import StepperMissionProgressBar from "@/components/StepperMissionProgressBar";
import { useSidebar } from "@/context/SidebarContext";
import { useUser } from "@/context/UserContext";
import { getAllMissionsMeta, getMissionJsonPublic } from "@/utils/queries";
import { getUserProgress } from "@/utils/queries";
import {
  normalizeMissionFromJson,
  NormalizedMission,
} from "@/utils/normalizeMission";
import AIChatbot from "@/components/AI/chatbot";
import "@/components/AI/chatbot.css";

// Optimized mission loading with minimal data fetching

type MissionCard = NormalizedMission & {
  isUnlocked: boolean;
  completed: boolean;
};

export default function MissionsPage() {
  const { sidebarCollapsed } = useSidebar();
  const [missionList, setMissionList] = useState<MissionCard[]>([]);
  const [loading, setLoading] = useState(true);
  const { userData, updateUserData } = useUser();

  // Use ref to store latest userData for event handler
  const userDataRef = useRef(userData);
  userDataRef.current = userData;

  // Fetch guard to prevent overlapping fetches
  const fetchingRef = useRef(false);
  // Calculate initial selected mission based on current progress
  const getInitialSelectedMissionIdx = () => {
    const currentMission = userData?.missionProgress || 0;
    const totalMissions = 14; // Assuming 14 missions total

    // If all missions are completed, default to mission 1 (index 0)
    if (currentMission >= totalMissions) {
      return 0;
    }

    // Otherwise, select the current mission (next mission to be completed)
    return Math.min(currentMission, totalMissions - 1);
  };

  const [selectedMissionIdx, setSelectedMissionIdx] = useState(
    getInitialSelectedMissionIdx()
  );
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Update selected mission index when user progress changes
  useEffect(() => {
    const newIdx = getInitialSelectedMissionIdx();
    setSelectedMissionIdx(newIdx);
  }, [userData?.missionProgress]);

  // Use real user data for progress bar
  const xpPoints = userData?.xp || 0;
  const currentMission = userData?.missionProgress || 0;
  const nextLabel = `Mission ${String(currentMission + 1).padStart(2, "0")}`;

  // Minimal logging - only when userData changes
  useEffect(() => {
    if (userData?._id) {
      console.debug("[Missions] User ready:", {
        progress: userData.missionProgress,
        xp: userData.xp,
      });
    }
  }, [userData?._id]);

  // Function to refresh missions with current user data
  const refreshMissions = useCallback(async () => {
    if (!userData?._id) return;

    try {
      // Re-fetch all missions with updated unlock status
      const missionsMeta = await getAllMissionsMeta();

      if (missionsMeta.length === 0) {
        console.warn("🎯 [Missions] No missions found in database");
        return;
      }

      // Fetch user data once and reuse it
      const cachedUserData = await getUserProgress(userData._id);

      // OPTIMIZATION: Use Promise.allSettled for parallel processing
      const missionsData = await Promise.allSettled(
        missionsMeta.map(async (meta) => {
          const jsonData = await getMissionJsonPublic(
            meta.json_bucket,
            meta.object_path
          );
          const normalizedMission = normalizeMissionFromJson(meta, jsonData);

          // OPTIMIZATION: Calculate unlock and completion status without additional DB calls
          const missionNumber = parseInt(meta.mission_uid);
          const currentMission = cachedUserData?.current_mission || 0;

          const isUnlocked =
            missionNumber === 1 || missionNumber <= currentMission + 1;
          const completed = missionNumber <= currentMission;

          return {
            ...normalizedMission,
            isUnlocked: isUnlocked || false,
            completed: completed || false,
          } as MissionCard;
        })
      );

      // Process results
      const full: MissionCard[] = [];
      missionsData.forEach((result, index) => {
        const meta = missionsMeta[index];
        if (result.status === "fulfilled") {
          full.push(result.value);
        } else {
          console.error(
            `🎯 [Missions] Error fetching mission ${meta.mission_uid}:`,
            result.reason
          );
          // Add fallback mission
          full.push({
            id: meta.mission_uid,
            title: meta.title || `Mission ${meta.mission_uid}`,
            missionPageImage: `/mission${meta.mission_uid}-missionPageImage.png`,
            missionDescription:
              meta.description || `Mission ${meta.mission_uid} (coming soon)`,
            layout: "StandardMissionLayout" as const,
            intro: { timeAllocated: "15 mins", image: undefined },
            steps: [],
            overlays: [],
            order_no: meta.order_no,
            totalPoints: 0,
            isUnlocked: false,
            completed: false,
          });
        }
      });

      // Sort missions by order_no
      full.sort((a, b) => (a.order_no || 0) - (b.order_no || 0));

      setMissionList(full);
      console.log(`✅ [Missions] Refresh complete: ${full.length} missions`);
    } catch (error) {
      console.error("🎯 [Missions] Error refreshing missions:", error);
    }
  }, [userData?._id]);

  useEffect(() => {
    if (!userData?._id) {
      console.warn("[Missions] No user ID available yet");
      setLoading(false);
      return;
    }
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    const abortRef = { current: null as AbortController | null };

    (async () => {
      try {
        console.time("[missions] total load");
        setLoading(true);

        // Step 1: Fetch metadata and user progress in parallel
        console.time("[missions] meta + progress");
        const [missionsMeta, progress] = await Promise.all([
          getAllMissionsMeta(),
          getUserProgress(userData._id!),
        ]);
        console.timeEnd("[missions] meta + progress");

        console.debug(
          "[missions] userData",
          progress?.current_mission,
          progress?.xp
        );

        // Convert to MissionCard format with unlock/completion status
        const currentMission = progress?.current_mission || 0;

        if (missionsMeta.length === 0) {
          console.warn("[Missions] No mission metadata found");
          setMissionList([]);
          return;
        }

        // Step 2: Fetch all mission JSONs in parallel (cached after first load)
        console.time("[missions] fetch all JSONs");
        const missionsData = await Promise.allSettled(
          missionsMeta.map(async (meta) => {
            const jsonData = await getMissionJsonPublic(
              meta.json_bucket,
              meta.object_path
            );
            const normalizedMission = normalizeMissionFromJson(meta, jsonData);

            // Calculate unlock and completion status
            const missionNumber = parseInt(meta.mission_uid);
            const isUnlocked =
              missionNumber === 1 || missionNumber <= currentMission + 1;
            const completed = missionNumber <= currentMission;

            return {
              ...normalizedMission,
              isUnlocked: isUnlocked || false,
              completed: completed || false,
            } as MissionCard;
          })
        );
        console.timeEnd("[missions] fetch all JSONs");

        // Process results
        const full: MissionCard[] = [];
        missionsData.forEach((result, index) => {
          const meta = missionsMeta[index];
          if (result.status === "fulfilled") {
            full.push(result.value);
          } else {
            console.error(
              `[Missions] Error fetching mission ${meta.mission_uid}:`,
              result.reason
            );
            // Add fallback mission
            full.push({
              id: meta.mission_uid,
              title: meta.title || `Mission ${meta.mission_uid}`,
              missionPageImage: `/mission${meta.mission_uid}-missionPageImage.png`,
              missionDescription:
                meta.description || `Mission ${meta.mission_uid} (coming soon)`,
              layout: "StandardMissionLayout" as const,
              intro: { timeAllocated: "15 mins", image: undefined },
              steps: [],
              overlays: [],
              order_no: meta.order_no,
              totalPoints: 0,
              isUnlocked: false,
              completed: false,
            });
          }
        });

        // Sort missions by order_no
        full.sort((a, b) => (a.order_no || 0) - (b.order_no || 0));

        setMissionList(full);
        console.timeEnd("[missions] total load");
        console.log(
          `✅ [Missions] Loaded ${full.length} missions successfully`
        );
      } catch (e) {
        console.error("❌ [Missions] Load failed", e);
        console.timeEnd("[missions] total load");
      } finally {
        fetchingRef.current = false;
        setLoading(false);
      }
    })();

    return () => {
      abortRef.current?.abort();
    };
  }, [userData?._id]); // <- only depend on stable user id

  // NOTE: Removed redundant useEffect that was causing double refreshes
  // The handleMissionCompleted event handler already updates the mission list immediately

  // Global refresh function for mission completion
  useEffect(() => {
    const refreshMissions = async () => {
      if (userData?._id) {
        try {
          const freshUserData = await getUserProgress(userData._id);
          if (freshUserData) {
            updateUserData({
              xp: freshUserData.xp || 0,
              missionProgress: freshUserData.current_mission || 0,
              hasCompletedMission2: (freshUserData.current_mission || 0) >= 2,
            });
            setRefreshTrigger((prev) => prev + 1);
          }
        } catch (error) {
          console.error("🎯 [Missions] Global refresh error:", error);
        }
      }
    };

    // Make refresh function globally available
    (window as any).refreshMissions = refreshMissions;

    return () => {
      delete (window as any).refreshMissions;
    };
  }, [userData?._id, updateUserData]);

  // Listen for mission completion events to refresh user data
  useEffect(() => {
    const handleMissionCompleted = async (event: CustomEvent) => {
      console.log(
        "🎯 [Missions] Mission completed event received:",
        event.detail
      );

      // Use ref to get the latest userData
      const currentUserData = userDataRef.current;

      if (currentUserData?._id) {
        try {
          // Refresh user data from database
          const freshUserData = await getUserProgress(currentUserData._id);
          if (freshUserData) {
            console.log("🎯 [Missions] Refreshing user data:", freshUserData);
            updateUserData({
              xp: freshUserData.xp || 0,
              missionProgress: freshUserData.current_mission || 0,
              hasCompletedMission2: (freshUserData.current_mission || 0) >= 2,
            });

            // Immediately update selected mission index
            const currentMission = freshUserData.current_mission || 0;
            const totalMissions = 14;
            const newSelectedIdx =
              currentMission >= totalMissions
                ? 0
                : Math.min(currentMission, totalMissions - 1);
            console.log(
              `🎯 [Missions] Updating selected mission index from ${selectedMissionIdx} to ${newSelectedIdx} (currentMission: ${currentMission})`
            );
            setSelectedMissionIdx(newSelectedIdx);

            // Immediately refresh mission list with fresh data
            console.log(
              "🎯 [Missions] Immediately refreshing mission list with fresh data"
            );
            try {
              const metas = await getAllMissionsMeta();
              if (metas.length > 0) {
                const missionsWithUnlockStatus = metas.map((m) => {
                  const missionNumber = parseInt(m.mission_uid);
                  const currentMission = freshUserData.current_mission || 0;
                  const isUnlocked =
                    missionNumber === 1 || missionNumber <= currentMission + 1;
                  console.log(
                    `🎯 [Missions] Mission ${m.mission_uid}: missionNumber=${missionNumber}, currentMission=${currentMission}, isUnlocked=${isUnlocked}`
                  );
                  return { ...m, isUnlocked };
                });

                // Apply same lazy loading optimization as initial load
                const shouldFetchJson = (m: (typeof metas)[0]) => {
                  const missionNumber = parseInt(m.mission_uid);
                  return missionNumber <= currentMission + 2;
                };

                const settled = await Promise.allSettled(
                  missionsWithUnlockStatus.map(async (m) => {
                    const missionNumber = parseInt(m.mission_uid);
                    const currentMission = freshUserData.current_mission || 0;
                    const completed = missionNumber <= currentMission;

                    // Only fetch JSON if needed (unlocked or soon to be unlocked)
                    if (shouldFetchJson(m)) {
                      const j = await getMissionJsonPublic(
                        m.json_bucket,
                        m.object_path
                      );
                      const norm = normalizeMissionFromJson(m, j);
                      console.log(
                        `🎯 [Missions] Mission ${m.mission_uid}: completed=${completed}`
                      );

                      return {
                        ...norm,
                        id: m.mission_uid,
                        order_no: m.order_no,
                        isUnlocked: m.isUnlocked || false,
                        completed: completed,
                      } as MissionCard;
                    } else {
                      // Return lightweight placeholder for locked missions
                      return {
                        id: m.mission_uid,
                        title: m.title || `Mission ${m.mission_uid}`,
                        missionPageImage: `/mission${m.mission_uid}-missionPageImage.png`,
                        missionDescription:
                          m.description ||
                          `Complete previous missions to unlock`,
                        layout: "StandardMissionLayout" as const,
                        intro: { timeAllocated: "15 mins", image: undefined },
                        steps: [],
                        overlays: [],
                        order_no: m.order_no,
                        totalPoints: 0,
                        isUnlocked: m.isUnlocked || false,
                        completed: completed,
                      } as MissionCard;
                    }
                  })
                );

                const full: MissionCard[] = [];
                settled.forEach((result) => {
                  if (result.status === "fulfilled") {
                    full.push(result.value);
                  }
                });

                console.log(
                  "🎯 [Missions] Updated mission list with fresh data:",
                  full.length,
                  "missions"
                );
                console.log(
                  "🎯 [Missions] Mission completion status:",
                  full.map((m) => ({
                    id: m.id,
                    completed: m.completed,
                    isUnlocked: m.isUnlocked,
                  }))
                );

                // Force state update with new array reference
                console.log(
                  "🎯 [Missions] Setting missionList state with fresh data"
                );
                console.log(
                  "🎯 [Missions] Mission completion flags:",
                  full.map((m) => ({ id: m.id, completed: m.completed }))
                );
                setMissionList([...full]);
              }
            } catch (error) {
              console.error(
                "🎯 [Missions] Error refreshing mission list:",
                error
              );
              // Fallback to trigger refresh
              setRefreshTrigger((prev) => prev + 1);
            }
          }
        } catch (error) {
          console.error("🎯 [Missions] Failed to refresh user data:", error);
        }
      }
    };

    window.addEventListener(
      "missionCompleted",
      handleMissionCompleted as unknown as EventListener
    );

    return () => {
      window.removeEventListener(
        "missionCompleted",
        handleMissionCompleted as unknown as EventListener
      );
    };
  }, [updateUserData]);

  if (loading) {
    return (
      <div className="flex min-h-screen bg-white">
        <SideNavbar />
        <main
          className="flex-1 flex items-center justify-center"
          style={{
            marginLeft: sidebarCollapsed ? "5vw" : "15vw",
            width: sidebarCollapsed
              ? "calc(100vw - 5vw)"
              : "calc(100vw - 15vw)",
            minWidth: sidebarCollapsed
              ? "calc(100vw - 80px)"
              : "calc(100vw - 280px)",
            maxWidth: sidebarCollapsed
              ? "calc(100vw - 50px)"
              : "calc(100vw - 180px)",
          }}
        >
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#00AEEF] mb-4"></div>
            <p className="text-sm text-[#222E3A] font-medium">
              Loading missions…
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (!userData?._id) {
    return (
      <div className="flex min-h-screen bg-white">
        <SideNavbar />
        <main
          className="flex-1 flex items-center justify-center"
          style={{
            marginLeft: sidebarCollapsed ? "5vw" : "15vw",
            width: sidebarCollapsed
              ? "calc(100vw - 5vw)"
              : "calc(100vw - 15vw)",
            minWidth: sidebarCollapsed
              ? "calc(100vw - 80px)"
              : "calc(100vw - 280px)",
            maxWidth: sidebarCollapsed
              ? "calc(100vw - 50px)"
              : "calc(100vw - 180px)",
          }}
        >
          <div className="text-center">
            <p className="text-lg text-[#222E3A] font-bold mb-2">
              Please sign in to view missions
            </p>
            <p className="text-sm text-gray-500">
              You need to be authenticated to access the missions page.
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (missionList.length === 0) {
    return (
      <div className="flex min-h-screen bg-white">
        <SideNavbar />
        <main
          className="flex-1 flex items-center justify-center"
          style={{
            marginLeft: sidebarCollapsed ? "5vw" : "15vw",
            width: sidebarCollapsed
              ? "calc(100vw - 5vw)"
              : "calc(100vw - 15vw)",
            minWidth: sidebarCollapsed
              ? "calc(100vw - 80px)"
              : "calc(100vw - 280px)",
            maxWidth: sidebarCollapsed
              ? "calc(100vw - 50px)"
              : "calc(100vw - 180px)",
          }}
        >
          <div className="text-center">
            <p className="text-lg text-[#222E3A] font-bold mb-2">
              No missions available
            </p>
            <p className="text-sm text-gray-500">
              Missions are being set up. Please check back later!
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-white overflow-hidden">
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
        {/* Breadcrumb */}
        <div className="text-2xl font-extrabold text-[#222E3A] mb-6 flex items-center gap-2 px-8 pt-4">
          <span className="text-[#222E3A]">Missions</span>
          <span className="text-[#222E3A]">&gt;</span>
          <span className="text-[#00AEEF]">
            Mission {String((selectedMissionIdx ?? 0) + 1)}
          </span>
        </div>

        {/* Progress */}
        <div className="fixed top-4 right-8 z-50 w-[320px]">
          <SegmentedProgressBar
            missionLabel={nextLabel}
            xpPoints={xpPoints}
            completedMissions={currentMission}
            totalMissions={missionList.length}
          />
        </div>

        {/* Stepper */}
        <div className="flex-1 flex flex-col overflow-hidden max-w-full max-h-full mt-2">
          <StepperMissionProgressBar
            missionList={missionList}
            completed={currentMission}
            selectedMissionIdx={selectedMissionIdx}
            setSelectedMissionIdx={setSelectedMissionIdx}
          />
        </div>
      </main>

      {/* AI Chatbot - Hidden on missions list page */}
      <AIChatbot
        workspaceRef={null}
        onClose={() => {}}
        username={userData?.name || "there"}
        visible={false}
      />
    </div>
  );
}
