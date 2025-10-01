import React, { useState, useRef, useEffect } from "react";

interface ToggleConnectButtonProps {
  isConnected: boolean;
  onToggle: (connected: boolean) => void;
  connectionStatus: string;
  setConnectionStatus: React.Dispatch<string>;
  onConnectionTypeChange?: (type: "bluetooth" | "serial" | "none") => void;
  connectionType: "bluetooth" | "serial" | "none";
}

export default function ToggleConnectButton({
  onToggle,
  onConnectionTypeChange,
  connectionStatus,
  connectionType,
}: ToggleConnectButtonProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    // Only add event listener when dropdown is open
    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [showDropdown]);

  const handleConnectionTypeSelect = (type: "bluetooth" | "serial" | "none") => {
    setShowDropdown(false);
    onConnectionTypeChange?.(type);
  };

  const handleConnectClick = () => {
    if (connectionStatus === "connected") {
      onToggle(false);
    } else if (connectionStatus === "disconnected") {
      onToggle(true);
    }
  };

  // Prevent event bubbling when clicking on dropdown
  const handleDropdownClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  let pillColor = "";
  let pillText = "";
  let textColor = "";

  if (connectionStatus === "connected") {
    pillColor = "bg-[#00EF34] border-[#00EF34]";
    pillText = "Connected";
    textColor = "text-black";
  } else if (connectionStatus === "disconnected") {
    pillColor = "bg-[#FF4D4F] border-[#FF4D4F]";
    pillText = "Connect";
    textColor = "text-white";
  } else {
    pillColor = "bg-[#FF9C32] border-[#FF9C32]";
    pillText =
      connectionStatus === "connecting" ? "Connecting..." : "Disconnecting...";
    textColor = "text-black";
  }

  return (
    <div className="flex items-center gap-2 relative" ref={dropdownRef}>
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

      {/* Dropdown Menu */}
      {showDropdown && connectionStatus === "disconnected" && (
        <div
          className="absolute top-full right-0 xl:left-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-[#E0E6ED] z-50 overflow-hidden opacity-92"
          onClick={handleDropdownClick}
        >
          <div className="py-1">
            {/* Connection Type Options */}
            <div className="px-3 py-2 text-xs font-medium text-[#222E3A] uppercase tracking-wide">
              Select Connection Type
            </div>
            <button
              onClick={() => handleConnectionTypeSelect("bluetooth")}
              className="w-full text-left px-3 py-2 text-sm text-[#222E3A] hover:bg-[#d5efff] transition-colors"
            >
              <div className="flex items-center gap-2">
                <img src="/bluetooth.png" alt="Bluetooth" className="w-4 h-4" />
                Bluetooth
              </div>
            </button>
            <button
              onClick={() => handleConnectionTypeSelect("serial")}
              className="w-full text-left px-3 py-2 text-sm text-[#222E3A] hover:bg-[#d5efff] transition-colors"
            >
              <div className="flex items-center gap-2">
                <img src="/usb-port.png" alt="USB" className="w-4 h-4" />
                USB
              </div>
            </button>
            <button
              onClick={() => handleConnectionTypeSelect("none")}
              className="w-full text-left px-3 py-2 text-sm text-[#222E3A] hover:bg-[#d5efff] transition-colors"
            >
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                No Device
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}