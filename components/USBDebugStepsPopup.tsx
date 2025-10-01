"use client";
import React from "react";

interface USBDebugStepsPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onFirmwareInstall?: () => void;
}

export default function USBDebugStepsPopup({
  isOpen,
  onClose,
  onBack,
  onFirmwareInstall,
}: USBDebugStepsPopupProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gray-50 px-6 py-4 flex items-center justify-between">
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
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900">Debug Steps</h3>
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
            {/* Question */}
            <div>
              <h4 className="text-2xl font-bold text-gray-900 mb-2">
                Can't see your device?
              </h4>
              <p className="text-gray-600 text-lg">
                Follow these debug steps to troubleshoot your USB connection:
              </p>
            </div>

            {/* Debug Steps */}
            <div className="space-y-4">
              {/* Step 1 */}
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">1</span>
                </div>
                <div className="flex-1">
                  <h5 className="font-semibold text-gray-900 mb-1">Check USB Cable</h5>
                  <p className="text-gray-700 text-sm">
                    Make sure your USB cable is properly connected and not damaged.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">2</span>
                </div>
                <div className="flex-1">
                  <h5 className="font-semibold text-gray-900 mb-1">Install USB Drivers</h5>
                  <p className="text-gray-700 text-sm">
                    Check that USB drivers are installed and device is recognized by your computer.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">3</span>
                </div>
                <div className="flex-1">
                  <h5 className="font-semibold text-gray-900 mb-1">Install Firmware</h5>
                  <p className="text-gray-700 text-sm">
                    Your device may need firmware installation to work properly.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              {onFirmwareInstall && (
                <button
                  onClick={onFirmwareInstall}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  Firmware Install
                </button>
              )}
              <button
                onClick={onBack}
                className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors font-medium"
              >
                Back to Setup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
