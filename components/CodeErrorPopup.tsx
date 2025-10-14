'use client';

import { useEffect, useState } from 'react';

interface CodeErrorPopupProps {
  error: {
    message: string;
    line?: number;
    details?: string;
  } | null;
  onClose: () => void;
}

export default function CodeErrorPopup({ error, onClose }: CodeErrorPopupProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (error) {
      setIsVisible(true);
    }
  }, [error]);

  if (!error || !isVisible) return null;

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onClose();
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 md:p-8 animate-in fade-in zoom-in duration-200">
        {/* Error Icon */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-2xl font-bold text-center text-red-600 mb-2">
          Code Error
        </h3>

        {/* Error Message */}
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
          <p className="text-sm font-semibold text-red-900 mb-2">
            {error.message}
          </p>
          {error.line && (
            <p className="text-xs text-red-700">
              <strong>Line:</strong> {error.line}
            </p>
          )}
          {error.details && (
            <p className="text-xs text-red-700 mt-1">
              <strong>Details:</strong> {error.details}
            </p>
          )}
        </div>

        {/* Code Display (if line number is available) */}
        {error.line && (
          <div className="mb-4 p-3 bg-gray-900 rounded-lg">
            <p className="text-xs text-gray-400 mb-1">Error at line {error.line}:</p>
            <pre className="text-sm text-red-400 font-mono overflow-x-auto">
              {'>'} Line {error.line}
            </pre>
          </div>
        )}

        {/* Help Text */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-blue-900">
            <strong>💡 Tip:</strong> Check your code for syntax errors, missing parentheses, or incorrect indentation.
          </p>
        </div>

        {/* Close Button */}
        <button
          onClick={handleClose}
          className="w-full px-6 py-3 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}




