import React, { useState } from "react";
import Image from "next/image";

const tips = [
  {
    text: "Always test your code on the Magicbit Neo before uploading to avoid errors in your projects.",
    image: "/file.svg",
  },
  {
    text: "Use the serial monitor to debug your code and see real-time sensor readings.",
    image: "/file.svg",
  },
  {
    text: "Keep your Magicbit Neo firmware updated for the latest features and bug fixes.",
    image: "/file.svg",
  },
  {
    text: "Organize your code with comments and functions to make it easier to understand and modify.",
    image: "/file.svg",
  },
  {
    text: "Start with simple projects and gradually increase complexity as you learn new concepts.",
    image: "/file.svg",
  },
  {
    text: "Use the built-in examples in the Magicbit Neo library to learn new sensor functions.",
    image: "/file.svg",
  },
  {
    text: "Always disconnect power before making wiring changes to protect your components.",
    image: "/file.svg",
  },
];

function getTodayTip() {
  // Get the day of the year (0-365) to rotate tips
  const today = new Date();
  const start = new Date(today.getFullYear(), 0, 0);
  const diff = today.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  
  // Use day of year to select tip, cycling through available tips
  return tips[dayOfYear % tips.length];
}

export default function TipOfTheDayCard() {
  const [expanded, setExpanded] = useState(false);
  const tip = getTodayTip();

  return (
    <div
      className={`rounded-2xl shadow bg-white transition-all duration-300 ${
        expanded ? "bg-[#E5E5E5]" : "bg-white"
      } p-4 w-full max-w-full min-w-[320px]`}
      style={{ minHeight: expanded ? 120 : 64, cursor: "pointer" }}
      onClick={() => setExpanded((e) => !e)}
    >
      <div className="flex flex-row items-center justify-between">
        <span className="flex items-center gap-3">
          <span className="w-10 h-10 flex items-center justify-center rounded-full shadow-lg bg-[#FF9C32] transition-all duration-300">
            <Image src="/TipOfTheDay.svg" alt="Tip" width={22} height={22} />
          </span>
          <span className="text-lg font-bold text-[#222E3A]">
            Tip of the day
          </span>
        </span>
        <span className="pr-2">
          {expanded ? (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M6 15l6-6 6 6"
                stroke="#222E3A"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M6 9l6 6 6-6"
                stroke="#222E3A"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      </div>
      {expanded && (
        <div className="flex flex-row items-center gap-4 mt-6 ml-2">
          <div className="w-16 h-16 flex items-center justify-center rounded-lg bg-gradient-to-br from-[#00AEEF] to-[#0078D4] shadow-lg">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"
                fill="white"
                stroke="white"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 6L12.5 8.5L15 9L12.5 9.5L12 12L11.5 9.5L9 9L11.5 8.5L12 6Z"
                fill="#00AEEF"
                stroke="#00AEEF"
                strokeWidth="0.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-base text-[#222E3A] font-normal">
            {tip.text}
          </span>
        </div>
      )}
    </div>
  );
}
