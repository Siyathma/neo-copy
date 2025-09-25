"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import SideNavbar from "@/components/SideNavbar";
import SegmentedProgressBar from "@/components/SegmentedProgressBar";
import StepperMissionProgressBar from "@/components/StepperMissionProgressBar";
import { useSidebar } from "@/context/SidebarContext";
import {
  getAllMissionsMeta,
  getMissionJsonPublic,
  isMissionUnlocked,
  isMissionAlreadyCompleted,
} from "@/utils/queries";
import { useUser } from "@/context/UserContext";
import { getUserProgress } from "@/utils/queries";
import AIChatbot from "@/components/AI/chatbot";
import "@/components/AI/chatbot.css";

// ✅ Load missions & normalize JSON (title/description/time/steps/images)
import {
  normalizeMissionFromJson,
  NormalizedMission,
} from "@/utils/normalizeMission";

type MissionCard = NormalizedMission & {
  isUnlocked: boolean;
  completed: boolean;
};

export default function MissionsPage() {
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebar();
  const [missionList, setMissionList] = useState<MissionCard[]>([]);
  const [loading, setLoading] = useState(true);
  const { userData, updateUserData } = useUser();

  // Use ref to store latest userData for event handler
  const userDataRef = useRef(userData);
  userDataRef.current = userData;
  // Calculate initial selected mission based on current progress
  const getInitialSelectedMissionIdx = () => {
    const currentMission = userData?.missionProgress || 0;
    const totalMissions = 14; // Assuming 14 missions total

    // If all missions are completed, default to mission 1 (index 0)
    if (currentMission >= totalMissions) {
      console.log(
        `🎯 [Missions] All missions completed, selecting mission 1 (index 0)`
      );
      return 0;
    }

    // Select the next mission to be completed (currentMission + 1, converted to 0-based index)
    const selectedIdx = Math.min(currentMission, totalMissions - 1);
    console.log(
      `🎯 [Missions] Selecting next mission at index ${selectedIdx} (currentMission: ${currentMission}, nextMission: ${
        currentMission + 1
      }, total: ${totalMissions})`
    );
    return selectedIdx;
  };

  const [selectedMissionIdx, setSelectedMissionIdx] = useState(0); // Start with mission 1 (index 0)
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Use real user data for progress bar
  const xpPoints = userData?.xp || 0;
  const currentMission = userData?.missionProgress || 0;
  const nextLabel = `Mission ${String(currentMission + 1).padStart(2, "0")}`;

  // Update selected mission index when user data is loaded
  useEffect(() => {
    if (userData?._id && missionList.length > 0) {
      const newSelectedIdx = getInitialSelectedMissionIdx();
      console.log(
        `🎯 [Missions] Updating selected mission index to ${newSelectedIdx} based on user data`
      );
      setSelectedMissionIdx(newSelectedIdx);
    }
  }, [userData?._id, userData?.missionProgress, missionList.length]);

  // Auto-collapse sidebar for mission 3 and beyond
  useEffect(() => {
    const missionNumber = selectedMissionIdx + 1; // Convert 0-based index to 1-based mission number
    if (missionNumber >= 3) {
      console.log(
        `🎯 [Missions] Auto-collapsing sidebar for mission ${missionNumber}`
      );
      setSidebarCollapsed(true);
    }
  }, [selectedMissionIdx, setSidebarCollapsed]);

  // Debug: Log user data
  console.log("🎯 [Missions] User data:", {
    userId: userData?._id,
    missionProgress: userData?.missionProgress,
    xp: userData?.xp,
    currentMission,
  });

  // Function to refresh missions with current user data
  const refreshMissions = useCallback(async () => {
    if (!userData?._id) return;

    try {
      console.log("🎯 [Missions] Manual refresh triggered");

      // Re-fetch all missions with updated unlock status
      const missionsMeta = await getAllMissionsMeta();

      if (missionsMeta.length === 0) {
        console.warn("🎯 [Missions] No missions found in database");
        return;
      }

      // OPTIMIZATION: Fetch user data once and reuse it
      const cachedUserData = await getUserProgress(userData._id);
      console.log(
        "🎯 [Missions] Cached user data for refresh:",
        cachedUserData
      );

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

      console.log(
        "🎯 [Missions] Refreshed missions with unlock status:",
        full.length
      );
      setMissionList(full);
    } catch (error) {
      console.error("🎯 [Missions] Error refreshing missions:", error);
    }
  }, [userData?._id]);

  useEffect(() => {
    const fetchMissions = async () => {
      try {
        setLoading(true);
        console.log("🎯 [Missions] Fetching missions with user data:", {
          userId: userData?._id,
          currentMission: userData?.missionProgress,
          xp: userData?.xp,
          refreshTrigger,
        });

        const metas = await getAllMissionsMeta();

        if (metas.length === 0) {
          console.warn("[Missions] No mission metadata found");
          setMissionList([]);
          return;
        }

        // OPTIMIZATION: Fetch user data once and reuse it
        let cachedUserData = null;
        if (userData?._id) {
          cachedUserData = await getUserProgress(userData._id);
          console.log("🎯 [Missions] Cached user data:", cachedUserData);
        }

        // OPTIMIZATION: Calculate unlock status without additional DB calls
        const missionsWithUnlockStatus = metas.map((m) => {
          let isUnlocked = false;
          if (userData?._id && cachedUserData) {
            const missionNumber = parseInt(m.mission_uid);
            const currentMission = cachedUserData.current_mission || 0;
            // Mission 1 is always unlocked, others are unlocked if missionNumber <= currentMission + 1
            isUnlocked =
              missionNumber === 1 || missionNumber <= currentMission + 1;
          } else {
            // Only mission 1 unlocked for non-authenticated users
            isUnlocked = parseInt(m.mission_uid) === 1;
          }
          return { ...m, isUnlocked };
        });

        // OPTIMIZATION: Use Promise.all instead of Promise.allSettled for better performance
        const settled = await Promise.allSettled(
          missionsWithUnlockStatus.map(async (m) => {
            const j = await getMissionJsonPublic(m.json_bucket, m.object_path);
            const norm = normalizeMissionFromJson(m, j);

            // OPTIMIZATION: Calculate completion status without additional DB calls
            let completed = false;
            if (userData?._id && cachedUserData) {
              const missionNumber = parseInt(m.mission_uid);
              const currentMission = cachedUserData.current_mission || 0;
              // A mission is completed if its number is less than or equal to current_mission
              completed = missionNumber <= currentMission;
            }

            return {
              ...norm,
              id: m.mission_uid,
              order_no: m.order_no,
              isUnlocked: m.isUnlocked || false,
              completed: completed,
            } as MissionCard;
          })
        );

        const full: MissionCard[] = [];
        settled.forEach((r, i) => {
          const m = missionsWithUnlockStatus[i];
          if (r.status === "fulfilled") {
            full.push({ ...r.value, isUnlocked: m.isUnlocked });
          } else {
            console.warn(
              "[Missions] JSON missing/failed for",
              m.mission_uid,
              r.reason
            );
            full.push({
              id: m.mission_uid,
              title: m.title || `Mission ${m.mission_uid}`,
              missionPageImage: `/mission${m.mission_uid}-missionPageImage.png`,
              missionDescription:
                m.description || `Mission ${m.mission_uid} (coming soon)`,
              layout: "StandardMissionLayout" as const,
              intro: { timeAllocated: "15 mins", image: undefined },
              steps: [],
              overlays: [],
              order_no: m.order_no,
              totalPoints: 0,
              isUnlocked: m.isUnlocked,
              completed: false,
            });
          }
        });

        console.log(
          "🎯 [Missions] Final mission list:",
          full.length,
          "missions loaded"
        );
        setMissionList(full);
      } catch (error) {
        console.error("[Missions] Fetch error:", error);
        setMissionList([
          {
            id: "01",
            title: "Intro Mission 1",
            missionPageImage: "/mission-dummy.png",
            missionDescription: "Fallback (check bucket/object_path)",
            layout: "StandardMissionLayout" as const,
            intro: { timeAllocated: "15 mins", image: undefined },
            steps: [],
            overlays: [],
            order_no: 1,
            totalPoints: 0,
            isUnlocked: true,
            completed: false,
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchMissions();
  }, [userData?._id, userData?.missionProgress, userData?.xp, refreshTrigger]);

  // Additional safety: Refresh missions when user data changes to ensure consistency
  useEffect(() => {
    if (userData?._id && missionList.length > 0) {
      console.log(
        "🎯 [Missions] User data changed, ensuring mission list consistency"
      );
      // Trigger a refresh to ensure mission status is up to date
      setRefreshTrigger((prev) => prev + 1);
    }
  }, [userData?.missionProgress]);

  // Global refresh function for mission completion
  useEffect(() => {
    const refreshMissions = async () => {
      if (userData?._id) {
        console.log("🎯 [Missions] Global refresh triggered");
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

      if (userData?._id) {
        try {
          // Refresh user data from database
          const freshUserData = await getUserProgress(userData._id);
          if (freshUserData) {
            console.log("🎯 [Missions] Refreshing user data:", freshUserData);
            updateUserData({
              xp: freshUserData.xp || 0,
              missionProgress: freshUserData.current_mission || 0,
              hasCompletedMission2: (freshUserData.current_mission || 0) >= 2,
            });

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

                const settled = await Promise.allSettled(
                  missionsWithUnlockStatus.map(async (m) => {
                    const j = await getMissionJsonPublic(
                      m.json_bucket,
                      m.object_path
                    );
                    const norm = normalizeMissionFromJson(m, j);
                    const missionNumber = parseInt(m.mission_uid);
                    const currentMission = freshUserData.current_mission || 0;
                    const completed = missionNumber <= currentMission;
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

                // Update selected mission to the next mission to be completed
                const newCurrentMission = freshUserData.current_mission || 0;
                const totalMissions = full.length;
                let newSelectedIdx;

                if (newCurrentMission >= totalMissions) {
                  // All missions completed, select mission 1 (index 0)
                  newSelectedIdx = 0;
                } else {
                  // Select the next mission to be completed (currentMission, converted to 0-based index)
                  newSelectedIdx = Math.min(
                    newCurrentMission,
                    totalMissions - 1
                  );
                }

                console.log(
                  `🎯 [Missions] Updating selected mission to index ${newSelectedIdx} (newCurrentMission: ${newCurrentMission}, nextMission: ${
                    newCurrentMission + 1
                  })`
                );
                setSelectedMissionIdx(newSelectedIdx);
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
          <div className="text-[#222E3A]">Loading missions…</div>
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
