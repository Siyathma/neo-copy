"use client";
import React, { useState } from "react";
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
  const [currentSlide, setCurrentSlide] = useState(0);
  //gif size
  const gifs = [
    {
      src: "/usb connect.gif",
      alt: "USB Connection Guide",
      step: "Step 1: Connect USB cable to your Neo device",
      width: 500,
      height: 300,
    },
    {
      src: "/usb connection.gif",
      alt: "USB Connection Process",
      step: "Step 2: Select your device from the port list",
      width: 500,
      height: 300,
    },
  ];

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % gifs.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + gifs.length) % gifs.length);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-4 flex items-center justify-between border-b-2 border-blue-300">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-8 h-8 flex items-center justify-center hover:bg-white hover:bg-opacity-20 rounded-full transition-colors text-white"
            >
              <svg
                width="16"
                height="20"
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
                  <path d="M4 8h16l-2 8H6l-2-8z" />
                  <path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">
                  USB Serial Port
                </h3>
                <p className="text-blue-100 text-sm font-medium">
                  Select USB Device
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
        <div className="p-6">
          <div className="space-y-4">
            {/* Dynamic Step Instructions */}
            <div className="text-center">
              <p className="text-gray-800 text-base leading-relaxed font-bold">
                {gifs[currentSlide].step}
              </p>
            </div>

            {/* GIF Slider */}
            <div className="relative">
              <div className="flex justify-center">
                <Image
                  src={gifs[currentSlide].src}
                  alt={gifs[currentSlide].alt}
                  width={gifs[currentSlide].width}
                  height={gifs[currentSlide].height}
                  className="max-w-xl h-auto rounded-lg shadow-lg border-2 border-gray-300"
                  unoptimized
                />
              </div>

              {/* Navigation Arrows */}
              {currentSlide > 0 && (
                <button
                  onClick={prevSlide}
                  className="absolute left-1 top-1/2 transform -translate-y-1/2 w-10 h-10 bg-blue-500 bg-opacity-90 hover:bg-opacity-100 text-white rounded-full flex items-center justify-center transition-all shadow-lg"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
              )}

              {currentSlide < gifs.length - 1 && (
                <button
                  onClick={nextSlide}
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 w-10 h-10 bg-blue-500 bg-opacity-90 hover:bg-opacity-100 text-white rounded-full flex items-center justify-center transition-all shadow-lg"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              )}
            </div>

            {/* Slide Indicators */}
            <div className="flex justify-center space-x-2">
              {gifs.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentSlide ? "bg-blue-500" : "bg-gray-300"
                  }`}
                />
              ))}
            </div>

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
