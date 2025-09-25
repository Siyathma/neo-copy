import React, { useRef, useState } from 'react';
import { firmwareInstaller } from '@/utils/firmwareInstaller';

interface FirmwareInstallModalProps {
  open: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  portRef?: React.MutableRefObject<any>; // Accept existing port reference
  onFirmwareInstalled?: () => void; // Callback when firmware is successfully installed
}

export default function FirmwareInstallModal({ open, onClose, portRef: externalPortRef, onFirmwareInstalled }: FirmwareInstallModalProps) {
  const [isInstalling, setIsInstalling] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [firmwareInstalled, setFirmwareInstalled] = useState(false);
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fallbackPortRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // Use external port ref if provided, otherwise use fallback
  const portRef = externalPortRef || fallbackPortRef;

  if (!open) return null;

  const handleInstall = async () => {
    if (isInstalling) return;
    setIsInstalling(true);
    setError(null);
    setSuccess(null);
    setProgress(0);
    setStatus('Preparing installation...');
    
    // Create new abort controller for this installation
    abortControllerRef.current = new AbortController();
    
    try {
      const result = await firmwareInstaller(portRef, (p: number, s: string) => {
        setProgress(p);
        setStatus(s);
      }, abortControllerRef.current.signal);
      setSuccess(result.message);
      setStatus('Installation completed successfully!');
      setFirmwareInstalled(true);
      // Call the callback to notify parent component
      onFirmwareInstalled?.();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      if (err.message === 'Installation cancelled by user') {
        setError('Installation cancelled');
        setStatus('Installation cancelled by user');
      } else {
        setError(err?.message || 'Firmware installation failed');
        setStatus('Installation failed');
      }
    } finally {
      setIsInstalling(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleClose = () => {
    if (isInstalling) return;
    onClose();
    setProgress(0);
    setStatus('');
    setError(null);
    setSuccess(null);
    setFirmwareInstalled(false);
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
      <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 w-[100vw] max-w-[700px] h-[105vh] max-h-[650px] relative overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-[#E0F2FE] px-6 py-5 border-b border-[#B3E5FC]">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {/* Back Button */}
              <button 
                onClick={handleClose} 
                disabled={isInstalling}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
                  isInstalling 
                    ? 'cursor-not-allowed opacity-50' 
                    : 'hover:bg-[#00AEEF]/20 text-[#0369A1] hover:scale-105'
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              
              {/* Title with Icon */}
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-full bg-[#00AEEF] flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2L2 7v10c0 5.55 3.84 9.74 9 11 5.16-1.26 9-5.45 9-11V7l-10-5z" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-[#0C4A6E]">Install Firmware</h3>
                  <p className="text-[#0369A1] text-sm font-medium">Setup your device for programming</p>
                </div>
              </div>
            </div>
            
            {/* Close Button */}
            <button 
              aria-label="Close" 
              onClick={handleClose} 
              disabled={isInstalling} 
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
                isInstalling 
                  ? 'cursor-not-allowed opacity-50' 
                  : 'hover:bg-[#00AEEF]/20 text-[#0369A1] hover:scale-105'
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-4 flex-1 overflow-y-auto">
          {/* Two Column Layout - Instructions and Image */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Left Column - Instructions */}
            <div className="space-y-3">
              <div>
                <p className="text-[#374151] text-sm mb-2">Choose your device connection method and install the required firmware.</p>
                
                <h4 className="text-base font-semibold text-[#0C4A6E] mb-2">Device Setup</h4>
                <p className="text-[#6B7280] text-xs mb-3">When you click "Install Firmware", your browser will show a native port selection dialog like this:</p>
              </div>

              {/* Highlighted MicroPython Detection Message */}
              <div className="bg-gradient-to-r from-[#FEF2F2] to-[#FEE2E2] rounded-lg p-3 border-2 border-[#F87171] shadow-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-r from-[#EF4444] to-[#DC2626] flex items-center justify-center flex-shrink-0 shadow-md">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#991B1B] mb-1">⚠️ MicroPython wasn't detected</p>
                    <p className="text-xs font-semibold text-[#DC2626]">Install firmware via USB to continue programming your device</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Screenshot */}
            <div className="flex flex-col justify-center">
              <div className="bg-gradient-to-r from-[#F8FAFC] to-[#F1F5F9] rounded-lg p-3 border border-[#E2E8F0] shadow-sm">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-5 h-5 rounded-full bg-[#00AEEF] flex items-center justify-center">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                      <path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <span className="text-xs font-medium text-[#374151]">Port Selection Preview</span>
                </div>
                <div className="bg-white rounded-lg p-2 border border-[#D1D5DB] shadow-sm">
                  <img 
                    src="/port.png" 
                    alt="Browser serial port selection dialog example"
                    className="w-full max-w-xs mx-auto rounded border shadow-sm"
                    style={{ maxHeight: '300px', objectFit: 'contain' }}
                    onError={(e) => {
                      // Fallback if image doesn't exist
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <p className="text-[#6B7280] text-xs text-center mt-2">Select your device's COM port from the list and click "Connect" to proceed.</p>
              </div>
            </div>
          </div>

          {/* Single Column - Firmware Install Section */}
          <div className="border-t border-gray-200 pt-3">
            <h4 className="text-base font-semibold text-[#0C4A6E] mb-2">Install Firmware</h4>
            <p className="text-[#6B7280] text-xs mb-3">Click the button below to start the firmware installation process. Make sure your device is connected via USB.</p>
            
            {/* Installation Instructions - Show when installing */}
            {isInstalling && (
              <div className="bg-gradient-to-r from-[#E0F7FA] to-[#B2EBF2] rounded-xl p-4 border-2 border-[#00BCD4] mb-4 shadow-sm">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-8 h-8 rounded-full bg-[#00BCD4] flex items-center justify-center flex-shrink-0 shadow-md">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#006064]">⚡ Installation in Progress</p>
                    <p className="text-xs font-semibold text-[#00838F]">Follow these steps to complete the installation</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 rounded-full bg-[#00BCD4] flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-white">1</span>
                    </div>
                    <p className="text-xs font-semibold text-[#006064]">Select your device's COM port from the browser dialog</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 rounded-full bg-[#00BCD4] flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-white">2</span>
                    </div>
                    <p className="text-xs font-semibold text-[#006064]">Click "Connect" to establish the connection</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 rounded-full bg-[#00BCD4] flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-white">3</span>
                    </div>
                    <p className="text-xs font-semibold text-[#006064]">Wait for the firmware installation to complete</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 rounded-full bg-[#00BCD4] flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-white">4</span>
                    </div>
                    <p className="text-xs font-semibold text-[#006064]">Your device will be ready for programming!</p>
                  </div>
                </div>
              </div>
            )}
          </div>

        {status && (
          <div className="mb-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-[#374151]">Status</span>
              {progress > 0 && (
                <span className="text-xs font-medium text-[#00AEEF]">{Math.round(progress)}%</span>
              )}
            </div>
            <div className="w-full bg-[#F3F4F6] rounded-full h-1.5 shadow-inner">
              <div className="bg-gradient-to-r from-[#00AEEF] to-[#0098D4] h-1.5 rounded-full transition-all duration-300 shadow-sm" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-[#6B7280] mt-1">{status}</p>
          </div>
        )}

        {error && (
          <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 shadow-sm">{error}</div>
        )}
        {success && (
          <div className="mb-2 p-2 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700 shadow-sm">{success}</div>
        )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            {!isInstalling ? (
              <>
                {firmwareInstalled ? (
                  <button 
                    onClick={() => {
                      // Trigger connection type selection via callback
                      onFirmwareInstalled?.();
                      handleClose();
                    }} 
                    className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-[#00AEEF] to-[#0098D4] text-white hover:from-[#0098D4] hover:to-[#0080B8] transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-center space-x-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M8 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>Connect Device</span>
                    </div>
                  </button>
                ) : (
                  <button 
                    onClick={handleInstall} 
                    className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-[#00AEEF] to-[#0098D4] text-white hover:from-[#0098D4] hover:to-[#0080B8] transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-center space-x-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M12 2L2 7v10c0 5.55 3.84 9.74 9 11 5.16-1.26 9-5.45 9-11V7l-10-5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>Install Firmware</span>
                    </div>
                  </button>
                )}
                <button 
                  onClick={handleClose} 
                  className="px-4 py-3 rounded-xl font-medium text-sm border-2 border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB] hover:bg-[#F9FAFB] transition-all duration-200"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button disabled className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed">
                  <div className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#9CA3AF]"></div>
                    <span>Installing…</span>
                  </div>
                </button>
                <button 
                  onClick={handleCancel} 
                  className="px-4 py-3 rounded-xl font-semibold text-sm bg-[#FF4D4F] text-white hover:bg-[#FF3030] transition-colors"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


