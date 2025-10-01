"use client";
import React from "react";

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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-transparent">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden border-2 border-blue-300">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900">Clear Options</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-3">
          {/* Clear Blocks Option */}
          <button
            onClick={() => {
              onClearBlocks();
              onClose();
            }}
            className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:bg-purple-50 hover:border-purple-300 transition-all duration-200 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center group-hover:bg-purple-200 transition-colors">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9333ea"
                strokeWidth="2"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-lg font-semibold text-gray-900 mb-1">Clear Blocks</h4>
              <p className="text-sm text-gray-500">Remove all blocks from workspace</p>
            </div>
          </button>

          {/* Clear Device Option */}
          <button
            onClick={() => {
              onClearDevice();
              onClose();
            }}
            className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:bg-orange-50 hover:border-orange-300 transition-all duration-200 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-orange-100 rounded-xl flex items-center justify-center group-hover:bg-orange-200 transition-colors">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ea580c"
                strokeWidth="2"
              >
                <rect x="5" y="2" width="14" height="20" rx="2" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-lg font-semibold text-gray-900 mb-1">Clear Device</h4>
              <p className="text-sm text-gray-500">Reset all device pins to OFF</p>
            </div>
          </button>

          {/* Clear Both Option */}
          <button
            onClick={() => {
              onClearBoth();
              onClose();
            }}
            className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:bg-red-50 hover:border-red-300 transition-all duration-200 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center group-hover:bg-red-200 transition-colors">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#dc2626"
                strokeWidth="2"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-lg font-semibold text-gray-900 mb-1">Clear Both</h4>
              <p className="text-sm text-gray-500">Clear blocks and reset device</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

