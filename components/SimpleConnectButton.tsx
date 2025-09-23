import React from "react";

interface SimpleConnectButtonProps {
  connectionStatus: string;
  isConnected: boolean;
  onToggle: (connected: boolean) => void;
  isPlayground?: boolean;
  onShowConnectionModal?: () => void;
}

export default function SimpleConnectButton({
  connectionStatus,
  isConnected,
  onToggle,
  isPlayground = false,
  onShowConnectionModal,
}: SimpleConnectButtonProps) {


  const handleClick = () => {
    if (connectionStatus === "connected") {
      onToggle(false);
    } else if (connectionStatus === "disconnected") {
      if (isPlayground) {
        onShowConnectionModal?.();
      } else {
        onToggle(true);
      }
    }
  };

  // Simple, direct button state logic
  let buttonClass = "";
  let buttonText = "";

  if (connectionStatus === "connected") {
    buttonClass = "bg-green-500 hover:bg-green-600 text-white";
    buttonText = "Connected";
  } else if (connectionStatus === "connecting") {
    buttonClass = "bg-yellow-500 hover:bg-yellow-600 text-black";
    buttonText = "Connecting...";
  } else if (connectionStatus === "disconnecting") {
    buttonClass = "bg-orange-500 hover:bg-orange-600 text-white";
    buttonText = "Disconnecting...";
  } else {
    buttonClass = "bg-red-500 hover:bg-red-600 text-white";
    buttonText = "Connect";
  }


  return (
    <button
      onClick={handleClick}
      className={`px-4 py-2 rounded-full font-medium text-base transition-colors ${buttonClass}`}
      disabled={connectionStatus === "connecting" || connectionStatus === "disconnecting"}
      style={{ minWidth: 100 }}
    >
      {buttonText}
    </button>
  );
}
