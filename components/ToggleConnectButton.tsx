import React, { useState, useEffect } from "react";
import Image from "next/image";
interface ToggleConnectButtonProps {
  isConnected: boolean;
  onToggle: (connected: boolean) => void;
  connectionStatus: string;
  setConnectionStatus: React.Dispatch<string>;
  onConnectionTypeChange?: (type: "bluetooth" | "serial") => void;
  connectionType: "bluetooth" | "serial";
  showPowerUp?: boolean;
  onPowerUp?: () => void;
  isPlayground?: boolean;
  onShowConnectionModal?: () => void;
}

export default function ToggleConnectButton({
  isConnected,
  onToggle,
  onConnectionTypeChange,
  connectionStatus,
  connectionType,
  showPowerUp = false,
  onPowerUp,
  isPlayground = false,
  onShowConnectionModal,
}: ToggleConnectButtonProps) {

  // Force re-render mechanism
  const [forceRender, setForceRender] = useState(0);
  
  useEffect(() => {
    console.log("🔄 ToggleConnectButton PROPS CHANGED:", {
      connectionStatus,
      isConnected,
      showPowerUp,
      isPlayground,
      timestamp: new Date().toISOString()
    });
    // Force re-render when props change
    setForceRender(prev => prev + 1);
  }, [connectionStatus, isConnected, showPowerUp, isPlayground]);

  // Debug: Log props every time component renders
  console.log("🎯 ToggleConnectButton RENDER:", {
    connectionStatus,
    isConnected,
    showPowerUp,
    isPlayground,
    forceRender,
    timestamp: new Date().toISOString()
  });

  const handleConnectionTypeClick = () => {
    if (showPowerUp || connectionStatus === "disconnected") {
      // Show power up popup when disconnected
      onPowerUp?.();
    }
  };

  const handleConnectionTypeSelect = (type: "bluetooth" | "serial") => {
    onConnectionTypeChange?.(type);
    if (isPlayground) {
      // In playground mode, also trigger the connection after selecting type
      onToggle(true);
    }
  };

  const handleConnectClick = () => {
    if (connectionStatus === "connected") {
      onToggle(false);
    } else if (connectionStatus === "disconnected") {
      if (isPlayground) {
        // In playground mode, show connection type selection popup
        onShowConnectionModal?.();
      } else {
        onToggle(true);
      }
    }
  };


  let pillColor = "";
  let iconBg = "";
  let iconSrc = "";
  let pillText = "";
  let textColor = "";

  // Simplified button state logic - prioritize connection status over showPowerUp
  if (connectionStatus === "connected") {
    // Connected state - green Connected button
    pillColor = "bg-[#00EF34] border-[#00EF34]";
    iconBg = "bg-[#00EF34] border-[#00EF34]";
    iconSrc = "/connected-icon.png";
    pillText = "Connected";
    textColor = "text-black";
  } else if (connectionStatus === "connecting") {
    // Connecting state - yellow Connecting button
    pillColor = "bg-[#FFD700] border-[#FFD700]";
    iconBg = "bg-[#FFD700] border-[#FFD700]";
    iconSrc = "/connecting.gif";
    pillText = "Connecting...";
    textColor = "text-black";
  } else if (connectionStatus === "disconnecting") {
    // Disconnecting state - orange Disconnecting button
    pillColor = "bg-[#FF9C32] border-[#FF9C32]";
    iconBg = "bg-[#FF9C32] border-[#FF9C32]";
    iconSrc = "/connecting.gif";
    pillText = "Disconnecting...";
    textColor = "text-black";
  } else if (showPowerUp) {
    // Power Up state - red Connect button
    pillColor = "bg-[#FF4D4F] border-[#FF4D4F]";
    iconBg = "bg-transparent border-[#FF4D4F]";
    pillText = "Connect";
    textColor = "text-white";
  } else {
    // Default disconnected state - red Connect button
    pillColor = "bg-[#FF4D4F] border-[#FF4D4F]";
    iconBg = "bg-transparent border-[#FF4D4F]";
    pillText = "Connect";
    textColor = "text-white";
  }

  // Debug: Log button state calculation
  console.log("🎨 BUTTON STATE CALCULATED:", {
    pillText,
    pillColor,
    textColor,
    showPowerUp,
    connectionStatus,
    timestamp: new Date().toISOString()
  });

  return (
    <div className="flex items-center gap-2 relative">
      {/* Icon circle - Hidden in playground mode */}
      {!isPlayground && (
        <div
          className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer border-2 ${iconBg}`}
          onClick={handleConnectionTypeClick}
          title={`${pillText} - Click to change connection type`}
        >
          {showPowerUp ? (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          ) : connectionStatus === "connected" ? (
               <img src={iconSrc} alt={pillText} className="w-5 h-5" />
          ) : connectionStatus === "disconnected" ? (
            connectionType === "bluetooth" ? (
              <svg
                className="w-5 h-5 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M7 12l-2-2-2 2 2 2 2-2zm10.71-4.29L12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29 4.3-4.29zM13 5.83l1.88 1.88L13 9.59V5.83zm1.88 10.46L13 18.17v-3.76l1.88 1.88z" />
              </svg>
            ) : connectionType === "serial" ? (
              <svg
                className="w-5 h-5 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M15 7v4h1v2h-3V5h2l-3-4-3 4h2v8H8v-2.07c.7-.37 1.2-1.08 1.2-1.93 0-1.21-.99-2.2-2.2-2.2S4.8 7.79 4.8 9c0 .85.5 1.56 1.2 1.93V13c0 1.11.89 2 2 2h3v3.05c-.71.37-1.2 1.1-1.2 1.95 0 1.22.99 2.2 2.2 2.2s2.2-.98 2.2-2.2c0-.85-.49-1.58-1.2-1.95V15h3c1.11 0 2-.89 2-2V9h-1V7z" />
              </svg>
            ) : (
              <svg
                className="w-5 h-5 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
            )
          ) : (
            <img src={iconSrc} alt={pillText} className="w-5 h-5" />
          )}
        </div>
      )}
      {/* Status pill */}
      <button
        onClick={handleConnectClick}
        className={`px-4 py-1 rounded-full font-medium text-base focus:outline-none transition-colors border-2 shadow-sm ${pillColor} ${textColor}`}
        style={{ minWidth: 100 }}
        disabled={
          connectionStatus === "connecting" ||
          connectionStatus === "disconnecting"
        }
      >
        {pillText}
      </button>

    </div>
  );
}