import React, { useEffect, useRef } from "react";

interface ConnectionTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (type: "bluetooth" | "serial") => void;
}

export default function ConnectionTypeModal({
  isOpen,
  onClose,
  onSelect,
}: ConnectionTypeModalProps) {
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

  const handleSelect = (type: "bluetooth" | "serial") => {
    onSelect(type);
    onClose();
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
        className="bg-blue-50 rounded-2xl shadow-2xl border-2 border-blue-400 w-80 max-w-sm mx-4 overflow-hidden"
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
            Select Connection Type
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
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
        
        {/* Options */}
        <div className="py-2">
          <button
            onClick={() => handleSelect("bluetooth")}
            className="w-full text-left px-6 py-4 text-[#222E3A] hover:bg-blue-200 hover:scale-[1.02] transition-all duration-200 border-b-2 border-blue-200 last:border-b-0"
          >
            <div className="flex items-center gap-3">
              <img src="/bluetooth.png" alt="Bluetooth" className="w-6 h-6" />
              <div>
                <div className="font-medium">Bluetooth</div>
                <div className="text-sm text-gray-500">Wireless connection</div>
              </div>
            </div>
          </button>
          <button
            onClick={() => handleSelect("serial")}
            className="w-full text-left px-6 py-4 text-[#222E3A] hover:bg-blue-200 hover:scale-[1.02] transition-all duration-200"
          >
            <div className="flex items-center gap-3">
              <img src="/usb-port.png" alt="USB" className="w-6 h-6" />
              <div>
                <div className="font-medium">USB</div>
                <div className="text-sm text-gray-500">Wired connection</div>
              </div>
            </div>
          </button>
        </div>
      </div>
      </div>
    </>
  );
}
