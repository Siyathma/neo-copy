"use client";
import React from "react";

interface BatteryIndicatorProps {
  batteryLevel: number;
  isConnected: boolean;
  className?: string;
}

export default function BatteryIndicator({ 
  batteryLevel, 
  isConnected, 
  className = "" 
}: BatteryIndicatorProps) {
  // Show 0% when disconnected, actual level when connected
  const displayLevel = isConnected ? Math.max(0, Math.min(100, batteryLevel)) : 0;
  
  // Determine battery color based on level
  const getBatteryColor = (level: number) => {
    if (level <= 20) return "#ef4444"; // Red for low battery
    if (level <= 50) return "#f59e0b"; // Yellow for medium battery
    return "#10b981"; // Green for good battery
  };

  const batteryColor = isConnected ? getBatteryColor(displayLevel) : "#6b7280"; // Gray when disconnected

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Battery Icon */}
      <div className="relative flex items-center">
        <div
          className="relative w-8 h-4 border-2 rounded-sm"
          style={{ 
            borderColor: batteryColor,
            backgroundColor: isConnected ? "#1f2937" : "#374151"
          }}
        >
          {/* Battery Fill */}
          <div
            className="absolute left-0 top-0 h-full rounded-sm transition-all duration-300"
            style={{
              width: `${displayLevel}%`,
              backgroundColor: batteryColor,
              opacity: isConnected ? 0.8 : 0.3
            }}
          />
          
          {/* Battery Tip */}
          <div
            className="absolute -right-1 top-1/2 w-1 h-2 -translate-y-1/2 rounded-r-sm"
            style={{ backgroundColor: batteryColor }}
          />
        </div>
      </div>
      
      {/* Battery Percentage */}
      <span 
        className="text-xs font-medium"
        style={{ color: batteryColor }}
      >
        {displayLevel}%
      </span>
      
      {/* Connection Status Indicator */}
      <div
        className="w-2 h-2 rounded-full"
        style={{
          backgroundColor: isConnected ? "#10b981" : "#ef4444",
          boxShadow: isConnected ? "0 0 4px rgba(16, 185, 129, 0.4)" : "none"
        }}
        title={isConnected ? "Device Connected" : "Device Disconnected"}
      />
    </div>
  );
}
