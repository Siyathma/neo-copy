"use client";
import { useState, useEffect, useCallback, useRef } from "react";

// Custom CSS for bulb animation
const bulbAnimationStyle = `
  @keyframes bulb-shine {
    0% { 
      filter: brightness(1) drop-shadow(0 0 0px rgba(0, 174, 239, 0));
    }
    25% { 
      filter: brightness(1.3) drop-shadow(0 0 15px rgba(0, 174, 239, 0.8));
    }
    50% { 
      filter: brightness(1.1) drop-shadow(0 0 20px rgba(0, 174, 239, 0.9));
    }
    75% { 
      filter: brightness(1.4) drop-shadow(0 0 18px rgba(0, 174, 239, 0.7));
    }
    100% { 
      filter: brightness(1) drop-shadow(0 0 10px rgba(0, 174, 239, 0.5));
    }
  }
  
  .bulb-shine-animation {
    animation: bulb-shine 1.5s ease-in-out 4;
  }
`;
import MissionIntro from "@/components/MissionIntro";
import CountdownTimer from "@/components/CountdownTimer";
import StatusHeaderBar from "@/components/StatusHeaderBar";
import CongratsCard from "@/components/CongratsCard";
import ReportCard from "@/components/ReportCard";
import LearningMaterialsPopup from "@/components/LearningMaterialsPopup";
// import StepQuestionCard from "@/components/StepQuestionCard";
import MCQCard from "@/components/MCQCard";
import StepSuccessCard from "@/components/StepSuccessCard";
import StepRetryCard from "@/components/StepRetryCard";
// import HelpNeoOverlay from "@/components/HelpNeoOverlay";
// import HelpAcceptedOverlay from "@/components/HelpAcceptedOverlay";
// import { useRouter } from "next/navigation";
// import { missions } from "@/data/missions";
import { useUser } from "@/context/UserContext";
import { MissionStatePersistence } from "@/utils/missionStatePersistence";
import BlocklyComponent from "@/components/Blockly/BlocklyComponent";
import {
  updateUserXP,
  isMissionAlreadyCompleted,
  isLastMission,
  getNextMissionId,
} from "@/utils/queries";
import AIChatbot from "@/components/AI/chatbot";
import YouTubeVideo from "@/components/YouTubeVideo";
import "@/components/AI/chatbot.css";
import { usbUpload } from "@/utils/usbUpload";
import { bluetoothUpload } from "@/utils/bluetoothUpload";
import { checkIfMicroPythonNeeded } from "@/utils/firmwareInstaller";
import ConnectionTypePopup from "@/components/ConnectionTypePopup";
import BluetoothSetupPopup from "@/components/BluetoothSetupPopup";
import DebugStepsPopup from "@/components/DebugStepsPopup";
import FirmwareInstallPopup from "@/components/FirmwareInstallPopup";
import USBPortSelectionPopup from "@/components/USBPortSelectionPopup";
import USBDebugStepsPopup from "@/components/USBDebugStepsPopup";
import FirmwareInstallModal from "@/components/FirmwareInstallModal";
import UploadToast from "@/components/UploadToast";
import ClearOptionsPopup from "@/components/ClearOptionsPopup";
import SerialConsole from "@/components/SerialConsole";
import * as Blockly from "blockly/core";

// Bluetooth type declarations
interface BluetoothGATT {
  connected: boolean;
  connect: () => Promise<BluetoothGATTServer>;
  disconnect: () => void;
}

interface BluetoothGATTServer {
  connected: boolean;
  getPrimaryService: (serviceId: string) => Promise<BluetoothGATTService>;
}

interface BluetoothGATTService {
  getCharacteristic: (
    characteristicId: string
  ) => Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTCharacteristic {
  writeValue: (value: BufferSource) => Promise<void>;
  value?: DataView;
}

interface NotifiableCharacteristic extends BluetoothRemoteGATTCharacteristic {
  startNotifications: () => Promise<NotifiableCharacteristic | void>;
  addEventListener: (
    type: "characteristicvaluechanged",
    listener: (ev: Event) => void
  ) => void;
}

interface BluetoothDevice {
  gatt?: BluetoothGATT;
  addEventListener: (event: string, callback: () => void) => void;
  name?: string;
  id?: string;
}

export default function BlocklySplitLayout({
  mission,
  sidebarCollapsed = false,
  onStateChange,
  forceHideIntro = false,
  onStepQuestionChange,
  onNiceChange,
  onDontWorryChange,
  onCongratsChange,
  onHelpAcceptedChange,
  // onTryAgain,
  onMCQAnswer,
  onMCQChange,
  // fromNo = false,
  onCurrentStepChange,
  onFinish,
  onUploadCode,
  // isUploading = false,
  onWorkspaceChange,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  mission: any;
  sidebarCollapsed?: boolean;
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
  onMCQAnswer?: (selectedAnswer: number) => void;
  onMCQChange?: (show: boolean, stepIndex: number) => void;
  fromNo?: boolean;
  onCurrentStepChange?: (step: number) => void;
  onFinish?: () => void;
  onUploadCode?: (code: string) => void;
  isUploading?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onWorkspaceChange?: (workspace: any) => void;
}) {
  const [showIntro, setShowIntro] = useState(true);
  const [showCountdown, setShowCountdown] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [showCongrats, setShowCongrats] = useState(false);
  const [showReportCard, setShowReportCard] = useState(false);
  const [showStepQuestion, setShowStepQuestion] = useState(false);
  const [isLastMissionState, setIsLastMissionState] = useState(false); // Track if this is the last mission
  const [showMCQ, setShowMCQ] = useState(false);
  const [showNice, setShowNice] = useState(false);
  const [showDontWorry, setShowDontWorry] = useState(false);
  const [showHelpNeo, setShowHelpNeo] = useState(false);
  const [showHelpAccepted, setShowHelpAccepted] = useState(false);
  const [showLearningPopup, setShowLearningPopup] = useState(false);
  const [learningPopupDismissed, setLearningPopupDismissed] = useState(false);
  const [showBulbAnimation, setShowBulbAnimation] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [answeredMCQs, setAnsweredMCQs] = useState<Set<number>>(new Set());

  // Show learning popup for Mission 2+ when starting the mission (step 0)
  useEffect(() => {
    if (!showIntro && !showCountdown && currentStep === 0) {
      const missionNumber = parseInt(mission.id);
      if (missionNumber >= 2) {
        // Check if there are learning materials to show
        const hasLearningContent =
          (mission.intro?.learn_before_you_code &&
            mission.intro.learn_before_you_code.length > 0) ||
          (mission.intro?.requirements &&
            mission.intro.requirements.length > 0);

        if (hasLearningContent && !learningPopupDismissed) {
          // Show popup after a short delay to let the UI settle
          const timer = setTimeout(() => {
            setShowLearningPopup(true);
          }, 1000);
          return () => clearTimeout(timer);
        }
      }
    }
  }, [
    showIntro,
    showCountdown,
    currentStep,
    mission.id,
    mission.intro,
    learningPopupDismissed,
  ]);
  const [isFirstCompletion, setIsFirstCompletion] = useState(true);
  const [isFirstCompletionForCard, setIsFirstCompletionForCard] =
    useState(true);
  const [missionStartTime, setMissionStartTime] = useState<Date | null>(null);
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

  // Connection state
  const [isConnected, setIsConnected] = useState(false);
  const [connectionType, setConnectionType] = useState<
    "bluetooth" | "serial" | "none"
  >("bluetooth");
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [tryingToConnect, setTryingToConnect] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState(0);
  const batteryValuesRef = useRef<number[]>([]); // Store last 20 values
  const [showFirmwareModal, setShowFirmwareModal] = useState(false);

  // Connection popup states
  const [showConnectionTypePopup, setShowConnectionTypePopup] = useState(false);
  const [showBluetoothSetupPopup, setShowBluetoothSetupPopup] = useState(false);
  const [showDebugStepsPopup, setShowDebugStepsPopup] = useState(false);
  const [showFirmwareInstallPopup, setShowFirmwareInstallPopup] =
    useState(false);
  const [firmwareInstalled, setFirmwareInstalled] = useState(false);
  const [showUSBPortSelectionPopup, setShowUSBPortSelectionPopup] =
    useState(false);
  const [showUSBDebugStepsPopup, setShowUSBDebugStepsPopup] = useState(false);
  const [selectedUsbPort, setSelectedUsbPort] = useState<string | null>(null);
  const [showClearOptionsPopup, setShowClearOptionsPopup] = useState(false);

  // Upload toast state
  const [showUploadToast, setShowUploadToast] = useState(false);
  const [uploadToastMessage, setUploadToastMessage] = useState("");
  const [uploadToastType, setUploadToastType] = useState<
    "uploading" | "success" | "error"
  >("uploading");

  // Connection refs
  const portRef = useRef<unknown>(null);
  const bluetoothDeviceRef = useRef<BluetoothDevice | null>(null);
  const writeCharacteristicRef =
    useRef<BluetoothRemoteGATTCharacteristic | null>(null);
  const readCharacteristicRef =
    useRef<NotifiableCharacteristic | null>(null);
  const server = useRef<BluetoothGATTServer | null>(null);

  // Check if this is the last mission
  useEffect(() => {
    const checkIfLastMission = async () => {
      try {
        const isLast = await isLastMission(mission.id);
        setIsLastMissionState(isLast);
        console.log("🎯 BlocklySplitLayout: Is last mission:", isLast);
      } catch (error) {
        console.error(
          "🎯 BlocklySplitLayout: Error checking if last mission:",
          error
        );
        setIsLastMissionState(false); // Default to not last on error
      }
    };

    checkIfLastMission();
  }, [mission.id]);

  // Debug: Monitor generatedCode changes
  useEffect(() => {
    console.log("🔄 BlocklySplitLayout: generatedCode changed:", {
      length: generatedCode?.length,
      content:
        generatedCode?.substring(0, 100) +
        (generatedCode?.length > 100 ? "..." : ""),
    });
  }, [generatedCode]);

  // Load saved state on mount
  useEffect(() => {
    const savedState = MissionStatePersistence.getMissionState(
      mission.id.toString()
    );
    if (savedState) {
      console.log("🔄 BlocklySplitLayout: Loading saved state:", savedState);
      setCurrentStep(savedState.currentStep);
      setShowIntro(!savedState.showHeader);
      setShowCountdown(savedState.showCountdown);
    }
  }, [mission.id]);

  // Notify parent of initial state
  useEffect(() => {
    onStateChange?.({ showIntro: true, showCountdown: false });
  }, [onStateChange]);

  // Hide intro when forceHideIntro is true (after countdown completes)
  useEffect(() => {
    if (forceHideIntro) {
      console.log(
        "🎯 BlocklySplitLayout: forceHideIntro received, setting showIntro to false"
      );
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

  // Call handleMissionComplete when CongratsCard is shown
  useEffect(() => {
    if (showCongrats) {
      handleMissionComplete();
    }
  }, [showCongrats]);

  // Notify parent when showHelpAccepted changes
  useEffect(() => {
    onHelpAcceptedChange?.(showHelpAccepted);
  }, [showHelpAccepted, onHelpAcceptedChange]);

  // Notify parent when currentStep changes
  useEffect(() => {
    onCurrentStepChange?.(currentStep);
  }, [currentStep, onCurrentStepChange]);

  // Check if mission has been completed before (for Mission 2+)
  useEffect(() => {
    const checkMissionCompletion = async () => {
      if (!userData?._id) return;

      const missionNumber = parseInt(mission.id.replace(/\D/g, "")) || 0;
      if (missionNumber >= 2) {
        try {
          const alreadyCompleted = await isMissionAlreadyCompleted(
            userData._id,
            mission.id
          );
          console.log("🎯 Mission completion check:", {
            missionId: mission.id,
            missionNumber,
            alreadyCompleted,
            isFirstCompletion: !alreadyCompleted,
          });
          setIsFirstCompletion(!alreadyCompleted);
          setIsFirstCompletionForCard(!alreadyCompleted);
        } catch (error) {
          console.error("🎯 Error checking mission completion:", error);
          setIsFirstCompletion(true);
          setIsFirstCompletionForCard(true);
        }
      }
    };

    checkMissionCompletion();
  }, [userData?._id, mission.id]);

  // Listen for goToNextStep event
  useEffect(() => {
    const handleGoToNextStep = () => {
      setCurrentStep((s: number) => s + 1);
    };

    const handleTriggerCodeUpload = () => {
      console.log("🚀 handleTriggerCodeUpload called");
      console.log("onUploadCode exists:", !!onUploadCode);
      console.log("generatedCode length:", generatedCode?.length);
      console.log("generatedCode content:", generatedCode);
      if (onUploadCode && generatedCode) {
        console.log("Calling onUploadCode with generated code");
        // Store the code before calling onUploadCode to ensure it's preserved
        const codeToUpload = generatedCode;
        onUploadCode(codeToUpload);
        console.log(
          "onUploadCode called, generatedCode should still be:",
          codeToUpload
        );
      } else {
        console.log("Cannot upload: onUploadCode or generatedCode missing");
      }
    };

    const handleGenerateCode = () => {
      console.log("📡 handleGenerateCode event received in BlocklySplitLayout");
      // Dispatch event to BlocklyComponent to generate code
      window.dispatchEvent(new CustomEvent("generateCodeFromWorkspace"));
      console.log("Generate code event dispatched to BlocklyComponent");
    };

    const handleClearWorkspace = () => {
      // Clear the generated code
      setGeneratedCode("");
      // Dispatch an event to clear the Blockly workspace
      window.dispatchEvent(new CustomEvent("clearBlocklyWorkspace"));
    };

    window.addEventListener("goToNextStep", handleGoToNextStep);
    window.addEventListener("triggerCodeUpload", handleTriggerCodeUpload);
    window.addEventListener("generateCode", handleGenerateCode);
    window.addEventListener("clearBlocklyWorkspace", handleClearWorkspace);
    return () => {
      window.removeEventListener("goToNextStep", handleGoToNextStep);
      window.removeEventListener("triggerCodeUpload", handleTriggerCodeUpload);
      window.removeEventListener("generateCode", handleGenerateCode);
      window.removeEventListener("clearBlocklyWorkspace", handleClearWorkspace);
    };
  }, [onUploadCode, generatedCode]);

  // Read battery level from hardware pin 34 when connected
  useEffect(() => {
    if (isConnected && connectionStatus === "connected") {
      console.log("🔋 [Battery] Setting up battery monitoring on pin 34");

      // Listen for analog sensor data from pin 34
      const handleBatteryData = (e: Event) => {
        const customEvent = e as CustomEvent<{
          sensor: string;
          value: number;
          pin?: number;
        }>;
        const detail = customEvent?.detail || {};

        // Check if this is analog data from pin 34 (battery pin)
        if (detail.sensor === "analog" && detail.pin === 34) {
          // Simple linear conversion: 0-4095 → 0-100%
          const analogValue = detail.value;
          const batteryPercentage = Math.round((analogValue / 4095) * 100);

          // Add to array of last 20 values
          batteryValuesRef.current.push(batteryPercentage);

          // Keep only last 20 values
          if (batteryValuesRef.current.length > 20) {
            batteryValuesRef.current.shift(); // Remove oldest value
          }

          // Calculate average of last 20 values
          const sum = batteryValuesRef.current.reduce(
            (acc, val) => acc + val,
            0
          );
          const average = Math.round(sum / batteryValuesRef.current.length);

          console.log(
            `🔋 [Battery] Pin 34: ${analogValue}, Current: ${batteryPercentage}%, Average (${batteryValuesRef.current.length} values): ${average}%`
          );
          setBatteryLevel(average);
        }
      };

      window.addEventListener("sensorData", handleBatteryData as EventListener);
      return () => {
        console.log("🔋 [Battery] Removing battery monitoring");
        window.removeEventListener(
          "sensorData",
          handleBatteryData as EventListener
        );
      };
    } else {
      // Set to 0% when disconnected and clear history
      console.log("🔋 [Battery] Disconnected - setting to 0%");
      setBatteryLevel(0);
      batteryValuesRef.current = []; // Clear battery history
    }
  }, [isConnected, connectionStatus]);

  // Store the user's preferred width
  const [userPanelWidth, setUserPanelWidth] = useState(380); // Initial size for better readability
  const SIDEBAR_EXPANDED = 260;
  const SIDEBAR_COLLAPSED = 80;

  // Define min and max width constraints
  const MIN_PANEL_WIDTH = 240; // Minimum width for usability
  const MAX_PANEL_WIDTH = 500; // Maximum width to maintain good layout balance

  // Apply width constraints
  const leftPanelWidth = Math.max(
    MIN_PANEL_WIDTH,
    Math.min(MAX_PANEL_WIDTH, userPanelWidth)
  );
  const [isResizing, setIsResizing] = useState(false);
  // const router = useRouter();
  // const { userData, updateUserData, setUserData } = useUser();

  // Resizer functionality
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing) return;
    const sidebarWidth = sidebarCollapsed
      ? SIDEBAR_COLLAPSED
      : SIDEBAR_EXPANDED;
    const newUserWidth = e.clientX - sidebarWidth - 20; // Account for sidebar and margins

    // Apply min/max constraints
    if (newUserWidth >= MIN_PANEL_WIDTH && newUserWidth <= MAX_PANEL_WIDTH) {
      setUserPanelWidth(newUserWidth);
    }
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  useEffect(() => {
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);

      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [handleMouseMove, isResizing]);

  const handleStart = () => {
    setShowCountdown(true);
    onStateChange?.({ showIntro: false, showCountdown: true });
  };
  const handleCountdownGo = () => {
    setShowCountdown(false);
    setShowIntro(false);
    // Set mission start time when countdown finishes
    const startTime = new Date();
    setMissionStartTime(startTime);
    console.log("🎯 BlocklySplitLayout: Mission start time set:", startTime);
    onStateChange?.({ showIntro: false, showCountdown: false }); // Notify parent to show header
  };

  // Helper to know if we're on the elevation step
  const isElevationStep = currentStep === mission.steps.length - 1;
  const isStep3 = currentStep === 2;

  // Helper function to get random correct answer image
  const getRandomCorrectImage = () => {
    const correctImages = [
      "/happy-robot-correct-1.png",
      "/happy-robot-correct-2.png",
      "/happy-robot-correct-3.png",
    ];
    return correctImages[Math.floor(Math.random() * correctImages.length)];
  };

  // Helper function to get random wrong answer image
  const getRandomWrongImage = () => {
    const wrongImages = [
      "/sad-robot-wrong-answer-1.png",
      "/sad-robot-wrong-answer-2.png",
    ];
    return wrongImages[Math.floor(Math.random() * wrongImages.length)];
  };

  // Next handler
  const handleNext = () => {
    console.log("🎯 handleNext called:", {
      missionId: mission.id,
      currentStep,
      totalSteps: mission.steps.length,
      isElevationStep,
      stepData: mission.steps[currentStep],
      hasMCQ: !!mission.steps[currentStep]?.mcq,
    });

    // For Mission 2+, show MCQ question after each step (including final step)
    if (mission.id >= 2) {
      console.log("🎯 Mission 2+ detected, checking for MCQ data");
      const stepData = mission.steps[currentStep];
      console.log("🎯 Step data:", {
        stepIndex: currentStep,
        stepTitle: stepData?.title,
        hasMCQ: !!stepData?.mcq,
        mcqData: stepData?.mcq,
      });

      if (stepData?.mcq) {
        // Check if this MCQ has already been answered correctly
        if (answeredMCQs.has(currentStep)) {
          console.log(
            "🎯 MCQ already answered correctly, skipping to next step"
          );
          // Skip MCQ and go to next step
          if (currentStep === mission.steps.length - 1) {
            console.log("🎯 Final step already answered, showing congrats");
            // Stop the mission timer
            if (
              typeof window !== "undefined" &&
              (window as any).missionTimerControls
            ) {
              (window as any).missionTimerControls.pause();
            }
            setShowCongrats(true);
            return;
          } else {
            // Not final step - advance to next step
            setCurrentStep((s: number) => s + 1);
            return;
          }
        } else {
          console.log("🎯 MCQ data found, showing MCQ");
          setShowMCQ(true);
          return;
        }
      } else {
        console.log("🎯 No MCQ data found for this step, showing fallback");
        // For final step without MCQ, show congrats directly
        if (currentStep === mission.steps.length - 1) {
          console.log("🎯 Final step without MCQ, showing congrats");
          // Stop the mission timer
          if (
            typeof window !== "undefined" &&
            (window as any).missionTimerControls
          ) {
            (window as any).missionTimerControls.pause();
          }
          setShowCongrats(true);
          return;
        }
        // For other steps without MCQ, advance to next step
        console.log("🎯 Step without MCQ, advancing to next step");
        setCurrentStep((s: number) => s + 1);
        return;
      }
    }

    // For older missions, keep the original StepQuestion logic
    if (isStep3) {
      console.log("🎯 Showing StepQuestion for step 3");
      setShowStepQuestion(true);
      return;
    }
    if (isElevationStep) {
      console.log("🎯 On elevation step, not advancing");
      return;
    }
    console.log("🎯 Advancing to next step");
    setCurrentStep((s: number) => s + 1);
  };

  // Previous handler
  const handlePrevious = () => {
    if (isElevationStep) {
      setCurrentStep(mission.steps.length - 2); // Go to second-to-last step
      return;
    }
    if (currentStep > 0) setCurrentStep((s: number) => s - 1);
  };

  const handleBack = () => {
    setShowCongrats(false);
    // Navigate to missions main page
    window.location.href = "/missions";
  };

  // Overlay handlers
  const handleStepQuestionYes = () => {
    setShowStepQuestion(false);
    setShowNice(true);
  };
  const handleStepQuestionNo = () => {
    setShowStepQuestion(false);
    setShowDontWorry(true);
  };

  // MCQ handlers
  const handleMCQAnswer = (selectedAnswer: number) => {
    setShowMCQ(false);
    const currentStepData = mission.steps[currentStep];
    const isCorrect = selectedAnswer === currentStepData.mcq.correctAnswer;

    console.log("🎯 MCQ Answer:", {
      selectedAnswer,
      correctAnswer: currentStepData.mcq.correctAnswer,
      isCorrect,
      feedback: currentStepData.mcq.feedback,
    });

    if (isCorrect) {
      // Add this step to answered MCQs
      setAnsweredMCQs((prev) => new Set([...prev, currentStep]));
      setShowNice(true); // This will show StepSuccessCard
    } else {
      setShowDontWorry(true); // This will show StepRetryCard
    }

    // Notify parent
    onMCQAnswer?.(selectedAnswer);
  };

  const handleNiceContinue = () => {
    setShowNice(false);
    // For Mission 2+, check if this is the final step
    if (mission.id >= 2) {
      if (currentStep === mission.steps.length - 1) {
        // Final step - show congrats
        console.log("🎯 Final step completed, showing congrats");
        // Stop the mission timer
        if (
          typeof window !== "undefined" &&
          (window as any).missionTimerControls
        ) {
          (window as any).missionTimerControls.pause();
        }
        setShowCongrats(true);
      } else {
        // Not final step - advance to next step
        setCurrentStep((s: number) => s + 1);
      }
    } else {
      // For older missions, go to last step
      setCurrentStep(mission.steps.length - 1);
    }
  };
  const handleDontWorryContinue = () => {
    setShowDontWorry(false);
    // For Mission 2+, go back to MCQ. For older missions, go to last step
    if (mission.id >= 2) {
      setShowMCQ(true); // Go back to MCQ for retry
    } else {
      setCurrentStep(mission.steps.length - 1);
    }
  };
  const handleTryAgain = () => {
    setCurrentStep(0);
    setAnsweredMCQs(new Set()); // Clear answered MCQs
    MissionStatePersistence.clearMissionState();
  };

  // Bluetooth connection handler
  const connectBluetooth = useCallback(async () => {
    try {
      setConnectionStatus("connecting");
      if (!bluetoothDeviceRef.current) {
        const navBle = (
          navigator as unknown as {
            bluetooth: {
              requestDevice: (options: {
                filters?: Array<{
                  name?: string;
                  namePrefix?: string;
                  services?: string[];
                }>;
                acceptAllDevices?: boolean;
                optionalServices: string[];
              }) => Promise<BluetoothDevice>;
            };
          }
        ).bluetooth;

        console.log(
          "🔍 [Bluetooth] Scanning for Neo devices..."
        );

        // Filter by name prefix "Neo" - all our devices have Neo- prefix
        // This shows only devices starting with "Neo" and filters out other Bluetooth devices
        // Devices are automatically sorted by signal strength
        bluetoothDeviceRef.current = await navBle.requestDevice({
          filters: [
            { namePrefix: "Neo" }, // Show only devices starting with "Neo"
          ],
          optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"], // Nordic UART Service
        });
        
        console.log(`✅ Selected device: "${bluetoothDeviceRef.current.name || 'Unnamed Device'}"`);
        console.log(`   Device ID: ${bluetoothDeviceRef.current.id}`);

        bluetoothDeviceRef.current.addEventListener(
          "gattserverdisconnected",
          async () => {
            setIsConnected(false);
            setConnectionStatus("disconnected");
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

        // TX characteristic (for writing to device)
        const writeCharacteristic = await service.getCharacteristic(
          "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
        );

        // RX characteristic (for receiving from device)
        const readCharacteristic = (await service.getCharacteristic(
          "6e400003-b5a3-f393-e0a9-e50e24dcca9e"
        )) as unknown as NotifiableCharacteristic;

        // Set up notification handler for serial output
        const handleNotification = (event: Event) => {
          try {
            const value = (event.target as unknown as NotifiableCharacteristic)?.value;
            if (value) {
              const decoder = new TextDecoder();
              const text = decoder.decode(value);
              console.log('[BLE Serial]', text);
              
              // Split by newlines and dispatch each line
              const lines = text.split('\n');
              for (const line of lines) {
                if (line.trim()) {
                  // Dispatch event for SerialConsole to pick up
                  window.dispatchEvent(new CustomEvent('serialOutput', {
                    detail: { line: line.trim() }
                  }));

                  // Check for sensor data
                  try {
                    const json = JSON.parse(line);
                    if (json.type === 'sensors' && json.analog) {
                      // Dispatch sensor data for each analog pin
                      for (const [pin, value] of Object.entries(json.analog)) {
                        window.dispatchEvent(new CustomEvent('sensorData', {
                          detail: { sensor: 'analog', pin: parseInt(pin), value }
                        }));
                      }
                    }
                  } catch (e) {
                    // Not JSON, just regular output
                  }
                }
              }
            }
          } catch (error) {
            console.error('[BLE] Notification error:', error);
          }
        };

        readCharacteristic.addEventListener('characteristicvaluechanged', handleNotification);
        await readCharacteristic.startNotifications();
        console.log('✅ [BLE] Notifications enabled for serial output');

        writeCharacteristicRef.current = writeCharacteristic;
        readCharacteristicRef.current = readCharacteristic;
        setConnectionStatus("connected");
        setIsConnected(true);
        setTryingToConnect(false);
      }
    } catch (error) {
      console.error("Connection failed:", error);

      if (
        error instanceof Error &&
        (error.name === "NotFoundError" || error.name === "NotAllowedError")
      ) {
        setConnectionStatus("disconnected");
        setIsConnected(false);
        setTryingToConnect(false);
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

  // Connection toggle handler
  const onConnectToggle = async (connected: boolean) => {
    if (connected) {
      setShowConnectionTypePopup(true);
    } else {
      setConnectionStatus("disconnecting");

      if (bluetoothDeviceRef.current?.gatt?.connected) {
        bluetoothDeviceRef.current.gatt.disconnect();
      }
      bluetoothDeviceRef.current = null;
      writeCharacteristicRef.current = null;

      if (portRef.current) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const port = portRef.current as any;
          if (port && (port.readable || port.writable)) {
            await port.close();
          }
        } catch (error) {
          console.error("Error closing port:", error);
        }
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

  // Connection type selection handler
  const handleConnectionTypeSelection = (type: "bluetooth" | "usb") => {
    setShowConnectionTypePopup(false);
    if (type === "bluetooth") {
      onConnectionTypeChange("bluetooth");
      setShowBluetoothSetupPopup(true);
    } else {
      onConnectionTypeChange("serial");
      setShowUSBPortSelectionPopup(true);
    }
  };

  // Bluetooth setup handlers
  const handleScanForDevices = async () => {
    setShowBluetoothSetupPopup(false);
    setTryingToConnect(true);
  };

  const handleDebugSteps = () => {
    setShowBluetoothSetupPopup(false);
    setShowDebugStepsPopup(true);
  };

  const handleFirmwareInstallClick = () => {
    setShowDebugStepsPopup(false);
    setShowFirmwareInstallPopup(true);
  };

  const handleFirmwareInstalled = () => {
    setFirmwareInstalled(true);
    setShowFirmwareInstallPopup(false);
    setShowConnectionTypePopup(true);
  };

  // USB connection handler
  const handleShowRealPortList = async () => {
    setShowUSBPortSelectionPopup(false);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const navSerial = (navigator as any).serial;
      if (!navSerial) {
        throw new Error("Web Serial API not supported in this browser");
      }

      const port = await navSerial.requestPort();
      await port.open({ baudRate: 115200 });

      portRef.current = port;

      setIsConnected(true);
      setConnectionStatus("connected");
      setSelectedUsbPort(port.getInfo().usbProductName || "USB Serial Port");

      const needs = await checkIfMicroPythonNeeded(port, undefined);
      if (needs) setShowFirmwareModal(true);
    } catch (err) {
      console.error("Serial port selection failed:", err);

      if (
        err instanceof Error &&
        (err.name === "NotFoundError" || err.name === "NotAllowedError")
      ) {
        setIsConnected(false);
        setConnectionStatus("disconnected");
      } else {
        setIsConnected(false);
        setConnectionStatus("disconnected");
        alert(
          "Failed to connect to USB port. Please check your device and try again."
        );
      }
    }
  };

  const handleUSBDebugSteps = () => {
    setShowUSBPortSelectionPopup(false);
    setShowUSBDebugStepsPopup(true);
  };

  // Upload code handler
  const uploadCode = async () => {
    if (!generatedCode) {
      console.log("No code to upload");
      return;
    }

    setIsUploading(true);
    setUploadToastMessage("Uploading code to device...");
    setUploadToastType("uploading");
    setShowUploadToast(true);

    try {
      if (connectionType === "bluetooth") {
        if (!isConnected) await connectBluetooth();
        await bluetoothUpload(generatedCode, writeCharacteristicRef.current);
        setUploadToastMessage("Code uploaded successfully via Bluetooth!");
        setUploadToastType("success");
        setShowUploadToast(true);
      } else {
        await usbUpload(generatedCode, portRef);
        setIsConnected(true);
        setUploadToastMessage("Code uploaded successfully via USB!");
        setUploadToastType("success");
        setShowUploadToast(true);
      }
    } catch (error) {
      console.error("Upload failed:", error);
      setUploadToastMessage(
        `Upload failed: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      setUploadToastType("error");
      setShowUploadToast(true);
    } finally {
      setIsUploading(false);
    }
  };

  // Connection type popup handler
  const handleConnectionTypeChangeWithPopup = (
    type: "bluetooth" | "serial" | "none"
  ) => {
    if (type === "none") {
      onConnectionTypeChange(type);
    } else {
      setShowConnectionTypePopup(true);
    }
  };

  // Clear workspace function
  const clearWorkspace = () => {
    const workspace = Blockly.getMainWorkspace();
    if (workspace) {
      workspace.clear();
      setGeneratedCode(""); // Clear the generated code state too
    }
  };

  // Clear device function
  const clearDevice = async () => {
    try {
      const clearCode = `
from machine import Pin
for i in [21,22,26,27,4,2,12,13,14,15,5,32,33,16,17,18]:
    Pin(i, Pin.OUT).value(0)
`;

      if (connectionType === "bluetooth" && isConnected) {
        await bluetoothUpload(clearCode, writeCharacteristicRef.current);
      } else if (connectionType === "serial" && isConnected) {
        await usbUpload(clearCode, portRef);
      }
    } catch (error) {
      console.error("Failed to clear device:", error);
    }
  };

  // Clear both workspace and device
  const clearBoth = async () => {
    clearWorkspace();
    await clearDevice();
  };

  // Clear blocks handler (for erase button)
  const clearBlocks = () => {
    clearWorkspace();
  };

  // Bluetooth connection effect
  useEffect(() => {
    async function connect() {
      if (tryingToConnect) {
        await connectBluetooth();
      }
    }
    connect();
  }, [connectBluetooth, tryingToConnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (bluetoothDeviceRef.current?.gatt?.connected) {
        bluetoothDeviceRef.current.gatt.disconnect();
      }

      if (portRef.current) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const port = portRef.current as any;
          if (port && (port.readable || port.writable)) {
            port.close().catch(console.error);
          }
        } catch (error) {
          console.error("Error cleaning up port:", error);
        }
      }
    };
  }, []);

  // Calculate time spent on mission
  const calculateTimeSpent = (): string => {
    if (!missionStartTime) {
      console.log(
        "🎯 calculateTimeSpent: No mission start time, returning 0:00"
      );
      return "0:00";
    }

    const now = new Date();
    const diffMs = now.getTime() - missionStartTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);
    const timeSpent = `${diffMins}:${diffSecs.toString().padStart(2, "0")}`;

    console.log("🎯 calculateTimeSpent:", {
      missionStartTime,
      now,
      diffMs,
      diffMins,
      diffSecs,
      timeSpent,
    });

    return timeSpent;
  };

  // Mission completion handler
  const handleMissionComplete = async () => {
    console.log("🎯 handleMissionComplete called");
    console.log("🎯 User data:", {
      userId: userData?._id,
      hasUserData: !!userData,
    });
    console.log("🎯 Is first completion:", isFirstCompletion);

    if (!userData?._id) {
      console.log("❌ No user data available for mission completion");
      return;
    }

    // Only update XP and mission progress for first completions, not practice
    if (isFirstCompletion) {
      try {
        const missionNumber = parseInt(mission.id.replace(/\D/g, "")) || 0;
        const totalPoints = mission.steps.reduce(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (sum: number, step: any) => sum + (step.points || 0),
          0
        );

        console.log(
          `🎯 First completion - updating XP and mission progress for mission ${missionNumber} with ${totalPoints} points`
        );
        console.log("🎯 Mission details:", {
          missionId: mission.id,
          missionNumber,
          totalPoints,
          userId: userData._id,
        });

        const result = await updateUserXP(
          userData._id,
          mission.id,
          totalPoints
        );

        if (result.success) {
          console.log("✅ Mission completed successfully:", result);
          // Update local user data
          updateUserData({
            xp: (userData.xp || 0) + result.xpAdded,
            missionProgress: result.missionProgress,
            hasCompletedMission2: (result.missionProgress || 0) >= 2,
          });

          // Update isFirstCompletion to false for future attempts
          setIsFirstCompletion(false);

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
          console.log("⚠️ Mission completion result:", result);
        }
      } catch (error) {
        console.error("❌ Error completing mission:", error);
      }
    } else {
      console.log("🎯 Practice completion - no XP or mission progress update");
    }
  };

  const handleFinish = async () => {
    onFinish?.(); // Notify parent that finish was clicked
    // Trigger the final MCQ for the last step
    onMCQChange?.(true, mission.steps.length - 1);
  };

  // Mission header button handlers are now handled at page level

  // Show intro when showIntro is true and not forceHideIntro, or when countdown is active
  if ((showIntro && !forceHideIntro) || showCountdown) {
    return (
      <>
        <MissionIntro
          missionNumber={mission.id}
          title={mission.title}
          timeAllocated={mission.intro.timeAllocated}
          image={mission.intro.image}
          instructions={mission.missionDescription}
          description={mission.intro.description}
          learn_before_you_code={mission.intro.learn_before_you_code}
          requirements={mission.intro.requirements}
          onStart={handleStart}
          onMissionStart={handleCountdownGo}
        />
        {/* Countdown Overlay on MissionIntro */}
        {showCountdown && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            <div className="absolute inset-0 bg-black opacity-85" />
            <CountdownTimer onGo={handleCountdownGo} />
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {/* Custom CSS for bulb animation */}
      <style>{bulbAnimationStyle}</style>

      {/* Mission Header - Fixed at top */}
      {!showIntro && !showCountdown && (
        <StatusHeaderBar
          missionNumber={Number(mission.id)}
          title={mission.title}
          timeAllocated={mission.intro.timeAllocated}
          liveUsers={0}
          isConnected={isConnected}
          setIsConnected={setIsConnected}
          onConnectToggle={onConnectToggle}
          onConnectionTypeChange={handleConnectionTypeChangeWithPopup}
          setConnectionStatus={setConnectionStatus}
          connectionStatus={connectionStatus}
          connectionType={connectionType}
          isUploading={isUploading}
          isRunning={false}
          onRun={uploadCode}
          onPause={() => {}}
          onErase={clearWorkspace}
          onEraseClick={() => setShowClearOptionsPopup(true)}
          onUndo={undoFunction || undefined}
          canUndo={canUndo}
          sidebarCollapsed={sidebarCollapsed}
          leftOffsetPx={25}
          batteryLevel={batteryLevel}
        />
      )}

      <div
        className="flex min-h-screen bg-white relative"
        style={{
          marginLeft: "0px",
          marginRight: "0px",
          paddingLeft: "0px",
          paddingRight: "0px",
          marginTop: "0px",
          marginBottom: "0px",
        }}
      >
        {/* Main Content Area */}
        <div className="flex-1 flex flex-row h-screen relative">
          {/* Split Content Area - Below the header */}
          <div className="relative h-screen flex w-full mt-[65px]">
            {/* Left Side - Instructions and Images */}
            <div
              className="flex flex-col bg-[#F8F9FC]"
              style={{
                width: `${leftPanelWidth}px`,
                height: "calc(100vh - 80px)",
                maxHeight: "calc(100vh - 80px)",
              }}
            >
              <div className="h-full p-4 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 pt-10 pb-8">
                {mission.steps[currentStep] ? (
                  <>
                    <div className="flex items-start mb-3 gap-3">
                      <span
                        className="text-white text-xs font-bold px-5 py-1 flex-shrink-0"
                        style={{
                          background: "#222E3A",
                          clipPath:
                            "polygon(0 0, 85% 0, 100% 50%, 85% 100%, 0 100%, 0 0)",
                          display: "inline-block",
                          minWidth: "90px",
                          textAlign: "center",
                        }}
                      >
                        STEP {String(currentStep + 1).padStart(2, "0")}
                      </span>
                      <span className="text-xl font-medium text-[#222E3A] break-words">
                        {mission.steps[currentStep].title}
                      </span>
                      {/* Learning Materials Bulb Icon - Only for Mission 2+ */}
                      {parseInt(mission.id) >= 2 &&
                        ((mission.intro?.learn_before_you_code &&
                          mission.intro.learn_before_you_code.length > 0) ||
                          (mission.intro?.requirements &&
                            mission.intro.requirements.length > 0)) && (
                          <button
                            onClick={() => setShowLearningPopup(true)}
                            className={`ml-auto flex-shrink-0 p-2 rounded-full transition-all duration-200 hover:bg-gray-100 ${""}`}
                            title="Learning Materials"
                          >
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                              className={`transition-all duration-300 ${
                                learningPopupDismissed
                                  ? "text-[#00AEEF]" // Blue when dismissed
                                  : "text-gray-400" // Grey when not dismissed
                              } ${
                                showBulbAnimation ? "bulb-shine-animation" : ""
                              }`}
                            >
                              <path
                                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </button>
                        )}
                    </div>

                    {mission.steps[currentStep].text && (
                      <div className="mb-3 ml-2">
                        <p className="text-[#555] text-sm leading-relaxed">
                          {mission.steps[currentStep].text}
                        </p>
                      </div>
                    )}

                    {mission.steps[currentStep].note &&
                      mission.steps[currentStep].note.trim().length > 0 && (
                        <div className="mb-3 ml-2 bg-green-50 border border-green-200 rounded-md p-3">
                          <p className="text-sm text-green-700">
                            <span className="font-semibold">Note:</span>{" "}
                            {mission.steps[currentStep].note}
                          </p>
                        </div>
                      )}

                    {mission.steps[currentStep].blocks && (
                      <div className="mb-3 ml-2 pt-2">
                        <h3 className="text-sm font-bold text-[#222E3A] mb-2">
                          Blocks:
                        </h3>
                        <ul className="space-y-2">
                          {mission.steps[currentStep].blocks.map(
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            (block: any, index: number) => (
                              <li key={index} className="flex items-center">
                                <span className="w-2 h-2 bg-[#F28B20] rounded-full mr-2"></span>
                                <span className="text-[#555] text-sm">
                                  {block.name}
                                </span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    {mission.steps[currentStep].tryThis && (
                      <div className="mb-3 ml-2">
                        <h3 className="text-sm font-bold text-[#222E3A] mb-2">
                          Try This:
                        </h3>
                        <p className="text-[#555] text-sm">
                          {mission.steps[currentStep].tryThis}
                        </p>
                      </div>
                    )}

                    {mission.steps[currentStep].whyItWorks && (
                      <div className="mb-4 ml-2">
                        <h3 className="text-sm font-bold text-[#222E3A] mb-2">
                          Why It Works:
                        </h3>
                        <p className="text-[#555] text-sm">
                          {mission.steps[currentStep].whyItWorks}
                        </p>
                      </div>
                    )}

                    {/* Navigation buttons after instructions */}
                    <div className="flex justify-between items-center px-2 mb-6 mt-4">
                      {currentStep > 0 && (
                        <button
                          onClick={handlePrevious}
                          className="w-24 px-4 py-2 rounded-full font-medium bg-[#E0E6ED] text-[#222E3A] hover:bg-[#D0D6DD] transition-colors"
                        >
                          Previous
                        </button>
                      )}
                      {currentStep === 0 && <div></div>}
                      <button
                        onClick={handleNext}
                        className="w-24 px-4 py-2 rounded-full font-medium bg-black text-white hover:bg-[#222E3A] transition-colors ml-auto"
                      >
                        Next
                      </button>
                    </div>

                    <div className="flex items-center justify-center mb-8">
                      {/* Helper function to check if URL is a YouTube video */}
                      {(() => {
                        const isYouTubeUrl = (url: string) => {
                          return (
                            url &&
                            (url.includes("youtube.com") ||
                              url.includes("youtu.be") ||
                              url.includes("youtube.com/embed"))
                          );
                        };

                        const currentStepData = mission.steps[currentStep];

                        // Check if this is Mission 1 and one of the first 3 steps with a video
                        const isMission1VideoStep =
                          mission.id === "01" && currentStep < 3;
                        const hasVideoField = currentStepData.video;
                        const hasYouTubeInImage =
                          currentStepData.image &&
                          isYouTubeUrl(currentStepData.image);

                        // Priority: explicit video field > YouTube URL in image field (for Mission 1 steps 1-3) > regular image
                        if (
                          isMission1VideoStep &&
                          (hasVideoField || hasYouTubeInImage)
                        ) {
                          const videoUrl = hasVideoField
                            ? currentStepData.video
                            : currentStepData.image;
                          return (
                            <YouTubeVideo
                              videoUrl={videoUrl!}
                              title={`Step ${currentStep + 1} - ${
                                currentStepData.title
                              }`}
                              className="w-full"
                            />
                          );
                        } else if (
                          currentStepData.image &&
                          !isYouTubeUrl(currentStepData.image)
                        ) {
                          return (
                            <div className="relative w-full bg-gray-100 rounded-xl overflow-hidden">
                              <img
                                src={currentStepData.image}
                                alt={currentStepData.title}
                                className="w-full h-auto object-contain"
                              />
                            </div>
                          );
                        } else {
                          return null;
                        }
                      })()}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-500">Step not found</p>
                  </div>
                )}
              </div>
            </div>

            {/* Resizer - Draggable divider */}
            <div
              className="w-1 bg-[#F8F9FC]-300 hover:bg-gray-400 cursor-ew-resize transition-colors"
              onMouseDown={handleMouseDown}
              style={{ cursor: isResizing ? "ew-resize" : "ew-resize" }}
            />
            <div
              className="w-full mb-16"
              style={{ maxWidth: "100%", overflow: "hidden" }}
            >
              {/* Right Side - Coding Workspace - Flex grow to fill remaining space */}
              <BlocklyComponent
                generatedCode={generatedCode}
                setGeneratedCode={setGeneratedCode}
                onWorkspaceChange={onWorkspaceChange}
                onUndoStateChange={handleUndoStateChange}
              />
            </div>
            {/* <div className="flex-grow bg-white border-2 rounded-lg shadow-md mt-4  mr-4 mb-4">
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-[#E0E6ED]">
                <div className="flex space-x-2">
                  <button className="px-4 py-2 bg-[#F28B20] text-white rounded-lg font-medium flex items-center gap-2">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z" />
                    </svg>
                    Blocks
                  </button>
                  <button className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg font-medium flex items-center gap-2">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M9 4v3h5v12l3-3-3-3V7h5V4H9z" />
                    </svg>
                    Code
                  </button>
                  <button className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg font-medium flex items-center gap-2">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
                    </svg>
                    Dashboard
                  </button>
                </div>
              </div>

              <div className="flex-1 p-8 ">
                <div className="h-full bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-gray-500 text-lg font-medium mb-2">
                      Coding Workspace
                    </div>
                    <div className="text-gray-400 text-sm">
                      Blockly component will be integrated here
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div> */}
          </div>
        </div>

        {/* Step Info Bar (Bottom) */}
        {/* <div className="w-full bg-white border-t border-[#E0E6ED] px-8 py-4 flex items-center justify-between max-w-7xl mx-auto mt-6 rounded-b-2xl">
        <div>
          <div className="text-lg font-bold text-[#222E3A]">
            Step {currentStep + 1}
          </div>
          <div className="text-base text-[#555] max-w-2xl">
            {mission.steps[currentStep].description}
          </div>
        </div>
        <div className="flex items-center gap-4">
          {currentStep > 0 && (
            <button
              onClick={handlePrevious}
              className="px-6 py-3 rounded-full font-medium bg-[#F0F4F8] text-[#222E3A] hover:bg-[#E0E6ED] transition-colors"
            >
              Prev.
            </button>
          )}
          {!isElevationStep && currentStep < mission.steps.length - 1 && (
            <button
              onClick={handleNext}
              className="px-6 py-3 rounded-full font-medium bg-black text-white hover:bg-[#222E3A] transition-colors"
            >
              Next
            </button>
          )}
          {isElevationStep && !fromNo && (
            <button
              onClick={handleFinish}
              className="px-6 py-3 rounded-full font-medium bg-[#00AEEF] text-white hover:bg-[#0098D4] transition-colors"
            >
              Finish
            </button>
          )}
          {isElevationStep && fromNo && (
            <button
              onClick={handleTryAgain}
              className="px-6 py-3 rounded-full font-medium bg-[#D9F2FF] text-[#222E3A] hover:bg-[#B3E6FF] transition-colors"
            >
              Try Again
            </button>
          )}
        </div>
      </div> */}

        {/* MCQ Modal */}
        {showMCQ && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            {/* Backdrop - click to dismiss */}
            <div
              className="absolute inset-0 bg-black opacity-50 cursor-pointer"
              onClick={() => setShowMCQ(false)}
            />
            <div
              className="relative z-10"
              onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on the card
            >
              {(() => {
                const stepData = mission.steps[currentStep];
                console.log("🎯 Rendering MCQ:", {
                  currentStep,
                  stepData,
                  mcq: stepData?.mcq,
                  hasQuestion: !!stepData?.mcq?.question,
                  hasOptions: !!stepData?.mcq?.options,
                  optionsLength: stepData?.mcq?.options?.length || 0,
                });

                if (!stepData?.mcq?.question) {
                  return (
                    <div className="bg-white p-8 rounded-lg">
                      <p>No MCQ data available for this step.</p>
                      <button
                        onClick={() => setShowMCQ(false)}
                        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded"
                      >
                        Close
                      </button>
                    </div>
                  );
                }

                return (
                  <MCQCard
                    question={stepData.mcq.question}
                    options={stepData.mcq.options || []}
                    correctAnswer={stepData.mcq.correctAnswer || 0}
                    onAnswer={handleMCQAnswer}
                    questionNumber={currentStep + 1}
                  />
                );
              })()}
            </div>
          </div>
        )}

        {/* Step Success Card */}
        {showNice && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            <div className="absolute inset-0 bg-black opacity-50" />
            <div className="relative z-10">
              {(() => {
                const stepData = mission.steps[currentStep];
                const successMessage =
                  stepData?.mcq?.feedback?.success || "Yay, Awesome!";
                const randomImage = getRandomCorrectImage();
                console.log("🎯 Rendering StepSuccessCard:", {
                  currentStep,
                  successMessage,
                  randomImage,
                  feedback: stepData?.mcq?.feedback,
                });

                return (
                  <StepSuccessCard
                    onNext={handleNiceContinue}
                    message={successMessage}
                    imageSrc={randomImage}
                    buttonText={
                      currentStep === mission.steps.length - 1
                        ? "Finish"
                        : "Next"
                    }
                    buttonColor={
                      currentStep === mission.steps.length - 1
                        ? "blue"
                        : "black"
                    }
                  />
                );
              })()}
            </div>
          </div>
        )}

        {/* Step Retry Card */}
        {showDontWorry && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            <div className="absolute inset-0 bg-black opacity-50" />
            <div className="relative z-10">
              {(() => {
                const stepData = mission.steps[currentStep];
                const retryMessage =
                  stepData?.mcq?.feedback?.retry ||
                  "Hmm... that doesn't look correct. Try again!";
                const randomImage = getRandomWrongImage();
                console.log("🎯 Rendering StepRetryCard:", {
                  currentStep,
                  retryMessage,
                  randomImage,
                  feedback: stepData?.mcq?.feedback,
                });

                return (
                  <StepRetryCard
                    onTryAgain={handleDontWorryContinue}
                    message={retryMessage}
                    imageSrc={randomImage}
                  />
                );
              })()}
            </div>
          </div>
        )}

        {/* Congrats Card */}
        {showCongrats && (
          <CongratsCard
            onBack={handleBack}
            onNextMission={async () => {
              setShowCongrats(false);

              console.log(
                "🎯 BlocklySplitLayout: handleNextMission called for mission:",
                mission.id
              );

              // Check if this is the last mission
              try {
                const isLast = await isLastMission(mission.id);
                console.log("🎯 BlocklySplitLayout: Is last mission:", isLast);

                if (isLast) {
                  // Last mission completed - go to progress page to celebrate
                  console.log(
                    "🎯 BlocklySplitLayout: Last mission completed - navigating to progress page"
                  );
                  window.location.href = "/progress";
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
                  const nextMissionId = await getNextMissionId(
                    currentMissionNumber
                  );

                  if (nextMissionId) {
                    console.log(
                      "🎯 BlocklySplitLayout: Next mission ID:",
                      nextMissionId
                    );
                    console.log(
                      "🎯 BlocklySplitLayout: Full URL:",
                      `/missions/${nextMissionId}`
                    );
                    window.location.href = `/missions/${nextMissionId}`;
                  } else {
                    // Fallback to progress page if no next mission found
                    console.log(
                      "🎯 BlocklySplitLayout: No next mission found - navigating to progress page"
                    );
                    window.location.href = "/progress";
                  }
                }
              } catch (error) {
                console.error(
                  "🎯 BlocklySplitLayout: Error checking if last mission:",
                  error
                );
                // Fallback to progress page on error
                window.location.href = "/progress";
              }
            }}
            headline={
              isFirstCompletionForCard ? "Congratulations!" : "Great Practice!"
            }
            subtitle={
              isFirstCompletionForCard
                ? `You completed mission ${mission.id} successfully.`
                : `You completed mission ${mission.id} again for practice.`
            }
            points={isFirstCompletionForCard ? mission.totalPoints : 0}
            timeSpent={calculateTimeSpent()}
            robotImageSrc="/confettiBot.png"
            backText="Back"
            nextMissionText={
              isFirstCompletionForCard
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
            isPracticeCompletion={!isFirstCompletionForCard}
            learningOutcomes={mission.learning_outcomes}
            onContinue={() => {
              // Transition from congrats to report card for first completions
              if (
                isFirstCompletionForCard &&
                mission.report_card &&
                mission.report_card.length > 0
              ) {
                setShowCongrats(false);
                setShowReportCard(true);
              }
            }}
          />
        )}

        {/* Report Card - Shows after congrats for first completion with report card data */}
        {showReportCard &&
          isFirstCompletionForCard &&
          mission.report_card &&
          mission.report_card.length > 0 && (
            <ReportCard
              onBack={async () => {
                console.log(
                  "🎯 BlocklySplitLayout: Back button clicked from Report Card"
                );
                window.location.href = "/missions";
              }}
              onNextMission={async () => {
                console.log(
                  "🎯 BlocklySplitLayout: handleNextMission called from Report Card for mission:",
                  mission.id
                );

                // Check if this is the last mission
                try {
                  const isLast = await isLastMission(mission.id);
                  console.log(
                    "🎯 BlocklySplitLayout: Is last mission:",
                    isLast
                  );

                  if (isLast) {
                    // Last mission completed - go to progress page to celebrate
                    console.log(
                      "🎯 BlocklySplitLayout: Last mission completed - navigating to progress page"
                    );
                    window.location.href = "/progress";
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
                    const nextMissionId = await getNextMissionId(
                      currentMissionNumber
                    );

                    if (nextMissionId) {
                      console.log(
                        "🎯 BlocklySplitLayout: Next mission ID:",
                        nextMissionId
                      );
                      console.log(
                        "🎯 BlocklySplitLayout: Full URL:",
                        `/missions/${nextMissionId}`
                      );
                      window.location.href = `/missions/${nextMissionId}`;
                    } else {
                      // Fallback to progress page if no next mission found
                      console.log(
                        "🎯 BlocklySplitLayout: No next mission found - navigating to progress page"
                      );
                      window.location.href = "/progress";
                    }
                  }
                } catch (error) {
                  console.error(
                    "🎯 BlocklySplitLayout: Error checking if last mission:",
                    error
                  );
                  // Fallback to progress page on error
                  window.location.href = "/progress";
                }
              }}
              backText="Back"
              nextMissionText={(() => {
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
              })()}
              reportCard={mission.report_card}
              learningOutcomes={mission.learning_outcomes}
            />
          )}

        {/* All overlays are now handled at the page level */}
      </div>

      {/* AI Chatbot - Only show when not in intro/countdown */}
      <AIChatbot
        workspaceRef={null}
        onClose={() => {}}
        username={userData?.name || "there"}
        visible={!showIntro && !showCountdown}
      />

      {/* Connection Popups */}
      <ConnectionTypePopup
        isOpen={showConnectionTypePopup}
        onClose={() => setShowConnectionTypePopup(false)}
        onSelectConnection={handleConnectionTypeSelection}
      />

      <BluetoothSetupPopup
        isOpen={showBluetoothSetupPopup}
        onClose={() => setShowBluetoothSetupPopup(false)}
        onScanForDevices={handleScanForDevices}
        onDebugSteps={handleDebugSteps}
      />

      <DebugStepsPopup
        isOpen={showDebugStepsPopup}
        onClose={() => setShowDebugStepsPopup(false)}
        onBack={() => {
          setShowDebugStepsPopup(false);
          setShowBluetoothSetupPopup(true);
        }}
        onFirmwareInstall={handleFirmwareInstallClick}
      />

      <FirmwareInstallPopup
        isOpen={showFirmwareInstallPopup}
        onClose={() => setShowFirmwareInstallPopup(false)}
        onBack={() => {
          setShowFirmwareInstallPopup(false);
          setShowDebugStepsPopup(true);
        }}
        onFirmwareInstalled={handleFirmwareInstalled}
      />

      <USBPortSelectionPopup
        isOpen={showUSBPortSelectionPopup}
        onClose={() => setShowUSBPortSelectionPopup(false)}
        onBack={() => {
          setShowUSBPortSelectionPopup(false);
          setShowConnectionTypePopup(true);
        }}
        onPortSelected={() => {}}
        onShowRealPortList={handleShowRealPortList}
        onDebugSteps={handleUSBDebugSteps}
      />

      <USBDebugStepsPopup
        isOpen={showUSBDebugStepsPopup}
        onClose={() => setShowUSBDebugStepsPopup(false)}
        onBack={() => {
          setShowUSBDebugStepsPopup(false);
          setShowUSBPortSelectionPopup(true);
        }}
        onFirmwareInstall={() => {
          setShowUSBDebugStepsPopup(false);
          setShowFirmwareInstallPopup(true);
        }}
      />

      <FirmwareInstallModal
        open={showFirmwareModal}
        onClose={() => setShowFirmwareModal(false)}
        portRef={portRef}
      />

      <UploadToast
        isVisible={showUploadToast}
        message={uploadToastMessage}
        type={uploadToastType}
        onClose={() => setShowUploadToast(false)}
      />

      {/* Clear Options Popup */}
      <ClearOptionsPopup
        isOpen={showClearOptionsPopup}
        onClose={() => setShowClearOptionsPopup(false)}
        onClearBlocks={clearBlocks}
        onClearDevice={clearDevice}
        onClearBoth={clearBoth}
      />

      {/* Learning Materials Popup */}
      {showLearningPopup && (
        <LearningMaterialsPopup
          learn_before_you_code={mission.intro?.learn_before_you_code}
          requirements={mission.intro?.requirements}
          onClose={() => {
            setShowLearningPopup(false);
            setLearningPopupDismissed(true);

            // Trigger bulb animation for first dismissal
            if (!learningPopupDismissed) {
              setShowBulbAnimation(true);
              // Stop animation after 6 seconds (2s * 3 cycles)
              setTimeout(() => {
                setShowBulbAnimation(false);
              }, 6000);
            }
          }}
        />
      )}

      {/* Serial Console - Only show when not in intro/countdown */}
      {!showIntro && !showCountdown && (
        <SerialConsole
          isConnected={isConnected}
          connectionType={connectionType}
          portRef={portRef}
          readCharacteristicRef={readCharacteristicRef}
          writeCharacteristicRef={writeCharacteristicRef}
          sidebarCollapsed={sidebarCollapsed}
        />
      )}
    </>
  );
}
