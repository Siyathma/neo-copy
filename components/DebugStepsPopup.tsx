"use client";
import React from "react";
import { useRouter } from "next/navigation";

interface DebugStepsPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onFirmwareInstall?: () => void;
}

export default function DebugStepsPopup({
  isOpen,
  onClose,
  onBack,
  onFirmwareInstall,
}: DebugStepsPopupProps) {
  const router = useRouter();

  if (!isOpen) return null;

  const handleFirmwareInstall = () => {
    if (onFirmwareInstall) {
      onFirmwareInstall();
    } else {
      // Fallback: navigate to firmware install page
      router.push('/firmware-install');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-blue-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-8 h-8 flex items-center justify-center hover:bg-blue-200 rounded-full transition-colors text-blue-600"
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
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v6m0 6v6" />
                  <path d="m21 12-6 0m-6 0-6 0" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-blue-900">Debug Steps</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-blue-200 rounded-full transition-colors text-blue-600"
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
            {/* Title */}
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Can't see your device?
              </h2>
              <p className="text-gray-600">
                Follow these debug steps to troubleshoot your Bluetooth connection:
              </p>
            </div>

            {/* Debug Steps */}
            <div className="space-y-4">
              {/* Step 1 */}
              <div className="flex items-start gap-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="w-8 h-8 bg-yellow-500 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                  1
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1">Check Device Power</h3>
                  <p className="text-gray-600 text-sm">
                    Make sure your Neo device is powered on and the LED is blinking.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                  2
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1">Enable Bluetooth</h3>
                  <p className="text-gray-600 text-sm">
                    Check that Bluetooth is enabled on your computer and device is in pairing mode.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                  3
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1">Install Firmware</h3>
                  <p className="text-gray-600 text-sm">
                    Your device may need firmware installation to work properly.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                onClick={handleFirmwareInstall}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                Firmware Install
              </button>
              <button
                onClick={onBack}
                className="flex-1 px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors font-medium"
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
