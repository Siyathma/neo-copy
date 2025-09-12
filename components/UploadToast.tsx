"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface UploadToastProps {
  isVisible: boolean;
  message: string;
  type: "uploading" | "success" | "error";
  onClose: () => void;
}

export default function UploadToast({ isVisible, message, type, onClose }: UploadToastProps) {
  const [autoCloseTimer, setAutoCloseTimer] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isVisible) {
      // Auto close after 3 seconds for success/error messages
      if (type === "success" || type === "error") {
        const timer = setTimeout(() => {
          onClose();
        }, 3000);
        setAutoCloseTimer(timer);
      }
    } else {
      // Clear timer when toast is hidden
      if (autoCloseTimer) {
        clearTimeout(autoCloseTimer);
        setAutoCloseTimer(null);
      }
    }

    return () => {
      if (autoCloseTimer) {
        clearTimeout(autoCloseTimer);
      }
    };
  }, [isVisible, type, onClose, autoCloseTimer]);

  const getToastStyles = () => {
    switch (type) {
      case "uploading":
        return {
          bg: "bg-blue-500",
          icon: (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ),
        };
      case "success":
        return {
          bg: "bg-green-500",
          icon: (
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ),
        };
      case "error":
        return {
          bg: "bg-red-500",
          icon: (
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ),
        };
      default:
        return {
          bg: "bg-gray-500",
          icon: null,
        };
    }
  };

  const styles = getToastStyles();

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed top-[120px] left-1/2 transform -translate-x-1/2 z-[100] flex items-center gap-3 px-6 py-4 rounded-lg shadow-lg text-white min-w-[320px] max-w-[500px]"
          style={{ backgroundColor: styles.bg.replace('bg-', '').replace('-500', '') === 'blue' ? '#3B82F6' : styles.bg.replace('bg-', '').replace('-500', '') === 'green' ? '#10B981' : '#EF4444' }}
        >
          <div className="flex-shrink-0">
            {styles.icon}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{message}</p>
          </div>
          {type !== "uploading" && (
            <button
              onClick={onClose}
              className="flex-shrink-0 text-white/80 hover:text-white transition-colors"
              aria-label="Close notification"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
