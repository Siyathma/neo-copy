"use client";

import React, { useState, useEffect, useCallback } from "react";
import MissionIntro from "@/components/MissionIntro";
import MissionStep from "@/components/MissionStep";
import CongratsCard from "@/components/CongratsCard";
import StepQuestionCard from "@/components/StepQuestionCard";
import HelpNeoOverlay from "@/components/HelpNeoOverlay";
import HelpAcceptedOverlay from "@/components/HelpAcceptedOverlay";
import CountdownTimer from "@/components/CountdownTimer";
import StatusHeaderBar from "@/components/StatusHeaderBar";
import PlaygroundUnlocked from "@/components/PlaygroundUnlocked";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";
import { MissionStatePersistence } from "@/utils/missionStatePersistence";
import { NormalizedMission } from "@/utils/normalizeMission";
import { updateUserXP, isLastMission, getNextMissionId } from "@/utils/queries";
import { usbUpload } from "@/utils/usbUpload";
import { bluetoothUpload } from "@/utils/bluetoothUpload";
import { useRef } from "react";

// TypeScript definitions for Bluetooth API
interface BluetoothDevice {
  gatt?: BluetoothGATTServer;
  addEventListener: (event: string, handler: () => void) => void;
}

interface BluetoothGATTServer {
  connect(): Promise<BluetoothGATTServer>;
  disconnect(): void;
  connected: boolean;
  getPrimaryService(service: string): Promise<BluetoothGATTService>;
}

interface BluetoothGATTService {
  getCharacteristic(characteristic: string): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTCharacteristic {
  writeValue(data: ArrayBuffer): Promise<void>;
}

interface NotifiableCharacteristic extends BluetoothRemoteGATTCharacteristic {
  addEventListener(event: string, handler: (event: Event) => void): void;
  value: ArrayBuffer;
}

// Helper function to convert YouTube URLs to embed URLs
const getYouTubeEmbedUrl = (url: string): string => {
  if (!url) return "";

  // Handle different YouTube URL formats
  let videoId = "";

  if (url.includes("youtube.com/watch?v=")) {
    videoId = url.split("v=")[1]?.split("&")[0] || "";
  } else if (url.includes("youtu.be/")) {
    videoId = url.split("youtu.be/")[1]?.split("?")[0] || "";
  } else if (url.includes("youtube.com/embed/")) {
    return url; // Already an embed URL
  }

  return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
};

export default function StandardMissionLayout({
  mission,
  onStateChange,
  forceHideIntro = false,
  onStepQuestionChange,
  onNiceChange,
  onDontWorryChange,
  onCongratsChange,
  onHelpAcceptedChange,
  onTryAgain,
  onCurrentStepChange,
  onFinish,
  showHeader = false,
  sidebarCollapsed = false,
}: {
  mission: NormalizedMission;
  onStateChange?: (state: {
    showIntro: boolean;
    showCountdown: boolean;
  }) => void;
  forceHideIntro?: boolean;
  onStepQuestionChange?: (show: boolean) => void;
  onNiceChange?: (show: boolean) => void;
  onDontWorryChange?: (show: boolean) => void;
  onCongratsChange?: (show: boolean) => void;
  onHelpAcceptedChange?: (show: boolean) => void;
  onTryAgain?: () => void;
  onCurrentStepChange?: (step: number) => void;
  onFinish?: () => void;
  showHeader?: boolean;
  sidebarCollapsed?: boolean;
}) {
  const [showIntro, setShowIntro] = useState(true);
  const [showCountdown, setShowCountdown] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [showCongrats, setShowCongrats] = useState(false);
  const [showStepQuestion, setShowStepQuestion] = useState(false);
  const [showNice, setShowNice] = useState(false);
  const [showDontWorry, setShowDontWorry] = useState(false);
  const [showHelpNeo, setShowHelpNeo] = useState(false);
  const [showHelpAccepted, setShowHelpAccepted] = useState(false);
  const [showPlaygroundUnlocked, setShowPlaygroundUnlocked] = useState(false);
  const [hasSeenStepQuestion, setHasSeenStepQuestion] = useState(false);
  const [fromNo, setFromNo] = useState(false); // Track if user clicked "No" in step question
  const [isFirstCompletion, setIsFirstCompletion] = useState(true); // Track if this is first completion
  const [missionStartTime, setMissionStartTime] = useState<Date | null>(null); // Track when mission started
  const [showPlaygroundUnlock, setShowPlaygroundUnlock] = useState(false); // Track if playground unlock should be shown
  const [isLastMissionState, setIsLastMissionState] = useState(false); // Track if this is the last mission
  
  // Connection state
  const [isConnected, setIsConnected] = useState(false);
  const [connectionType, setConnectionType] = useState<"bluetooth" | "serial" | "none">("bluetooth");
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [tryingToConnect, setTryingToConnect] = useState(false);
  
  // Connection refs (same as playground)
  const portRef = useRef<unknown>(null);
  const bluetoothDeviceRef = useRef<BluetoothDevice | null>(null);
  const writeCharacteristicRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null);
  const notifyCharacteristicRef = useRef<NotifiableCharacteristic | null>(null);
  const server = useRef<BluetoothGATTServer | null>(null);
  
  const router = useRouter();
  const { userData, updateUserData } = useUser();

  // Undo functionality state
  const [canUndo, setCanUndo] = useState(false);
  const [undoFunction, setUndoFunction] = useState<(() => void) | null>(null);

  // Handle undo state changes from BlocklyComponent
  const handleUndoStateChange = useCallback(
    ({
      canUndo: newCanUndo,
      undoFunction: newUndoFunction,
    }: {
      canUndo: boolean;
      undoFunction: () => void;
    }) => {
      setCanUndo(newCanUndo);
      setUndoFunction(() => newUndoFunction);
    },
    []
  );

  // Debug playground unlock state changes
  useEffect(() => {
    console.log("🎯 showPlaygroundUnlock changed to:", showPlaygroundUnlock);
  }, [showPlaygroundUnlock]);

  // Check if this is the last mission
  useEffect(() => {
    const checkIfLastMission = async () => {
      try {
        const isLast = await isLastMission(mission.id);
        setIsLastMissionState(isLast);
        console.log("🎯 StandardMissionLayout: Is last mission:", isLast);
      } catch (error) {
        console.error(
          "🎯 StandardMissionLayout: Error checking if last mission:",
          error
        );
        setIsLastMissionState(false); // Default to not last on error
      }
    };

    checkIfLastMission();
  }, [mission.id]);

  // Load saved state on mount
  useEffect(() => {
    const savedState = MissionStatePersistence.getMissionState(
      mission.id.toString()
    );
    console.log(
      "🎯 StandardMissionLayout: Saved state for mission",
      mission.id,
      ":",
      savedState
    );
    if (savedState) {
      setCurrentStep(savedState.currentStep);
      setShowIntro(!savedState.showHeader);
      setShowCountdown(savedState.showCountdown);
      console.log(
        "🎯 StandardMissionLayout: Applied saved state - showCountdown:",
        savedState.showCountdown
      );
    }
  }, [mission.id]);

  // Notify parent of initial state
  useEffect(() => {
    console.log("🎯 StandardMissionLayout: Notifying parent of initial state");
    console.log(
      "🎯 StandardMissionLayout: onStateChange exists:",
      !!onStateChange
    );
    onStateChange?.({ showIntro: true, showCountdown: false });
  }, [onStateChange]);

  // Hide intro when forceHideIntro is true (after countdown completes)
  useEffect(() => {
    if (forceHideIntro) {
      setShowIntro(false);
      // Immediately notify parent that intro is hidden
      onStateChange?.({ showIntro: false, showCountdown: false });
    }
  }, [forceHideIntro, onStateChange]);

  // Notify parent when showStepQuestion changes
  useEffect(() => {
    onStepQuestionChange?.(showStepQuestion);
  }, [showStepQuestion, onStepQuestionChange]);

  // Notify parent when showNice changes
  useEffect(() => {
    onNiceChange?.(showNice);
  }, [showNice, onNiceChange]);

  // Notify parent when showDontWorry changes
  useEffect(() => {
    onDontWorryChange?.(showDontWorry);
  }, [showDontWorry, onDontWorryChange]);

  // Notify parent when showCongrats changes
  useEffect(() => {
    onCongratsChange?.(showCongrats);
  }, [showCongrats, onCongratsChange]);

  // Notify parent when showHelpAccepted changes
  useEffect(() => {
    onHelpAcceptedChange?.(showHelpAccepted);
  }, [showHelpAccepted, onHelpAcceptedChange]);

  // Notify parent when currentStep changes
  useEffect(() => {
    onCurrentStepChange?.(currentStep);
  }, [currentStep, onCurrentStepChange]);

  // Debug showCountdown changes
  useEffect(() => {
    console.log(
      "🎯 StandardMissionLayout: showCountdown changed to:",
      showCountdown
    );
  }, [showCountdown]);

  // Cleanup connections on unmount
  useEffect(() => {
    return () => {
      // Cleanup Bluetooth
      if (bluetoothDeviceRef.current?.gatt?.connected) {
        bluetoothDeviceRef.current.gatt.disconnect();
      }

      // Cleanup Serial port
      if (portRef.current) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const port = portRef.current as any;
          if (port && (port.readable || port.writable)) {
            port.close().catch(console.error);
          }
        } catch (error) {}
      }
    };
  }, []);

  // Listen for step progression events from page-level overlays
  useEffect(() => {
    const handleGoToElevationStep = () => {
      setCurrentStep(mission.steps.length - 1); // Go to elevation step
    };

    window.addEventListener("goToElevationStep", handleGoToElevationStep);
    return () => {
      window.removeEventListener("goToElevationStep", handleGoToElevationStep);
    };
  }, [mission.steps.length]);

  const handleStart = () => {
    console.log(
      "🎯 StandardMissionLayout: handleStart called for mission",
      mission.id
    );
    console.log(
      "🎯 StandardMissionLayout: Before setShowCountdown - showCountdown:",
      showCountdown
    );

    // Clear any saved state that might interfere
    MissionStatePersistence.clearMissionState();

    // Hide intro and show countdown
    setShowIntro(false);
    setShowCountdown(true);
    console.log(
      "🎯 StandardMissionLayout: After setShowCountdown - showCountdown should be true"
    );
    onStateChange?.({ showIntro: false, showCountdown: true });
  };
  const handleCountdownGo = () => {
    console.log(
      "🎯 StandardMissionLayout: handleCountdownGo called for mission",
      mission.id
    );
    setShowCountdown(false);
    setShowIntro(false);
    // Reset to first step when starting the mission
    setCurrentStep(0);
    // Set mission start time
    setMissionStartTime(new Date());
    console.log(
      "🎯 StandardMissionLayout: Mission started, currentStep set to 0"
    );
    console.log("🎯 StandardMissionLayout: Notifying parent to show header");
    console.log(
      "🎯 StandardMissionLayout: onStateChange exists:",
      !!onStateChange
    );
    onStateChange?.({ showIntro: false, showCountdown: false }); // Notify parent to show header
  };

  // Bluetooth connection function (same as playground)
  const connectBluetooth = useCallback(async () => {
    try {
      setConnectionStatus("connecting");
      // Request device
      if (!bluetoothDeviceRef.current) {
        const navBle = (
          navigator as unknown as {
            bluetooth: {
              requestDevice: (options: {
                filters: Array<{ name: string }>;
                optionalServices: string[];
              }) => Promise<BluetoothDevice>;
            };
          }
        ).bluetooth;
        bluetoothDeviceRef.current = await navBle.requestDevice({
          filters: [{ name: "Neo" }],
          optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"],
        });

        // Handle disconnection
        bluetoothDeviceRef.current.addEventListener(
          "gattserverdisconnected",
          async () => {
            setIsConnected(false);
            setConnectionStatus("disconnected");
            try {
              window.dispatchEvent(
                new CustomEvent("bleConnection", {
                  detail: { connected: false },
                })
              );
            } catch {}
          }
        );
      }

      if (!server.current?.connected) {
        const device = bluetoothDeviceRef.current;
        if (!device || !device.gatt) {
          throw new Error("No GATT available on device");
        }

        server.current = await device.gatt.connect();
        const service = await server.current?.getPrimaryService(
          "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
        );

        const characteristic = await service.getCharacteristic(
          "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
        );

        // Subscribe to notifications from TX characteristic
        const notifyCharacteristic = (await service.getCharacteristic(
          "6e400003-b5a3-f393-e0a9-e50e24dcca9e"
        )) as unknown as NotifiableCharacteristic;
        const handleNotification = (event: Event) => {
          try {
            const value = (event.target as unknown as NotifiableCharacteristic)
              .value;
            const decoder = new TextDecoder();
            const text = decoder.decode(value);
            console.log("BLE notification:", text);
          } catch (error) {
            console.error("Error handling BLE notification:", error);
          }
        };

        notifyCharacteristic.addEventListener(
          "characteristicvaluechanged",
          handleNotification
        );
        notifyCharacteristicRef.current = notifyCharacteristic;

        writeCharacteristicRef.current = characteristic;
        setConnectionStatus("connected");
        setIsConnected(true);
        setTryingToConnect(false);
        try {
          window.dispatchEvent(
            new CustomEvent("bleConnection", { detail: { connected: true } })
          );
        } catch {}
      }
    } catch (error) {
      console.error("Connection failed:", error);

      // Check if user cancelled the device selection
      if (
        error instanceof Error &&
        (error.name === "NotFoundError" || error.name === "NotAllowedError")
      ) {
        setConnectionStatus("disconnected");
        setIsConnected(false);
        setTryingToConnect(false); // Stop trying to connect
        return;
      }

      setConnectionStatus("disconnected");
      setIsConnected(false);
      if (tryingToConnect) {
        setTimeout(async () => {
          setTryingToConnect(false);
          await connectBluetooth();
        }, 2000);
      }
    }
  }, [tryingToConnect]);

  // Connection toggle handler (real implementation)
  const onConnectToggle = async (connected: boolean) => {
    if (connected) {
      try {
        if (connectionType === "bluetooth") {
          setTryingToConnect(true);
          await connectBluetooth();
        } else {
          // Serial connection - show connecting status first
          setConnectionStatus("connecting");
          setIsConnected(false);

          try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const navSerial = (
              navigator as unknown as {
                serial: { requestPort: () => Promise<any> };
              }
            ).serial;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            let port = (portRef.current as any) || null;

            // Request port selection if needed
            if (!port || !port.readable || !port.writable) {
              port = await navSerial.requestPort();
              await port.open({ baudRate: 115200 });

              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              (portRef as any).current = port;
            }

            // Only set connected after successful port opening
            setIsConnected(true);
            setConnectionStatus("connected");
          } catch (error) {
            console.error("Serial connection failed:", error);
            setConnectionStatus("disconnected");
            setIsConnected(false);
            throw error; // Re-throw to be caught by outer catch
          }
        }
      } catch {
        setConnectionStatus("disconnected");
        setIsConnected(false);
      }
    } else {
      setConnectionStatus("disconnecting");

      // Handle Bluetooth disconnection
      if (bluetoothDeviceRef.current?.gatt?.connected) {
        bluetoothDeviceRef.current.gatt.disconnect();
      }
      bluetoothDeviceRef.current = null;
      writeCharacteristicRef.current = null;
      notifyCharacteristicRef.current = null;

      // Handle Serial port disconnection
      if (portRef.current) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const port = portRef.current as any;
          if (port && (port.readable || port.writable)) {
            await port.close();
          }
        } catch (error) {}
      }
      portRef.current = null;

      setIsConnected(false);
      setConnectionStatus("disconnected");
    }
  };

  // Connection type change handler
  const onConnectionTypeChange = (type: "bluetooth" | "serial" | "none") => {
    if (isConnected) onConnectToggle(false);
    setConnectionType(type);
    if (type === "none") {
      setConnectionStatus("disconnected");
      setIsConnected(false);
    }
  };

  // Code execution function (placeholder for StandardMissionLayout)
  const executeCode = async () => {
    console.log("🚀 Execute code called in StandardMissionLayout");
    
    // For missions that don't have Blockly/code generation,
    // this could be used to execute predefined code or show a message
    if (!isConnected) {
      console.log("❌ Not connected to device");
      return;
    }
    
    console.log("✅ Connected to device, ready for code execution");
    // Future: Could execute predefined mission code here
  };

  // Helper to know if we're on the elevation step
  const isElevationStep = currentStep === mission.steps.length - 1;
  const isStep3 = currentStep === 2; // 0-based index

  // Next handler
  const handleNext = () => {
    if (isStep3) {
      // Only show StepQuestion if user hasn't seen it before in this session
      if (!hasSeenStepQuestion) {
        setShowStepQuestion(true);
        setHasSeenStepQuestion(true);
        return;
      } else {
        // User has already seen the question, go directly to elevation step
        const elevationStep = mission.steps.length - 1;
        setCurrentStep(elevationStep);
        onCurrentStepChange?.(elevationStep);
        return;
      }
    }
    if (isElevationStep) {
      // Only allow finish/try again here
      return;
    }
    const newStep = currentStep + 1;
    setCurrentStep(newStep);
    onCurrentStepChange?.(newStep);
  };

  // Previous handler
  const handlePrevious = () => {
    if (isElevationStep) {
      // Only Mission 1 has a special elevation step that goes back to step 3
      if (mission.id === "01") {
        setCurrentStep(2); // Go back to step 3 (index 2)
        onCurrentStepChange?.(2);
      } else {
        // For other missions, just go back one step
        const newStep = currentStep - 1;
        setCurrentStep(newStep);
        onCurrentStepChange?.(newStep);
      }
      return;
    }
    if (currentStep > 0) {
      const newStep = currentStep - 1;
      setCurrentStep(newStep);
      onCurrentStepChange?.(newStep);
    }
  };

  const handleBack = () => {
    setShowCongrats(false);

    // TEMPORARILY DISABLED: Playground unlock logic - playground is now enabled from the beginning
    // TODO: Re-enable this logic if playground unlock is needed again
    /*
    // Check if this is Mission 2 first completion - show playground unlock
    const isMission2 =
      mission.id === "M2" || mission.id === "02" || mission.id === "2";
    if (isMission2 && isFirstCompletion) {
      console.log("🎯 Mission 2 - showing playground unlock overlay on back");
      setShowPlaygroundUnlock(true);
    } else if (isFirstCompletion) {
    */

    if (isFirstCompletion) {
      // For all missions (including Mission 2), show HelpNeo overlay for first completion
      setShowHelpNeo(true);
    } else {
      // For practice completion, just go back to missions list
      router.push("/missions");
    }
  };

  // Playground unlock handlers
  const handlePlaygroundUnlockClose = () => {
    setShowPlaygroundUnlock(false);
    // Navigate back to missions page
    router.push("/missions");
  };

  const handlePlaygroundUnlockNext = () => {
    setShowPlaygroundUnlock(false);
    // Navigate to next mission (Mission 3)
    // Handle different mission ID formats: "03", "3", "M3", etc.
    let currentMissionNumber: number;
    if (mission.id.startsWith("M")) {
      // Handle "M3" format
      currentMissionNumber = Number(mission.id.substring(1));
    } else {
      // Handle "03", "3" format
      currentMissionNumber = Number(mission.id);
    }

    const nextMissionNumber = currentMissionNumber + 1;
    const nextMissionId = String(nextMissionNumber).padStart(2, "0");

    router.push(`/missions/${nextMissionId}`);
  };
  const handleNextMission = async () => {
    setShowCongrats(false);

    console.log("🎯 handleNextMission called for mission:", mission.id);
    console.log("🎯 isFirstCompletion:", isFirstCompletion);

    if (isFirstCompletion) {
      // Check if this is the last mission
      try {
        const isLast = await isLastMission(mission.id);
        console.log("🎯 Is last mission:", isLast);

        if (isLast) {
          // Last mission completed - go to progress page to celebrate
          console.log(
            "🎯 Last mission completed - navigating to progress page"
          );
          router.push("/progress");
        } else {
          // Not the last mission - go to next mission
          // Handle different mission ID formats: "03", "3", "M3", etc.
          let currentMissionNumber: number;
          if (mission.id.startsWith("M")) {
            // Handle "M3" format
            currentMissionNumber = Number(mission.id.substring(1));
          } else {
            // Handle "03", "3" format
            currentMissionNumber = Number(mission.id);
          }

          // Try to get the next mission ID dynamically
          const nextMissionId = await getNextMissionId(currentMissionNumber);

          if (nextMissionId) {
            console.log("🎯 Next mission ID:", nextMissionId);
            console.log("🎯 Full URL:", `/missions/${nextMissionId}`);
            router.push(`/missions/${nextMissionId}`);
          } else {
            // Fallback to progress page if no next mission found
            console.log(
              "🎯 No next mission found - navigating to progress page"
            );
            router.push("/progress");
          }
        }
      } catch (error) {
        console.error("🎯 Error checking if last mission:", error);
        // Fallback to progress page on error
        router.push("/progress");
      }
    } else {
      // For practice completion, go back to missions list
      console.log("🎯 Practice completion - going back to missions list");
      router.push("/missions");
    }
  };

  // Overlay handlers
  const handleStepQuestionYes = () => {
    setShowStepQuestion(false);
    setShowNice(true);
    setFromNo(false); // Reset fromNo when user clicks "Yes"
  };
  const handleStepQuestionNo = () => {
    setShowStepQuestion(false);
    setShowDontWorry(true);
    setFromNo(true); // Set fromNo to true when user clicks "No"
  };
  const handleNiceContinue = () => {
    setShowNice(false);
    setCurrentStep(mission.steps.length - 1); // Go to elevation step
  };
  const handleDontWorryContinue = () => {
    setShowDontWorry(false);
    setCurrentStep(mission.steps.length - 1); // Go to elevation step
  };
  const handleTryAgain = () => {
    setCurrentStep(0); // Go to step 1
    setHasSeenStepQuestion(false); // Reset step question state
    setFromNo(false); // Reset fromNo state
    onTryAgain?.(); // Notify parent
  };

  // Calculate time spent on mission
  const calculateTimeSpent = (): string => {
    if (!missionStartTime) return "0:00";

    const now = new Date();
    const diffMs = now.getTime() - missionStartTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);

    return `${diffMins}:${diffSecs.toString().padStart(2, "0")}`;
  };

  const handleFinish = async () => {
    try {
      // Update user XP with mission total points
      if (userData?._id) {
        const result = await updateUserXP(
          userData._id,
          mission.id,
          mission.totalPoints
        );

        if (result.success) {
          console.log(
            `🎯 Mission ${mission.id} completed successfully: ${result.message}`
          );
          console.log(
            "🎯 Setting isFirstCompletion to TRUE (first completion)"
          );
          setIsFirstCompletion(true); // This is first completion

          // Update local user data
          const isMission2 =
            mission.id === "M2" || mission.id === "02" || mission.id === "2";
          updateUserData({
            xp: (userData.xp || 0) + result.xpAdded,
            missionProgress: result.missionProgress,
            hasCompletedMission2: isMission2
              ? true
              : userData.hasCompletedMission2,
          });

          // Trigger a custom event to refresh user data in parent components
          window.dispatchEvent(
            new CustomEvent("missionCompleted", {
              detail: {
                missionId: mission.id,
                xpAdded: result.xpAdded,
                newMissionProgress: result.missionProgress,
              },
            })
          );
        } else {
          console.log(
            `🎯 Mission ${mission.id} already completed: ${result.message}`
          );
          console.log(
            "🎯 Setting isFirstCompletion to FALSE (practice completion)"
          );
          setIsFirstCompletion(false); // This is practice completion
          // Still show congrats for practice completion
        }
      }

      onFinish?.(); // Notify parent that finish was clicked

      // Stop the mission timer
      if (
        typeof window !== "undefined" &&
        (window as any).missionTimerControls
      ) {
        (window as any).missionTimerControls.pause();
      }
      // Always show congrats card first
      setShowCongrats(true);
    } catch (error) {
      console.error("Error updating user XP:", error);
      // Stop the mission timer
      if (
        typeof window !== "undefined" &&
        (window as any).missionTimerControls
      ) {
        (window as any).missionTimerControls.pause();
      }
      // Still show congrats even if XP update fails
      onFinish?.();
      setShowCongrats(true);
    }
  };

  useEffect(() => {
    if (showHelpAccepted) {
      const timeout = setTimeout(() => {
        // Navigate to next mission for all missions
        // Handle different mission ID formats: "03", "3", "M3", etc.
        let currentMissionNumber: number;
        if (mission.id.startsWith("M")) {
          // Handle "M3" format
          currentMissionNumber = Number(mission.id.substring(1));
        } else {
          // Handle "03", "3" format
          currentMissionNumber = Number(mission.id);
        }

        const nextMissionNumber = currentMissionNumber + 1;
        const nextMissionId = String(nextMissionNumber).padStart(2, "0");

        router.push(`/missions/${nextMissionId}`);
      }, 1500);
      return () => clearTimeout(timeout);
    }
  }, [showHelpAccepted, router, mission.id]);

  if (showIntro) {
    return (
      <MissionIntro
        missionNumber={Number(mission.id)}
        title={mission.title}
        timeAllocated={mission.intro.timeAllocated}
        image={mission.intro.image || mission.missionPageImage || ""}
        instructions={mission.missionDescription}
        onStart={handleStart}
        onMissionStart={handleCountdownGo}
      />
    );
  }

  // Show intro when showIntro is true and not forceHideIntro, or when countdown is active
  if ((showIntro && !forceHideIntro) || showCountdown) {
    return (
      <>
        <MissionIntro
          missionNumber={Number(mission.id)}
          title={mission.title}
          timeAllocated={mission.intro.timeAllocated}
          image={mission.intro.image || mission.missionPageImage || ""}
          instructions={mission.missionDescription}
          onStart={handleStart}
          onMissionStart={handleCountdownGo}
        />
        {/* Countdown Overlay on MissionIntro */}
        {showCountdown && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center">
            <div className="absolute inset-0 bg-black opacity-85" />
            <CountdownTimer onGo={handleCountdownGo} />
          </div>
        )}
      </>
    );
  }

  // Safety check to ensure mission data is loaded
  if (!mission.steps || mission.steps.length === 0) {
    return <div>Loading mission data...</div>;
  }

  // Ensure currentStep is within valid bounds
  const validCurrentStep = Math.max(
    0,
    Math.min(currentStep, mission.steps.length - 1)
  );
  if (validCurrentStep !== currentStep) {
    console.warn(`Step index ${currentStep} adjusted to ${validCurrentStep}`);
    setCurrentStep(validCurrentStep);
    return <div>Loading...</div>;
  }

  // Get current step data safely
  const currentStepData = mission.steps[currentStep];
  if (!currentStepData) {
    console.error(`Step data not found for index ${currentStep}`);
    return <div>Error: Step data not found</div>;
  }

  // Debug step 4 image issue
  console.log(`🎯 Step ${currentStep + 1} data:`, {
    stepIndex: currentStep,
    stepDisplayNumber: currentStep + 1,
    title: currentStepData.title,
    image: currentStepData.image,
    hasImage: !!currentStepData.image,
    isElevationStep: currentStep === mission.steps.length - 1,
    totalSteps: mission.steps.length,
    allSteps: mission.steps.map((s, idx) => ({
      index: idx,
      displayNumber: idx + 1,
      title: s.title,
      image: s.image,
      hasImage: !!s.image,
    })),
  });

  // Always render MissionStep in the background
  return (
    <div
      className="relative overflow-hidden"
      style={{
        height: "100vh",
        width: "100%",
      }}
    >
      {/* Always show header when not in intro or countdown */}
      {!showIntro && !showCountdown && (
        <StatusHeaderBar
          missionNumber={Number(mission.id)}
          title={mission.title}
          timeAllocated={mission.intro.timeAllocated}
          liveUsers={0}
          isConnected={isConnected}
          setIsConnected={setIsConnected}
          onConnectToggle={onConnectToggle}
          onConnectionTypeChange={onConnectionTypeChange}
          setConnectionStatus={setConnectionStatus}
          connectionStatus={connectionStatus}
          connectionType={connectionType}
          isUploading={false}
          isRunning={false}
          onRun={executeCode}
          onUndo={undoFunction || undefined}
          canUndo={canUndo}
          sidebarCollapsed={sidebarCollapsed}
        />
      )}

      {/* Main Content Area - Responsive Image Container */}
      <div className="h-full flex flex-col px-6 pt-6 mt-[65px] pb-[200px]">
        {/* Step Image Container - Responsive */}
        <div className="flex-1 flex items-center justify-center mb-4">
          {currentStepData.image ? (
            <div className="w-full max-w-4xl h-full max-h-[50vh] bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden">
              {/* For Mission 1, check if it's a YouTube URL or regular image/video */}
              {/* For Mission 2, handle GIFs properly */}
              {mission.id === "01" || mission.id === "1" ? (
                <>
                  {/* Check if it's a YouTube URL */}
                  {currentStepData.image?.includes("youtube.com") ||
                  currentStepData.image?.includes("youtu.be") ? (
                    <div className="w-full h-full flex items-center justify-center">
                      <iframe
                        src={getYouTubeEmbedUrl(currentStepData.image)}
                        title={`Step ${currentStep + 1} Video`}
                        className="w-full h-full max-w-4xl max-h-[50vh]"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        onLoad={() =>
                          console.log(
                            `✅ Step ${
                              currentStep + 1
                            } YouTube video loaded successfully:`,
                            currentStepData.image
                          )
                        }
                        onError={(e) =>
                          console.error(
                            `❌ Step ${
                              currentStep + 1
                            } YouTube video failed to load:`,
                            currentStepData.image,
                            e
                          )
                        }
                      />
                    </div>
                  ) : (
                    /* For non-YouTube URLs, try video first, then fallback to image */
                    <>
                      <video
                        src={currentStepData.image.replace(
                          /\.(jpg|jpeg|png|gif|webp)$/i,
                          ".mp4"
                        )}
                        controls
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          // If video fails, hide video and show image
                          const target = e.target as HTMLVideoElement;
                          const img =
                            target.nextElementSibling as HTMLImageElement;
                          if (img) {
                            img.style.display = "block";
                            target.style.display = "none";
                          }
                        }}
                      />
                      <img
                        src={currentStepData.image}
                        alt={`Step ${currentStep + 1}`}
                        className="w-full h-full object-contain"
                        onLoad={() =>
                          console.log(
                            `✅ Step ${
                              currentStep + 1
                            } image loaded successfully:`,
                            currentStepData.image
                          )
                        }
                        onError={(e) =>
                          console.error(
                            `❌ Step ${currentStep + 1} image failed to load:`,
                            currentStepData.image,
                            e
                          )
                        }
                        style={{ display: "none" }}
                      />
                    </>
                  )}
                </>
              ) : (
                /* For Mission 2 and other missions, show image (including GIFs) */
                <>
                  {console.log(
                    `🎯 [StandardMissionLayout] Rendering Step ${
                      currentStep + 1
                    } with image:`,
                    currentStepData.image
                  )}
                  <img
                    src={currentStepData.image}
                    alt={`Step ${currentStep + 1}`}
                    className="w-full h-full object-contain"
                    onLoad={() =>
                      console.log(
                        `✅ Step ${currentStep + 1} ${
                          currentStepData.image?.toLowerCase().includes(".gif")
                            ? "GIF"
                            : "image"
                        } loaded successfully:`,
                        currentStepData.image
                      )
                    }
                    onError={(e) => {
                      // For Mission 2, if GIF fails, try PNG fallback (only for step1-image)
                      if (
                        (mission.id === "02" || mission.id === "2") &&
                        currentStepData.image?.toLowerCase().includes(".gif") &&
                        currentStepData.image
                          ?.toLowerCase()
                          .includes("step1-image")
                      ) {
                        const pngUrl = currentStepData.image.replace(
                          /\.gif$/i,
                          ".png"
                        );
                        console.log(
                          `🎯 [StandardMissionLayout] Step 1 GIF failed, trying PNG fallback: ${pngUrl}`
                        );
                        const target = e.target as HTMLImageElement;
                        // Clear the error handler to prevent infinite loops
                        target.onerror = null;
                        target.src = pngUrl;
                      } else {
                        console.error(
                          `❌ Step ${currentStep + 1} ${
                            currentStepData.image
                              ?.toLowerCase()
                              .includes(".gif")
                              ? "GIF"
                              : "image"
                          } failed to load:`,
                          currentStepData.image,
                          e
                        );
                      }
                    }}
                  />
                </>
              )}
            </div>
          ) : (
            <div className="w-full max-w-4xl h-full max-h-[50vh] bg-red-50 rounded-3xl border-2 border-dashed border-red-200 flex items-center justify-center">
              <div className="text-center text-red-600">
                <p className="text-lg font-semibold">No Image Found</p>
                <p className="text-sm">Step {currentStep + 1}</p>
                <p className="text-xs mt-2">
                  Image property: {JSON.stringify(currentStepData.image)}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* NEW: Enhanced Instruction Panel at Bottom */}
      <div
        className="absolute bg-white border-t border-[#E0E6ED] py-4 px-6 z-40 h-[200px] overflow-y-auto shadow-lg"
        style={{
          bottom: "0px",
          left: "0px",
          right: "0px",
        }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col gap-2">
            {/* Step Progress */}
            <div className="text-xs text-gray-500">
              Step {currentStep + 1} of {mission.steps.length}
            </div>

            {/* Step Title */}
            {currentStepData.title && (
              <h3 className="text-base font-semibold text-[#222E3A]">
                {currentStepData.title}
              </h3>
            )}

            {/* Step Instructions */}
            {currentStepData.text && (
              <p className="text-sm text-[#333] leading-tight">
                {currentStepData.text}
              </p>
            )}

            {/* Navigation Buttons and Note Section - Side by Side */}
            <div className="flex flex-col lg:flex-row gap-3 mt-2 pt-2">
              {/* Step Note - Left Side */}
              {currentStepData.note &&
                currentStepData.note.trim().length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-md p-3 flex-1">
                    <p className="text-sm text-amber-700">
                      <span className="font-semibold">Note:</span>{" "}
                      {currentStepData.note}
                    </p>
                  </div>
                )}

              {/* Navigation Buttons - Right Side */}
              <div className="flex flex-col gap-3 lg:min-w-[200px]">
                <div className="flex gap-3 flex-wrap">
                  {/* Previous Button */}
                  {currentStep > 0 && (
                    <button
                      onClick={handlePrevious}
                      className="w-24 px-4 py-2 rounded-full font-medium bg-[#E0E6ED] text-[#222E3A] hover:bg-[#D0D6DD] transition-colors"
                    >
                      Previous
                    </button>
                  )}

                  {/* Next Button */}
                  {!isElevationStep &&
                    currentStep < mission.steps.length - 1 && (
                      <button
                        onClick={handleNext}
                        className="w-24 px-4 py-2 rounded-full font-medium bg-black text-white hover:bg-[#222E3A] transition-colors"
                      >
                        Next
                      </button>
                    )}

                  {/* Finish Button */}
                  {isElevationStep && !fromNo && (
                    <button
                      onClick={handleFinish}
                      className="w-24 px-4 py-2 rounded-full font-medium bg-[#00AEEF] text-white hover:bg-[#0A6CFF] transition-colors"
                    >
                      Finish
                    </button>
                  )}

                  {/* Try Again Button */}
                  {isElevationStep && fromNo && (
                    <button
                      onClick={handleTryAgain}
                      className="w-24 px-4 py-2 rounded-full font-medium bg-orange-600 text-white hover:bg-orange-700 transition-colors"
                    >
                      Try Again
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* StepQuestionCard overlay */}
      {showStepQuestion && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-50 z-[60]" />
          <div className="relative z-[70]">
            <StepQuestionCard
              question="Did you follow the steps correctly?"
              onYes={handleStepQuestionYes}
              onNo={handleStepQuestionNo}
            />
          </div>
        </div>
      )}

      {/* Nice overlay */}
      {showNice && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-50 z-[60]" />
          <div className="relative z-[70]">
            <div className="bg-white rounded-2xl shadow-lg px-8 py-8 flex items-center min-w-[400px] max-w-[50vw]">
              {/* Left Side - Happy Robot */}
              <div className="mr-8">
                <img
                  src="/happy-robot-correct-3.png"
                  alt="Happy Robot"
                  className="w-64 h-64 object-contain"
                />
              </div>

              {/* Right Side - Message and Button */}
              <div className="flex flex-col flex-1">
                <div className="mb-6 text-2xl font-bold text-[#222E3A]">
                  Great!
                </div>
                <div className="mb-6 text-lg text-[#222E3A] font-regular">
                  You&apos;re doing well! Let&apos;s continue to the final step.
                </div>
                <div className="flex justify-start">
                  <button
                    onClick={handleNiceContinue}
                    className="px-12 py-3 rounded-3xl bg-black text-white font-bold text-base focus:outline-none focus:ring-2 focus:ring-black transition hover:bg-gray-800"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Don't Worry overlay */}
      {showDontWorry && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-50 z-[60]" />
          <div className="relative z-[70]">
            <div className="bg-white rounded-2xl shadow-lg px-8 py-8 flex items-center min-w-[400px] max-w-[50vw]">
              {/* Left Side - Sad Robot */}
              <div className="mr-8">
                <img
                  src="/sad-robot-wrong-answer-2.png"
                  alt="Sad Robot"
                  className="w-64 h-64 object-contain"
                />
              </div>

              {/* Right Side - Message and Button */}
              <div className="flex flex-col flex-1">
                <div className="mb-6 text-2xl font-bold text-[#222E3A]">
                  Don&apos;t Worry!
                </div>
                <div className="mb-6 text-lg text-[#222E3A] font-regular">
                  It&apos;s okay to make mistakes. Let&apos;s try the final step
                  together.
                </div>
                <div className="flex justify-start">
                  <button
                    onClick={handleDontWorryContinue}
                    className="px-12 py-3 rounded-3xl bg-black text-white font-bold text-base focus:outline-none focus:ring-2 focus:ring-black transition hover:bg-gray-800"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Playground Unlock overlay - only for Mission 2 first completion */}
      {showPlaygroundUnlock && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-85" />
          <PlaygroundUnlocked onClose={handlePlaygroundUnlockClose} />
        </div>
      )}

      {/* CongratsCard overlay */}
      {showCongrats && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-85" />
          <CongratsCard
            onBack={handleBack}
            onNextMission={handleNextMission}
            headline={
              isFirstCompletion ? "Congratulations!" : "Great Practice!"
            }
            subtitle={
              isFirstCompletion
                ? `You completed mission ${mission.id} successfully!`
                : `You completed mission ${mission.id} again for practice.`
            }
            points={isFirstCompletion ? mission.totalPoints : 0}
            nextMissionText={
              isFirstCompletion
                ? (() => {
                    if (isLastMissionState) {
                      return "View Progress";
                    } else {
                      // Show next mission number
                      let currentMissionNumber: number;
                      if (mission.id.startsWith("M")) {
                        currentMissionNumber = Number(mission.id.substring(1));
                      } else {
                        currentMissionNumber = Number(mission.id);
                      }
                      const nextMissionNumber = currentMissionNumber + 1;
                      return `Mission ${String(nextMissionNumber).padStart(
                        2,
                        "0"
                      )}`;
                    }
                  })()
                : "Back to Missions"
            }
            isPracticeCompletion={!isFirstCompletion}
            timeSpent={calculateTimeSpent()}
            robotImageSrc="/confettiBot.png"
          />
        </div>
      )}

      {/* Overlay for HelpNeoOverlay (after mission 1, on back from congrats) */}
      {showHelpNeo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-50" />
          <HelpNeoOverlay
            headline="Hey, Neo needs your help!"
            subtitle="He needs you the most right now!"
            imageSrc="/crying-bot.png"
            laterText="Yes, But later"
            helpText="I will help!"
            onLater={() => {
              setShowHelpNeo(false);
              router.push("/missions");
            }}
            onHelp={() => {
              setShowHelpNeo(false);
              setShowHelpAccepted(true);
            }}
          />
        </div>
      )}
      {showHelpAccepted && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-50" />
          <HelpAcceptedOverlay currentMissionId={String(mission.id)} />
        </div>
      )}
    </div>
  );
}
