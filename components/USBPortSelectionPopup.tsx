"use client";
import React, { useState } from "react";

interface USBPortSelectionPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onPortSelected: (port: string) => void;
  onShowRealPortList: () => void;
  onDebugSteps: () => void;
}

export default function USBPortSelectionPopup({
  isOpen,
  onClose,
  onBack,
  onPortSelected,
  onShowRealPortList,
  onDebugSteps,
}: USBPortSelectionPopupProps) {
  const [selectedPort, setSelectedPort] = useState<string>("USB Serial (COM5) - Paired");

  if (!isOpen) return null;

  const handleConnect = () => {
    onPortSelected(selectedPort);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gray-50 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded-full transition-colors text-gray-600"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M4 8h16l-2 8H6l-2-8z" />
                  <path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Select USB Serial Port</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded-full transition-colors text-gray-600"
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
        <div className="p-6">
          <div className="space-y-6">
            {/* Port Selection Preview */}
            <div className="bg-gray-900 rounded-lg p-4 border-2 border-gray-700">
              <div className="space-y-4">
                <h4 className="text-white font-medium text-sm">
                  http://localhost:3001 wants to connect to a serial port
                </h4>
                
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="port"
                      value="COM5 (COM3)"
                      checked={selectedPort === "COM5 (COM3)"}
                      onChange={(e) => setSelectedPort(e.target.value)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-gray-300 text-sm">COM5 (COM3)</span>
                  </label>
                  
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="port"
                      value="Bluetooth Peripheral Device (COM4)"
                      checked={selectedPort === "Bluetooth Peripheral Device (COM4)"}
                      onChange={(e) => setSelectedPort(e.target.value)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-gray-300 text-sm">Bluetooth Peripheral Device (COM4)</span>
                  </label>
                  
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="port"
                      value="USB Serial (COM5) - Paired"
                      checked={selectedPort === "USB Serial (COM5) - Paired"}
                      onChange={(e) => setSelectedPort(e.target.value)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-gray-300 text-sm">USB Serial (COM5) - Paired</span>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-4">
                  <div className="flex items-center gap-2">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="gray"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <span className="text-gray-400 text-xs">
                      This is how ports will appear in your browser when you click 'Show Real Port List'
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleConnect}
                      className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                    >
                      Connect
                    </button>
                    <button
                      onClick={onClose}
                      className="px-4 py-2 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={onShowRealPortList}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Show Real Port List
              </button>
              <button
                onClick={onDebugSteps}
                className="flex-1 px-6 py-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors font-medium"
              >
                Can't see any port? Debug Steps
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
