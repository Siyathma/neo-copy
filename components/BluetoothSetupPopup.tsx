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
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-5 flex items-center justify-between border-b-2 border-blue-300">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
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
                <Image
                  src="/bluetooth.png"
                  alt="Bluetooth"
                  width={28}
                  height={28}
                  className="rounded-lg"
                />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Bluetooth</h3>
                <p className="text-blue-100 text-sm font-medium">
                  Select Bluetooth Device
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
            {/* Instructions */}
            <div className="space-y-2">
              <p className="text-gray-700 text-sm leading-relaxed">
                Choose your Neo device from the available Bluetooth devices.
              </p>
              <p className="text-gray-700 text-sm leading-relaxed">
                When you click 'Scan for Devices', your browser will show a
                native Bluetooth pairing dialog like this:
              </p>
            </div>

            {/* Device Image */}
            <div className="flex justify-center">
              <Image
                src="/device.png"
                alt="Neo Device"
                width={200}
                height={133}
                className="max-w-[220px] h-auto rounded-lg shadow-lg"
              />
            </div>

            <p className="text-gray-700 text-sm leading-relaxed">
              Select your Neo device from the list and click 'Pair' to connect.
            </p>

            {/* Debug Steps Link */}
            <div className="text-center">
              <button
                onClick={onDebugSteps}
                className="text-blue-600 hover:text-blue-800 underline font-medium text-sm"
              >
                Can't see your device? Debug Steps
              </button>
            </div>
          </div>

          {/* Scan Button */}
          <div className="mt-4 pt-3 border-t-2 border-gray-200">
            <div className="flex justify-center">
              <button
                onClick={onScanForDevices}
                className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200 font-bold shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Scan for Devices
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
