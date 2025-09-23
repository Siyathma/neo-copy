import React, { useRef, useEffect } from "react";

interface BluetoothSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNext: () => void;
}

export default function BluetoothSetupModal({
  isOpen,
  onClose,
  onNext,
}: BluetoothSetupModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscapeKey);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
      
      return () => {
        document.removeEventListener("keydown", handleEscapeKey);
        document.body.style.overflow = 'unset';
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <>
      <style jsx>{`
        @keyframes modalAppear {
          0% {
            opacity: 0;
            transform: scale(0.9) translateY(-10px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        
        @keyframes backdropFadeIn {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
      `}</style>
      <div 
        className="absolute inset-0 z-50 flex items-center justify-center"
        style={{ 
          backgroundColor: 'rgba(0, 0, 0, 0.1)',
          animation: 'backdropFadeIn 0.3s ease-out'
        }}
        onClick={handleBackdropClick}
      >
        {/* Modal Content */}
        <div
          ref={modalRef}
          className="bg-blue-50 rounded-2xl shadow-2xl border-2 border-blue-400 w-96 max-w-sm mx-4 overflow-hidden"
          style={{
            borderColor: '#60A5FA',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 3px rgba(96, 165, 250, 0.2), 0 0 20px rgba(96, 165, 250, 0.1)',
            animation: 'modalAppear 0.3s ease-out'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b-2 border-blue-300 flex items-center justify-between bg-blue-100/50">
            <h3 className="text-lg font-semibold text-[#222E3A]">
              Bluetooth Connection Setup
            </h3>
            <button
              onClick={onClose}
              className="p-1 hover:bg-blue-200 rounded-full transition-colors"
              aria-label="Close"
            >
              <svg
                className="w-5 h-5 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          
          {/* Content */}
          <div className="px-6 py-6 space-y-6">
            {/* Battery Power Status */}
            <div className="text-center">
              <div className="inline-block bg-green-500 text-white px-4 py-2 rounded-lg font-semibold text-lg mb-2">
                100%
              </div>
              <div className="text-sm text-gray-600">Battery Power</div>
            </div>

            {/* Instructions */}
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                  1
                </div>
                <p className="text-sm text-gray-700">
                  Ensure your Neo device has sufficient battery power
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                  2
                </div>
                <p className="text-sm text-gray-700">
                  Turn ON the power switch on your Neo device
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                  3
                </div>
                <p className="text-sm text-gray-700">
                  Wait for the device to boot up completely
                </p>
              </div>
            </div>

            {/* Neo Switch Status */}
            <div className="text-center">
              <div className="inline-block bg-green-500 text-white px-4 py-2 rounded-lg font-semibold text-lg mb-2">
                ON
              </div>
              <div className="text-sm text-gray-600">Neo Switch</div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t-2 border-blue-200 bg-blue-100/30">
            <button
              onClick={onNext}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <span>Next</span>
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
