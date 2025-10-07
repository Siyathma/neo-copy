"use client";
import React, { useState, useRef } from "react";
import Image from "next/image";
import { firmwareInstaller } from "@/utils/firmwareInstaller";

interface FirmwareInstallPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onBack: () => void;
  onFirmwareInstalled: () => void;
}

export default function FirmwareInstallPopup({
  isOpen,
  onClose,
  onBack,
  onFirmwareInstalled,
}: FirmwareInstallPopupProps) {
  const [isInstalling, setIsInstalling] = useState(false);
  const [installationComplete, setInstallationComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const portRef = useRef<unknown>(null);

  if (!isOpen) return null;

  const handleInstallFirmware = async () => {
    setIsInstalling(true);
    setError(null);
    setProgress(0);
    setStatus('Preparing installation...');
    
    try {
      // Use the real firmware installer function from settings page
      const result = await firmwareInstaller(portRef, (progressPercent: number, statusMessage: string) => {
        setProgress(progressPercent);
        setStatus(statusMessage);
      });

      setInstallationComplete(true);
      setStatus('Installation completed successfully!');
      
    } catch (err) {
      console.error('Firmware installation failed:', err);
      setError(err instanceof Error ? err.message : 'Firmware installation failed');
      setStatus('Installation failed');
    } finally {
      setIsInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-4 flex items-center justify-between border-b-2 border-blue-300">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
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
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="#3B82F6"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14,2 14,8 20,8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10,9 9,9 8,9" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Install Firmware</h3>
                <p className="text-blue-100 text-sm font-medium">Setup your device for programming</p>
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
          {!installationComplete ? (
            <div className="space-y-4">
              {/* Instructions */}
              <div className="space-y-2">
                <p className="text-gray-700 text-sm leading-relaxed">
                  Install firmware to enable programming on your device.
                </p>
                <p className="text-gray-700 text-sm leading-relaxed">
                  When you click "Install Firmware", your browser will show a native port selection dialog.
                </p>
              </div>

              {/* Device Image */}
              <div className="flex justify-center">
                <div className="text-center">
                  <Image 
                    src="/port.png" 
                    alt="Port" 
                    width={200}
                    height={133}
                    className="rounded-lg shadow-sm"
                  />
                  <p className="text-xs text-gray-600 mt-1">Port</p>
                </div>
              </div>

              {/* Warning Message */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="2"
                  >
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-red-800 mb-1 text-sm">MicroPython Required</h4>
                  <p className="text-red-700 text-xs">
                    Install firmware via USB to continue programming
                  </p>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                  <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="white"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-red-800 mb-1 text-sm">Installation Error</h4>
                    <p className="text-red-700 text-xs">{error}</p>
                  </div>
                </div>
              )}

              <p className="text-gray-700 text-sm leading-relaxed">
                Select your device's COM port from the list and click "Connect" to proceed.
              </p>

              {/* Installation Status */}
              {status && (
                <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-blue-800">Status</span>
                    {progress > 0 && (
                      <span className="text-xs font-medium text-blue-600">
                        {Math.round(progress)}%
                      </span>
                    )}
                  </div>
                  <div className="w-full bg-blue-100 rounded-full h-2 mb-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-blue-700">{status}</p>
                </div>
              )}
            </div>
          ) : (
            /* Success State */
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="2"
                >
                  <polyline points="20,6 9,17 4,12" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                Firmware Installed Successfully!
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                Your device is now ready for programming.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-4 pt-3 border-t-2 border-gray-200">
            <div className="flex gap-3">
              {!installationComplete ? (
                <>
                  <button
                    onClick={handleInstallFirmware}
                    disabled={isInstalling}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg hover:from-blue-600 hover:to-cyan-600 disabled:from-blue-300 disabled:to-cyan-300 disabled:cursor-not-allowed transition-all duration-200 font-bold shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                  >
                    {isInstalling ? (
                      <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" strokeDasharray="31.416" strokeDashoffset="31.416">
                            <animate attributeName="stroke-dasharray" dur="2s" values="0 31.416;15.708 15.708;0 31.416" repeatCount="indefinite"/>
                            <animate attributeName="stroke-dashoffset" dur="2s" values="0;-15.708;-31.416" repeatCount="indefinite"/>
                          </circle>
                        </svg>
                        Installing...
                      </>
                    ) : (
                      <>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14,2 14,8 20,8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                          <polyline points="10,9 9,9 8,9" />
                        </svg>
                        Install Firmware
                      </>
                    )}
                  </button>
                  <button
                    onClick={onClose}
                    disabled={isInstalling}
                    className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors font-medium"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    onFirmwareInstalled();
                    onClose();
                    setInstallationComplete(false);
                    setProgress(0);
                    setStatus('');
                  }}
                  className="w-full px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-200 font-bold shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  Connect
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
