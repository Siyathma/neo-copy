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
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900">Select Connection Type</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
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

        {/* Connection Options */}
        <div className="p-6 space-y-3">
          {/* Bluetooth Option */}
          <button
            onClick={() => onSelectConnection("bluetooth")}
            className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:bg-blue-50 hover:border-blue-300 transition-all duration-200 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#2563EB"
                strokeWidth="2"
              >
                <path d="M6.5 6.5l11 11L12 23l-1-1-1-1 6-6-6-6 1-1 1-1 5.5 5.5z" />
                <path d="M17.5 6.5l-11 11L12 1l1 1 1 1-6 6 6 6-1 1-1 1-5.5-5.5z" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-xl font-semibold text-gray-900 mb-1">Bluetooth</h4>
              <p className="text-sm text-gray-500">Wireless connection</p>
            </div>
          </button>

          {/* USB Option */}
          <button
            onClick={() => onSelectConnection("usb")}
            className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:bg-green-50 hover:border-green-300 transition-all duration-200 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center group-hover:bg-green-200 transition-colors">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#16a34a"
                strokeWidth="2"
              >
                <path d="M4 8h16l-2 8H6l-2-8z" />
                <path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </div>
            <div className="flex-1 text-left">
              <h4 className="text-xl font-semibold text-gray-900 mb-1">USB</h4>
              <p className="text-sm text-gray-500">Wired connection</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
