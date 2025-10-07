"use client";
import React from "react";

interface ConnectionTypePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectConnection: (type: "bluetooth" | "usb") => void;
}

export default function ConnectionTypePopup({
  isOpen,
  onClose,
  onSelectConnection,
}: ConnectionTypePopupProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-40 backdrop-blur-sm">
      <div className="bg-white bg-opacity-90 backdrop-blur-lg rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden border-2 border-blue-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-5 flex items-center justify-between relative">
          <div className="flex items-center gap-3">
            {/* Connection Icon */}
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M13 2L3 14h8l-1 8 10-12h-8l1-8z"
                  fill="url(#gradient)"
                  stroke="url(#gradient2)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <defs>
                  <linearGradient id="gradient" x1="3" y1="2" x2="13" y2="22" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                  <linearGradient id="gradient2" x1="3" y1="2" x2="13" y2="22" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#0891B2" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-white">Select Connection</h3>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center hover:bg-white hover:bg-opacity-20 rounded-full transition-colors text-white"
            aria-label="Close"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Connection Options */}
        <div className="p-6 space-y-4">
          <p className="text-gray-600 text-center text-sm mb-2">
            Choose your preferred connection method
          </p>

          {/* Bluetooth Option */}
          <button
            onClick={() => onSelectConnection("bluetooth")}
            className="w-full flex items-center gap-4 p-5 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl hover:from-blue-100 hover:to-blue-200 hover:border-blue-400 hover:shadow-lg transition-all duration-200 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#2563EB"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2v20" />
                <path d="m17 7-5 5 5 5V7z" />
                <path d="m7 17 5-5-5-5v10z" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-xl font-bold text-gray-900 mb-1">Bluetooth</h4>
              <p className="text-sm text-gray-600">Wireless connection to your device</p>
            </div>
          </button>

          {/* USB Option */}
          <button
            onClick={() => onSelectConnection("usb")}
            className="w-full flex items-center gap-4 p-5 bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-200 rounded-2xl hover:from-green-100 hover:to-green-200 hover:border-green-400 hover:shadow-lg transition-all duration-200 group cursor-pointer"
          >
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#16a34a"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19V5" />
                <path d="M5 12h14" />
                <circle cx="12" cy="19" r="2" />
                <path d="M16 5l-4 4-4-4" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-xl font-bold text-gray-900 mb-1">USB</h4>
              <p className="text-sm text-gray-600">Wired connection via USB cable</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
