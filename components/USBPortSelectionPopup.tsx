"use client";
import React from "react";
import Image from "next/image";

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-4 flex items-center justify-between border-b-2 border-blue-300">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-8 h-8 flex items-center justify-center hover:bg-white hover:bg-opacity-20 rounded-full transition-colors text-white"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-lg border-2 border-white border-opacity-30">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="#3B82F6"
                >
                  <path d="M4 8h16l-2 8H6l-2-8z" />
                  <path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">USB Serial Port</h3>
                <p className="text-blue-100 text-sm font-medium">Select USB Device</p>
              </div>
            </div>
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
        <div className="p-4">
          <div className="space-y-4">
            {/* USB Connection Guide GIF */}
            <div className="flex justify-center">
              <Image 
                src="/usb connect.gif" 
                alt="USB Connection Guide" 
                width={300}
                height={225}
                className="max-w-sm h-auto rounded-lg shadow-lg border-2 border-gray-300"
                unoptimized
              />
            </div>

            <p className="text-gray-700 text-sm text-center leading-relaxed">
              When you click 'Show Port List', your browser will display a dialog showing available serial ports. Select your Neo device to connect.
            </p>

            {/* Debug Steps Link */}
            <div className="text-center">
              <button
                onClick={onDebugSteps}
                className="text-blue-600 hover:text-blue-800 underline font-medium text-sm"
              >
                Can't see any port? Debug Steps
              </button>
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-4 pt-3 border-t-2 border-gray-200">
            <div className="flex justify-center">
              <button
                onClick={onShowRealPortList}
                className="px-8 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all duration-200 font-bold shadow-lg hover:shadow-xl"
              >
                Show Port List
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
