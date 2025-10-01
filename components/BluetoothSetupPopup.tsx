"use client";
import React from "react";
import Image from "next/image";

interface BluetoothSetupPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onScanForDevices: () => void;
  onDebugSteps: () => void;
}

export default function BluetoothSetupPopup({
  isOpen,
  onClose,
  onScanForDevices,
  onDebugSteps,
}: BluetoothSetupPopupProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center hover:bg-blue-700 rounded-full transition-colors text-white"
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
              <div className="w-8 h-8 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M6.5 6.5l11 11L12 23l-1-1-1-1 6-6-6-6 1-1 1-1 5.5 5.5z" />
                  <path d="M17.5 6.5l-11 11L12 1l1 1 1 1-6 6 6 6-1 1-1 1-5.5-5.5z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">Bluetooth</h3>
                <p className="text-blue-100 text-sm">Select Bluetooth Device</p>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-blue-700 rounded-full transition-colors text-white"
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
            {/* Instructions */}
            <div className="space-y-4">
              <p className="text-gray-700 leading-relaxed">
                Choose your Neo device from the available Bluetooth devices.
              </p>
              <p className="text-gray-700 leading-relaxed">
                When you click 'Scan for Devices', your browser will show a native Bluetooth pairing dialog like this:
              </p>
            </div>

            {/* Device Image */}
            <div className="flex justify-center">
              <Image 
                src="/device.png" 
                alt="Neo Device" 
                width={300}
                height={200}
                className="max-w-xs h-auto rounded-lg shadow-lg"
              />
            </div>

            <p className="text-gray-700 leading-relaxed">
              Select your Neo device from the list and click 'Pair' to connect.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex gap-3">
            <button
              onClick={onScanForDevices}
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Scan for Devices
            </button>
            <button
              onClick={onDebugSteps}
              className="flex-1 px-6 py-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors font-medium"
            >
              Can't see your device? Debug Steps
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
