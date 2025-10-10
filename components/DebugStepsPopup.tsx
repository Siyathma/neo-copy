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
      router.push("/firmware-install");
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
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
                <svg width="28" height="28" viewBox="0 0 24 24" fill="#3B82F6">
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v6m0 6v6" />
                  <path d="m21 12-6 0m-6 0-6 0" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Debug Steps</h3>
                <p className="text-blue-100 text-sm font-medium">
                  Troubleshoot Connection
                </p>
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
            {/* Title */}
            <div className="text-center">
              <h2 className="text-xl font-bold text-gray-800 mb-2">
                Can't see your device?
              </h2>
              <p className="text-gray-600 text-sm">
                Follow these debug steps to troubleshoot your Bluetooth
                connection:
              </p>
            </div>

            {/* Debug Steps */}
            <div className="space-y-3">
              {/* Step 1 */}
              <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="w-6 h-6 bg-yellow-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  1
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1 text-sm">
                    Check Device Power
                  </h3>
                  <p className="text-gray-600 text-xs">
                    Make sure your Neo device is powered on and the LED is
                    blinking.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  2
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1 text-sm">
                    Enable Bluetooth
                  </h3>
                  <p className="text-gray-600 text-xs">
                    Check that Bluetooth is enabled on your computer and device
                    is in pairing mode.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  3
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1 text-sm">
                    Install Firmware
                  </h3>
                  <p className="text-gray-600 text-xs">
                    Your device may need firmware installation to work properly.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-4 pt-3 border-t-2 border-gray-200">
            <div className="flex gap-3">
              <button
                onClick={handleFirmwareInstall}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-200 font-bold shadow-lg hover:shadow-xl"
              >
                Firmware Install
              </button>
              <button
                onClick={onBack}
                className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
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
