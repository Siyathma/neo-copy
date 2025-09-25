"use client";

import React, { useEffect, useState, useCallback } from "react";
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
import { supabase } from "@/lib/supabaseClient";
import AIChatbot from "@/components/AI/chatbot";
import "@/components/AI/chatbot.css";
import { useRef } from "react";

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
  const { sidebarCollapsed } = useSidebar();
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

    // Otherwise, select the current mission (next mission to be completed)
    const selectedIdx = Math.min(currentMission, totalMissions - 1);
    console.log(
      `🎯 [Missions] Selecting current mission at index ${selectedIdx} (currentMission: ${currentMission}, total: ${totalMissions})`
    );
    return selectedIdx;
  };

  const [selectedMissionIdx, setSelectedMissionIdx] = useState(
    getInitialSelectedMissionIdx()
  );
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Use real user data for progress bar
  const xpPoints = userData?.xp || 0;
  const currentMission = userData?.missionProgress || 0;

  // Update selected mission when user progress changes
  useEffect(() => {
    const newSelectedIdx = getInitialSelectedMissionIdx();
    setSelectedMissionIdx(newSelectedIdx);
  }, [currentMission]);

  // Safety mechanism: Force refresh user data on page load to eliminate stale state
  useEffect(() => {
    const forceRefreshUserData = async () => {
      if (userData?._id) {
        try {
          const freshUserData = await getUserProgress(userData._id);
          if (freshUserData) {
            // Only update if there's a discrepancy to avoid unnecessary updates
            if (
              freshUserData.current_mission !== (userData?.missionProgress || 0)
            ) {
              console.log(
                "🎯 [Missions] Detected stale user data, refreshing context:",
                {
                  contextProgress: userData?.missionProgress,
                  databaseProgress: freshUserData.current_mission,
                }
              );
              updateUserData({
                xp: freshUserData.xp || 0,
                missionProgress: freshUserData.current_mission || 0,
                hasCompletedMission2: (freshUserData.current_mission || 0) >= 2,
              });
            }
          }
        } catch (error) {
          console.error(
            "🎯 [Missions] Error refreshing user data on page load:",
            error
          );
        }
      }
    };

    forceRefreshUserData();
  }, [userData?._id]); // Only run when user ID changes (page load)
  const nextLabel = `Mission ${String(currentMission + 1).padStart(2, "0")}`;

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

      // OPTIMIZATION: Always fetch fresh user data from database to avoid stale state
      const cachedUserData = await getUserProgress(userData._id);
      console.log("🎯 [Missions] Fresh user data for refresh:", cachedUserData);

      // OPTIMIZATION: Use Promise.allSettled for parallel processing
      const missionsData = await Promise.allSettled(
        missionsMeta.map(async (meta) => {
          const jsonData = await getMissionJsonPublic(
            meta.json_bucket,
            meta.object_path
          );
          const normalizedMission = normalizeMissionFromJson(meta, jsonData);

          // OPTIMIZATION: Calculate unlock and completion status using fresh database data only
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

        // OPTIMIZATION: Always fetch fresh user data from database to avoid stale state
        let cachedUserData = null;
        if (userData?._id) {
          cachedUserData = await getUserProgress(userData._id);
          console.log(
            "🎯 [Missions] Fresh user data from database:",
            cachedUserData
          );
        }

        // OPTIMIZATION: Calculate unlock status using fresh database data only
        const missionsWithUnlockStatus = metas.map((m) => {
          let isUnlocked = false;
          if (cachedUserData) {
            // Always use fresh database data, ignore potentially stale userData
            const missionNumber = parseInt(m.mission_uid);
            const currentMission = cachedUserData.current_mission || 0;
            // Mission 1 is always unlocked, others are unlocked if missionNumber <= currentMission + 1
            isUnlocked =
              missionNumber === 1 || missionNumber <= currentMission + 1;
          } else {
            // Only mission 1 unlocked for non-authenticated users or when no database data
            isUnlocked = parseInt(m.mission_uid) === 1;
          }
          return { ...m, isUnlocked };
        });

        // OPTIMIZATION: Use Promise.all instead of Promise.allSettled for better performance
        const settled = await Promise.allSettled(
          missionsWithUnlockStatus.map(async (m) => {
            const j = await getMissionJsonPublic(m.json_bucket, m.object_path);
            const norm = normalizeMissionFromJson(m, j);

            // OPTIMIZATION: Calculate completion status using fresh database data only
            let completed = false;
            if (cachedUserData) {
              // Always use fresh database data, ignore potentially stale userData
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

      // Force immediate refresh regardless of userData state
      console.log("🎯 [Missions] Force refreshing all data immediately");

      try {
        // Get user ID from event or current userData, with fallback to auth
        let userId = event.detail?.userId || userDataRef.current?._id;

        // If still no userId, try to get from auth
        if (!userId) {
          try {
            const {
              data: { user },
              error,
            } = await supabase.auth.getUser();
            if (user && !error) {
              userId = user.id;
              console.log("🎯 [Missions] Got user ID from auth:", userId);
            }
          } catch (authError) {
            console.error(
              "🎯 [Missions] Failed to get user from auth:",
              authError
            );
          }
        }

        if (userId) {
          const freshUserData = await getUserProgress(userId);
          if (freshUserData) {
            console.log("🎯 [Missions] Fresh user data:", freshUserData);

            // Update user data context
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
        } else {
          console.warn("🎯 [Missions] No user ID available for refresh");
          // Fallback to trigger refresh
          setRefreshTrigger((prev) => prev + 1);
        }
      } catch (error) {
        console.error("🎯 [Missions] Failed to refresh data:", error);
        // Fallback to trigger refresh
        setRefreshTrigger((prev) => prev + 1);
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
            key={`stepper-${missionList.length}-${currentMission}-${missionList
              .map((m) => (m.completed ? "1" : "0"))
              .join("")}`}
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
