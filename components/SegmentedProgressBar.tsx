import React from "react";

interface SegmentedProgressBarProps {
  missionLabel: string;
  xpPoints: number;
  completedMissions: number;
  totalMissions: number;
  className?: string;
}

export default function SegmentedProgressBar({
  missionLabel,
  xpPoints,
  completedMissions,
  totalMissions,
  className = "",
}: SegmentedProgressBarProps) {
  // Calculate the progress percentage based on completed missions
  const progressPercent =
    totalMissions > 0 ? (completedMissions / totalMissions) * 100 : 0;

  // Check if all missions are completed
  const isAllMissionsComplete =
    completedMissions >= totalMissions && totalMissions > 0;

  return (
    <div className={`w-full flex flex-col items-center mb-2 ${className}`}>
      <div className="w-full flex flex-row items-center justify-between mb-2">
        <span className="text-sm sm:text-base font-bold text-[#00AEEF]">
          {isAllMissionsComplete ? "All Missions Complete!" : missionLabel}
        </span>
        <span className="text-sm sm:text-base font-bold text-[#00AEEF]">
          {xpPoints} XP
        </span>
      </div>

      {/* Continuous Progress Bar */}
      <div className="w-full h-2 sm:h-3 rounded-full bg-[#E5EAF1] flex overflow-hidden">
        <div
          className="bg-[#00AEEF] h-full transition-all duration-500 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
}
