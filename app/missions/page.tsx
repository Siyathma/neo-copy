"use client";

import React, { useEffect, useState, useCallback } from "react";
import SideNavbar from "@/components/SideNavbar";
import MissionProgressBar from "@/components/MissionProgressBar";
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
<<<<<<< HEAD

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
=======
  const [selectedMissionIdx, setSelectedMissionIdx] = useState(0);
>>>>>>> 1cbc1c07117c721ff70ab2c8ac7aacf11a798e2c
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Use real user data for progress bar
  const xpPoints = userData?.xp || 0;
  const currentMission = userData?.missionProgress || 0;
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
      console.log("🎯 [Missions] Fetched missions meta:", missionsMeta);

      if (missionsMeta.length === 0) {
        console.warn("🎯 [Missions] No missions found in database");
        return;
      }

      // Fetch JSON data for each mission and normalize
      const missionsData: NormalizedMission[] = [];

      for (const meta of missionsMeta) {
        try {
          console.log(
            `🎯 [Missions] Fetching JSON for mission ${meta.mission_uid}...`
          );
          const jsonData = await getMissionJsonPublic(
            meta.json_bucket,
            meta.object_path
          );

          const normalizedMission = normalizeMissionFromJson(meta, jsonData);

          // Check unlock status for this mission
          const isUnlocked = await isMissionUnlocked(
            userData._id!,
            meta.mission_uid
          );
          console.log(
            `🎯 [Missions] Mission ${meta.mission_uid} unlock status:`,
            isUnlocked
          );

          // Check completion status for this mission
          console.log(
            `🎯 [Missions] About to check completion for mission ${meta.mission_uid}`
          );
          let completed = false;
          try {
            completed = await isMissionAlreadyCompleted(
              userData._id!,
              meta.mission_uid
            );
            console.log(
              `🎯 [Missions] Mission ${meta.mission_uid} completion status:`,
              completed
            );
            console.log(
              `🎯 [Missions] User current_mission: ${userData.missionProgress}, Mission ID: ${meta.mission_uid}`
            );
          } catch (error) {
            console.error(
              `🎯 [Missions] Error checking completion for mission ${meta.mission_uid}:`,
              error
            );
            completed = false;
          }

          missionsData.push({
            ...normalizedMission,
            isUnlocked: isUnlocked || false,
            completed: completed || false,
          });
        } catch (missionError) {
          console.error(
            `🎯 [Missions] Error fetching mission ${meta.mission_uid}:`,
            missionError
          );
          // Continue with other missions even if one fails
        }
      }

      // Sort missions by order_no
      missionsData.sort((a, b) => (a.order_no || 0) - (b.order_no || 0));

      console.log(
        "🎯 [Missions] Refreshed missions with unlock status:",
        missionsData
      );
      setMissionList(missionsData as MissionCard[]);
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

        // Check unlock status for each mission
        const missionsWithUnlockStatus = await Promise.all(
          metas.map(async (m) => {
            const isUnlocked = userData?._id
              ? await isMissionUnlocked(userData._id, m.mission_uid)
              : parseInt(m.mission_uid) === 1; // Only mission 1 unlocked for non-authenticated users
            console.log(
              `🎯 [Missions] Mission ${m.mission_uid} unlock status:`,
              isUnlocked
            );
            return { ...m, isUnlocked };
          })
        );

        const settled = await Promise.allSettled(
          missionsWithUnlockStatus.map(async (m) => {
            console.log(
              `🎯 [Missions] Fetching JSON for mission ${m.mission_uid}:`,
              {
                json_bucket: m.json_bucket,
                object_path: m.object_path,
              }
            );
            const j = await getMissionJsonPublic(m.json_bucket, m.object_path);
            const norm = normalizeMissionFromJson(m, j);

            // Check completion status for this mission
            let completed = false;
            if (userData?._id) {
              console.log(
                `🎯 [Missions] About to check completion for mission ${m.mission_uid}`
              );
              try {
                completed = await isMissionAlreadyCompleted(
                  userData._id,
                  m.mission_uid
                );
                console.log(
                  `🎯 [Missions] Mission ${m.mission_uid} completion status:`,
                  completed
                );
                console.log(
                  `🎯 [Missions] User current_mission: ${userData.missionProgress}, Mission ID: ${m.mission_uid}`
                );
              } catch (error) {
                console.error(
                  `🎯 [Missions] Error checking completion for mission ${m.mission_uid}:`,
                  error
                );
                completed = false;
              }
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
          "🎯 [Missions] Final mission list with unlock status:",
          full.map((m) => ({
            id: m.id,
            title: m.title,
            isUnlocked: m.isUnlocked,
          }))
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

<<<<<<< HEAD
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

=======
>>>>>>> 1cbc1c07117c721ff70ab2c8ac7aacf11a798e2c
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

<<<<<<< HEAD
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
=======
            // Trigger a refresh of missions with a small delay to ensure user data is updated
            console.log("🎯 [Missions] Triggering mission list refresh");
            setTimeout(() => {
              refreshMissions();
            }, 100);
>>>>>>> 1cbc1c07117c721ff70ab2c8ac7aacf11a798e2c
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
<<<<<<< HEAD
  }, [updateUserData]);
=======
  }, [userData?._id, updateUserData]);
>>>>>>> 1cbc1c07117c721ff70ab2c8ac7aacf11a798e2c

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
          <MissionProgressBar
            missionLabel={nextLabel}
            xpPoints={xpPoints}
            progressPercent={
              missionList.length > 1
                ? (currentMission / (missionList.length - 1)) * 100
                : 0
            }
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
