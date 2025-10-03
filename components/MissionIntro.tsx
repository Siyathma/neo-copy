"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import LetsGoButton from "@/components/LetsGoButton";
import { useSidebar } from "@/context/SidebarContext";

interface MissionIntroProps {
  missionNumber: number;
  title: string;
  timeAllocated: string;
  image: string;
  instructions: string;
  description?: string;
  learn_before_you_code?: (string | { topic?: string; explanation?: string })[];
  requirements?: (string | { topic?: string; name?: string; item?: string })[];
  buttonLabel?: string;
  onStart?: () => void;
  onMissionStart?: () => void;
}

export default function MissionIntro({
  missionNumber,
  title,
  timeAllocated,
  image,
  instructions,
  description,
  learn_before_you_code,
  requirements,
  buttonLabel = "START",
  onStart,
  onMissionStart,
}: MissionIntroProps) {
  const [showCountdown, setShowCountdown] = useState(false);
  const [missionStarted, setMissionStarted] = useState(false);
  const router = useRouter();
  const { sidebarCollapsed } = useSidebar();

  const handleStart = () => {
    setShowCountdown(true);
    onStart?.();
    // Only call handleGo if onMissionStart is not provided (standalone usage)
    if (!onMissionStart) {
      handleGo();
    }
  };

  const handleGo = () => {
    setMissionStarted(true);
    if (onMissionStart) {
      onMissionStart();
    } else {
      setTimeout(() => {
        router.push(`/missions/${missionNumber}`);
      }, 1000);
    }
  };

  return (
    <main
      className="flex-1 flex flex-col items-center justify-center relative bg-white px-4 sm:px-6 md:px-8 overflow-hidden"
      style={{
        marginLeft: "0px",
        marginRight: "0px",
        paddingTop: "20px",
        paddingBottom: "20px",
        minHeight: "100vh",
        maxHeight: "100vh",
      }}
    >
      {/* Top Row: Title and Time */}
      <div className="w-full flex flex-col sm:flex-row items-center justify-between mb-4 max-w-6xl mx-auto gap-2">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#222E3A]">
          Mission {missionNumber.toString().padStart(2, "0")}
        </h1>
        <div className="flex items-center gap-2 text-sm sm:text-base md:text-lg text-[#222E3A]">
          <Image
            src="/gala_clock.png"
            alt="Clock"
            width={32}
            height={32}
            className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8"
          />
          <span>
            Time Allocated: <span className="font-bold">{timeAllocated}</span>
          </span>
        </div>
      </div>

      {/* Mission Content */}
      <div className="flex flex-col items-center w-full max-w-6xl mx-auto flex-1 overflow-hidden">
        {/* Image and Title Section */}
        <div className="flex flex-col items-center text-center mb-4">
          <Image
            src={image}
            alt={title}
            width={450}
            height={350}
            className={`mb-3 object-contain ${
              !learn_before_you_code?.length && !requirements?.length
                ? "w-[280px] h-[210px] sm:w-[350px] sm:h-[263px] md:w-[420px] md:h-[315px]"
                : "w-[200px] h-[150px] sm:w-[250px] sm:h-[188px] md:w-[300px] md:h-[225px]"
            }`}
          />
          <div className="text-xl sm:text-2xl md:text-3xl font-semibold text-[#222E3A] mb-2">
            {title}
          </div>
          <div className="text-center text-[#888] text-sm sm:text-base max-w-3xl px-4">
            {description || instructions}
          </div>
        </div>

        {/* Content Sections in 2 columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-4 overflow-y-auto max-h-[35vh]">
          {/* Learn Before You Code Section */}
          {learn_before_you_code && learn_before_you_code.length > 0 && (
            <div className="bg-[#F8F9FC] rounded-lg p-4 text-left">
              <h3 className="text-base font-bold text-[#222E3A] mb-3">
                Learn Before You Code
              </h3>
              <div className="space-y-2.5">
                {learn_before_you_code.map((item, index) => {
                  // Handle both string and object formats
                  if (typeof item === "string") {
                    return (
                      <div key={index} className="flex items-start">
                        <span className="text-[#F28B20] mr-2 flex-shrink-0 text-sm mt-0.5">
                          •
                        </span>
                        <span className="text-sm text-[#555]">{item}</span>
                      </div>
                    );
                  }

                  // Object format with topic and explanation
                  const topic = item?.topic || "";
                  const explanation = item?.explanation || "";

                  return (
                    <div key={index} className="flex items-start">
                      <span className="text-[#F28B20] mr-2 flex-shrink-0 text-sm mt-0.5">
                        •
                      </span>
                      <div>
                        {topic && (
                          <div className="text-sm font-semibold text-[#222E3A] mb-1">
                            {topic}
                          </div>
                        )}
                        {explanation && (
                          <div className="text-sm text-[#555] leading-relaxed">
                            {explanation}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* What You Need (Requirements) Section */}
          {requirements && requirements.length > 0 && (
            <div className="bg-[#F8F9FC] rounded-lg p-4 text-left">
              <h3 className="text-base font-bold text-[#222E3A] mb-3">
                What You Need
              </h3>
              <ul className="space-y-2">
                {requirements.map((item, index) => {
                  // Handle both string and object formats
                  const content =
                    typeof item === "string"
                      ? item
                      : item?.topic || item?.name || item?.item || "";

                  return (
                    <li key={index} className="flex items-start">
                      <span className="text-[#F28B20] mr-2 flex-shrink-0 text-sm mt-0.5">
                        •
                      </span>
                      <span className="text-sm text-[#555]">{content}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Start Button */}
        <div
          className="flex justify-center w-full mt-2"
          style={{ overflow: "visible" }}
        >
          <LetsGoButton
            style={{
              overflow: "visible",
              width: 200,
              minWidth: 200,
              height: 45,
              minHeight: 45,
              fontSize: 16,
              justifyContent: "center",
            }}
            onClick={handleStart}
          >
            {buttonLabel}
          </LetsGoButton>
        </div>
      </div>

      {/* Countdown is now handled at page level */}

      {/* Mission Started Overlay */}
      {missionStarted && (
        <div
          className="fixed inset-0 flex items-center justify-center z-[60]"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.9)" }}
        >
          <div className="text-center text-white px-4">
            <div className="text-xl sm:text-2xl font-extrabold mb-3">
              {title}
            </div>
            <div className="text-sm sm:text-base">
              Mission is now active! This is where the actual mission content
              would go.
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
