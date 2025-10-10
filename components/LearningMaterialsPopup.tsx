import React from "react";
import { motion } from "framer-motion";

interface LearningMaterialsPopupProps {
  learn_before_you_code?: (string | { topic?: string; explanation?: string })[];
  requirements?: (string | { topic?: string; name?: string; item?: string })[];
  onClose: () => void;
}

export default function LearningMaterialsPopup({
  learn_before_you_code,
  requirements,
  onClose,
}: LearningMaterialsPopupProps) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(8px)",
        zIndex: 9999,
      }}
    >
      {/* Backdrop - click to dismiss */}
      <div
        className="absolute inset-0 bg-black opacity-30 cursor-pointer"
        onClick={onClose}
      />

      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0, y: 20 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="bg-white rounded-3xl shadow-2xl flex flex-col items-center min-w-[320px] max-w-[90vw] relative overflow-hidden"
        style={{
          width: 600,
          position: "relative",
          zIndex: 10000,
          maxHeight: "85vh",
          border: "1px solid rgba(0, 174, 239, 0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative gradient background */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#00AEEF] via-[#F28B20] to-[#00AEEF] opacity-80" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors z-10"
          title="Close"
        >
          <svg
            className="w-5 h-5 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        {/* Header */}
        <div className="pt-6 pb-4 px-8 text-center">
          <div className="flex items-center justify-center mb-3">
            <div className="p-2 rounded-full bg-gradient-to-br from-[#00AEEF] to-[#0088CC] shadow-lg">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
          </div>
          <h2 className="text-xl font-bold bg-gradient-to-r from-[#222E3A] to-[#00AEEF] bg-clip-text text-transparent mb-1">
            Learning Materials
          </h2>
        </div>

        {/* Content */}
        <div
          className="w-full px-8 pb-6 overflow-y-auto"
          style={{ maxHeight: "calc(85vh - 180px)" }}
        >
          <div className="space-y-4">
            {/* Learn Before You Code Section */}
            {learn_before_you_code && learn_before_you_code.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm"
              >
                <div className="mb-3">
                  <h3 className="text-base font-bold text-[#222E3A]">
                    Learn Before You Code
                  </h3>
                </div>
                <div className="space-y-3">
                  {learn_before_you_code.map((item, index) => {
                    if (typeof item === "string") {
                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 + index * 0.1 }}
                          className="flex items-start group"
                        >
                          <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-[#F28B20] to-[#FF6B35] flex items-center justify-center mr-3 mt-0.5 shadow-sm">
                            <span className="text-white text-xs font-bold">
                              {index + 1}
                            </span>
                          </div>
                          <div className="rounded-lg p-3 flex-1 group-hover:bg-gray-50 transition-colors">
                            <span className="text-sm text-gray-700 leading-relaxed">
                              {item}
                            </span>
                          </div>
                        </motion.div>
                      );
                    }

                    const topic = item?.topic || "";
                    const explanation = item?.explanation || "";

                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 + index * 0.1 }}
                        className="flex items-start group"
                      >
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-[#F28B20] to-[#FF6B35] flex items-center justify-center mr-3 mt-0.5 shadow-sm">
                          <span className="text-white text-xs font-bold">
                            {index + 1}
                          </span>
                        </div>
                        <div className="rounded-lg p-3 flex-1 group-hover:bg-gray-50 transition-colors">
                          {topic && (
                            <div className="text-sm font-semibold text-[#222E3A] mb-2">
                              {topic}
                            </div>
                          )}
                          {explanation && (
                            <div className="text-sm text-gray-600 leading-relaxed">
                              {explanation}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* What You Need (Requirements) Section */}
            {requirements && requirements.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm"
              >
                <div className="mb-3">
                  <h3 className="text-base font-bold text-[#222E3A]">
                    What You Need
                  </h3>
                </div>
                <div className="space-y-3">
                  {requirements.map((item, index) => {
                    const content =
                      typeof item === "string"
                        ? item
                        : item?.topic || item?.name || item?.item || "";

                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 + index * 0.1 }}
                        className="flex items-start group"
                      >
                        <div className="flex-shrink-0 w-5 h-5 rounded-full bg-green-500 flex items-center justify-center mr-3 mt-1 shadow-sm">
                          <svg
                            className="w-3 h-3 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                        <div className="rounded-lg p-3 flex-1 group-hover:bg-gray-50 transition-colors">
                          <span className="text-sm text-gray-700 leading-relaxed">
                            {content}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>

          {/* If no content is available */}
          {(!learn_before_you_code || learn_before_you_code.length === 0) &&
            (!requirements || requirements.length === 0) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-center py-12"
              >
                <div className="p-4 rounded-full bg-gray-100 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium">
                  No learning materials available for this mission.
                </p>
              </motion.div>
            )}
        </div>

        {/* Action Button */}
        <div className="w-full px-8 pb-6">
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-lg font-semibold bg-gradient-to-r from-[#00AEEF] to-[#0088CC] text-white hover:from-[#0088CC] hover:to-[#006699] transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-[#00AEEF] focus:ring-opacity-30 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            <span className="flex items-center justify-center">
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Got it!
            </span>
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
