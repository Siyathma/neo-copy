import React from "react";
import { motion } from "framer-motion";

interface ReportCardProps {
  onBack: () => void;
  onNextMission: () => void;
  backText?: string;
  nextMissionText?: string;
  reportCard?: (string | { task?: string; points?: number })[];
  learningOutcomes?: string[];
}

export default function ReportCard({
  onBack,
  onNextMission,
  backText = "Back",
  nextMissionText = "Mission 2",
  reportCard,
  learningOutcomes,
}: ReportCardProps) {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        zIndex: 9999,
      }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="bg-white rounded-[40px] shadow-lg flex flex-col items-center min-w-[280px] max-w-[90vw] px-8 py-8"
        style={{
          width: 500,
          position: "relative",
          zIndex: 10000,
          maxHeight: "90vh",
        }}
      >
        {/* Header */}
        <div className="mb-6 text-center">
          <h2 className="text-3xl font-extrabold bg-gradient-to-r from-[#00AEEF] to-[#F28B20] bg-clip-text text-transparent mb-2">
            Report Card
          </h2>
          <p className="text-base text-[#555] font-medium">
            Here's what you accomplished in this mission
          </p>
        </div>

        {/* Report Card Content */}
        <div
          className="w-full mb-6 overflow-y-auto"
          style={{ maxHeight: "calc(90vh - 250px)" }}
        >
          {reportCard && reportCard.length > 0 ? (
            <div className="w-full bg-[#F8F9FC] rounded-lg p-4">
              <ul className="space-y-3">
                {reportCard.map((item, index) => {
                  // Handle both string and object formats
                  const content =
                    typeof item === "string" ? item : item?.task || "";
                  const itemPoints =
                    typeof item === "object" && item?.points
                      ? item.points
                      : null;

                  return (
                    <li key={index} className="flex items-start text-left">
                      <span className="text-[#00AEEF] mr-3 flex-shrink-0 mt-0.5 text-lg">
                        ✓
                      </span>
                      <div className="flex-1">
                        <span className="text-base text-[#222E3A] font-medium">
                          {content}
                        </span>
                        {itemPoints && (
                          <span className="ml-2 text-sm text-[#00AEEF] font-semibold">
                            +{itemPoints} XP
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="text-center text-[#555] py-8">
              <p>No report card items available for this mission.</p>
            </div>
          )}
        </div>

        {/* Learning Outcomes - What You Learned */}
        {learningOutcomes && learningOutcomes.length > 0 && (
          <div className="w-full mb-6 bg-gradient-to-br from-[#F8F9FC] to-[#F0F4FF] rounded-lg p-4 border border-[#E8F4FD]">
            <h3 className="text-lg font-bold bg-gradient-to-r from-[#00AEEF] to-[#F28B20] bg-clip-text text-transparent mb-3 text-left">
              What You Learned
            </h3>
            <ul className="space-y-2">
              {learningOutcomes.map((item, index) => (
                <li key={index} className="flex items-start text-left">
                  <span className="text-green-500 mr-2 flex-shrink-0 mt-0.5 text-lg">
                    ✓
                  </span>
                  <span className="text-sm text-[#555] leading-relaxed">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-4 w-full justify-center">
          <button
            onClick={onBack}
            className="w-40 px-4 py-2 rounded-full font-medium bg-[#E6F6FF] text-[#232733] hover:bg-[#D0D6DD] transition-colors focus:outline-none focus:ring-2 focus:ring-[#B3E6FF]"
          >
            {backText}
          </button>
          <button
            onClick={onNextMission}
            className="w-40 px-4 py-2 rounded-full font-medium bg-black text-white hover:bg-[#222E3A] transition-colors focus:outline-none focus:ring-2 focus:ring-black"
          >
            {nextMissionText}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
