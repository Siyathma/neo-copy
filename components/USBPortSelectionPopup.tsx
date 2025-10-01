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
            {/* USB Connection Guide GIF */}
            <div className="flex justify-center">
              <Image 
                src="/usb connect.gif" 
                alt="USB Connection Guide" 
                width={400}
                height={300}
                className="max-w-md h-auto rounded-lg shadow-lg border-2 border-gray-300"
                unoptimized
              />
            </div>

            <p className="text-gray-700 text-sm text-center">
              When you click 'Show Port List', your browser will display a dialog showing available serial ports. Select your Neo device to connect.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={onShowRealPortList}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Show Port List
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
