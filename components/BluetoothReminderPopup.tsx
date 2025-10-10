"use client";
import React from "react";
import Image from "next/image";

interface BluetoothReminderPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onContinue: () => void;
}

export default function BluetoothReminderPopup({
  isOpen,
  onClose,
  onContinue,
}: BluetoothReminderPopupProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-4 flex items-center justify-between border-b-2 border-blue-300">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-lg border-2 border-white border-opacity-30">
              <Image
                src="/bluetooth.png"
                alt="Bluetooth"
                width={28}
                height={28}
                className="rounded-lg"
              />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">
                Bluetooth Required
              </h3>
              <p className="text-blue-100 text-sm font-medium">
                Enable Bluetooth First
              </p>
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
        <div className="p-6">
          <div className="space-y-4">
            {/* Instructions */}
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <Image
                  src="/bluetooth.png"
                  alt="Bluetooth"
                  width={40}
                  height={40}
                />
              </div>
              <h4 className="text-lg font-semibold text-gray-800">
                Turn On Your Laptop Bluetooth
              </h4>
              <p className="text-gray-600 text-sm leading-relaxed">
                Before connecting your device, please make sure your laptop's
                Bluetooth is enabled.
              </p>
            </div>

            {/* Steps */}
            <div className="bg-blue-50 rounded-lg p-4 space-y-2">
              <h5 className="font-medium text-blue-800 text-sm">
                Quick Steps:
              </h5>
              <div className="space-y-1 text-sm text-blue-700">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 bg-blue-200 rounded-full flex items-center justify-center text-xs font-bold">
                    1
                  </span>
                  <span>Press Windows key + A (or Fn + F2)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 bg-blue-200 rounded-full flex items-center justify-center text-xs font-bold">
                    2
                  </span>
                  <span>Click on Bluetooth icon to enable</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 bg-blue-200 rounded-full flex items-center justify-center text-xs font-bold">
                    3
                  </span>
                  <span>Return here and click "Continue"</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              onClick={onContinue}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all duration-200 font-bold shadow-lg hover:shadow-xl"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
