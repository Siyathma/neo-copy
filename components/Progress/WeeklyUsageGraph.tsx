"use client";
import React from "react";

interface WeeklyUsageData {
  day: string;
  minutes: number;
  missions: number;
}

interface WeeklyUsageGraphProps {
  data: WeeklyUsageData[];
}

export default function WeeklyUsageGraph({ data }: WeeklyUsageGraphProps) {
  const maxMinutes = Math.max(...data.map(d => d.minutes));
  const maxMissions = Math.max(...data.map(d => d.missions));

  // Find the highest values for highlighting
  const maxMinutesDay = data.find(d => d.minutes === maxMinutes);
  const maxMissionsDay = data.find(d => d.missions === maxMissions);

  return (
    <div className="space-y-6">
      {/* Usage Minutes Chart */}
      <div>
        <h3 className="text-sm font-semibold text-[#6B7280] mb-6">Time Spent (minutes)</h3>
        <div className="flex items-end justify-between gap-3 h-40">
          {data.map((item, index) => {
            const isHighest = item.minutes === maxMinutes;
            // Calculate height as percentage of container height (160px = h-40)
            const heightPercentage = (item.minutes / maxMinutes) * 100;
            const actualHeight = Math.max((heightPercentage / 100) * 160, 16); // 160px is h-40
            
            return (
              <div key={index} className="flex-1 flex flex-col items-center group">
                <div className="relative w-full">
                  <div
                    className={`rounded-t-lg transition-all duration-500 hover:scale-105 cursor-pointer shadow-lg ${
                      isHighest 
                        ? 'bg-gradient-to-t from-[#00AEEF] via-[#22AEEF] to-[#4AC8FF] ring-2 ring-[#00AEEF] ring-opacity-50' 
                        : 'bg-gradient-to-t from-[#00AEEF] to-[#22AEEF] hover:from-[#22AEEF] hover:to-[#4AC8FF]'
                    }`}
                    style={{
                      height: `${actualHeight}px`,
                      minHeight: '16px',
                      boxShadow: isHighest ? '0 4px 12px rgba(0, 174, 239, 0.3)' : '0 2px 8px rgba(0, 174, 239, 0.2)'
                    }}
                  />
                  <div className={`absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-bold ${
                    isHighest ? 'text-[#00AEEF]' : 'text-[#6B7280]'
                  }`}>
                    {item.minutes}m
                  </div>
                </div>
                <div className={`text-xs mt-3 font-medium ${
                  isHighest ? 'text-[#00AEEF] font-bold' : 'text-[#6B7280]'
                }`}>
                  {item.day}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Missions Completed Chart */}
      <div>
        <h3 className="text-sm font-semibold text-[#6B7280] mb-6">Missions Completed</h3>
        <div className="flex items-end justify-between gap-3 h-32">
          {data.map((item, index) => {
            const isHighest = item.missions === maxMissions;
            // Calculate height as percentage of container height (128px = h-32)
            const heightPercentage = (item.missions / maxMissions) * 100;
            const actualHeight = Math.max((heightPercentage / 100) * 128, 12); // 128px is h-32
            
            return (
              <div key={index} className="flex-1 flex flex-col items-center group">
                <div className="relative w-full">
                  <div
                    className={`rounded-t-lg transition-all duration-500 hover:scale-105 cursor-pointer shadow-lg ${
                      isHighest 
                        ? 'bg-gradient-to-t from-[#FF9C32] via-[#FFB366] to-[#FFC999] ring-2 ring-[#FF9C32] ring-opacity-50' 
                        : 'bg-gradient-to-t from-[#FF9C32] to-[#FFB366] hover:from-[#FFB366] hover:to-[#FFC999]'
                    }`}
                    style={{
                      height: `${actualHeight}px`,
                      minHeight: '12px',
                      boxShadow: isHighest ? '0 4px 12px rgba(255, 156, 50, 0.3)' : '0 2px 8px rgba(255, 156, 50, 0.2)'
                    }}
                  />
                  <div className={`absolute -top-5 left-1/2 transform -translate-x-1/2 text-xs font-bold ${
                    isHighest ? 'text-[#FF9C32]' : 'text-[#6B7280]'
                  }`}>
                    {item.missions}
                  </div>
                </div>
                <div className={`text-xs mt-2 font-medium ${
                  isHighest ? 'text-[#FF9C32] font-bold' : 'text-[#6B7280]'
                }`}>
                  {item.day}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Enhanced Legend */}
      <div className="flex items-center justify-center gap-8 pt-4 border-t border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gradient-to-r from-[#00AEEF] to-[#22AEEF] rounded shadow-sm"></div>
          <span className="text-sm text-[#6B7280] font-medium">Time (minutes)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gradient-to-r from-[#FF9C32] to-[#FFB366] rounded shadow-sm"></div>
          <span className="text-sm text-[#6B7280] font-medium">Missions</span>
        </div>
      </div>
    </div>
  );
}
