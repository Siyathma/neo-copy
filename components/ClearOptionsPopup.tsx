"use client";
import React from "react";
import Image from "next/image";

interface ClearOptionsPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onClearBlocks: () => void;
  onClearDevice: () => void;
  onClearBoth: () => void;
}

export default function ClearOptionsPopup({
  isOpen,
  onClose,
  onClearBlocks,
  onClearDevice,
  onClearBoth,
}: ClearOptionsPopupProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-transparent">
      <div className="bg-white bg-opacity-90 backdrop-blur-lg rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden border-2 border-blue-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-4 flex items-center justify-between border-b-2 border-blue-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
              >
                <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-white">Clear Options</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-white hover:bg-opacity-20 rounded-full transition-colors text-white"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-gray-600 text-center text-sm mb-2">
            Choose what you want to clear
          </p>

          {/* Clear Blocks Option */}
          <button
            onClick={() => {
              onClearBlocks();
              onClose();
            }}
            className="w-full flex items-center gap-4 p-5 bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-2xl hover:from-blue-100 hover:to-cyan-100 hover:border-blue-400 hover:shadow-lg transition-all duration-200 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="7" height="7" rx="2" />
                <rect x="14" y="3" width="7" height="7" rx="2" />
                <rect x="14" y="14" width="7" height="7" rx="2" />
                <rect x="3" y="14" width="7" height="7" rx="2" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-xl font-bold text-gray-900 mb-1">
                Clear Blocks
              </h4>
              <p className="text-sm text-gray-600">
                Remove all blocks from workspace
              </p>
            </div>
          </button>

          {/* Clear Device Option */}
          <button
            onClick={() => {
              onClearDevice();
              onClose();
            }}
            className="w-full flex items-center gap-4 p-5 bg-gradient-to-r from-orange-50 to-orange-100 border-2 border-orange-200 rounded-2xl hover:from-orange-100 hover:to-orange-200 hover:border-orange-400 hover:shadow-lg transition-all duration-200 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ea580c"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 8v4l3 3" />
                <path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-xl font-bold text-gray-900 mb-1">
                Clear Device
              </h4>
              <p className="text-sm text-gray-600">
                Reset all device pins to OFF
              </p>
            </div>
          </button>

          {/* Clear Both Option */}
          <button
            onClick={() => {
              onClearBoth();
              onClose();
            }}
            className="w-full flex items-center gap-4 p-5 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-200 rounded-2xl hover:from-red-100 hover:to-red-200 hover:border-red-400 hover:shadow-lg transition-all duration-200 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-xl font-bold text-gray-900 mb-1">
                Clear Both
              </h4>
              <p className="text-sm text-gray-600">
                Clear workspace and reset device
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
