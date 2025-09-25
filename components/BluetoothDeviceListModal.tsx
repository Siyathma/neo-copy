import React, { useRef, useEffect, useState } from "react";
import BluetoothDebugModal from "./BluetoothDebugModal";

// TypeScript declarations for Web Bluetooth API
interface BluetoothDevice {
  id: string;
  name?: string;
}

interface DeviceListItem {
  id: string;
  name: string;
  signal: string;
  bluetoothDevice: BluetoothDevice;
}

declare global {
  interface Navigator {
    bluetooth?: {
      requestDevice(options: {
        acceptAllDevices?: boolean;
        optionalServices?: string[];
      }): Promise<BluetoothDevice>;
    };
  }
}

interface BluetoothDeviceListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeviceSelect: (device: BluetoothDevice) => void;
  onBack: () => void;
  onShowDebugModal?: () => void;
}

export default function BluetoothDeviceListModal({
  isOpen,
  onClose,
  onDeviceSelect,
  onBack,
  onShowDebugModal,
}: BluetoothDeviceListModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [devices, setDevices] = useState<DeviceListItem[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const [pairingSuccess, setPairingSuccess] = useState(false);

  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscapeKey);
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

  const handleDeviceSelect = (device: BluetoothDevice) => {
    onDeviceSelect(device);
  };

  const handleDebugClick = () => {
    if (onShowDebugModal) {
      onShowDebugModal(); // Use external debug modal
    } else {
      setShowDebugModal(true); // Fallback to internal debug modal
    }
  };

  const handleDebugRetry = () => {
    setShowDebugModal(false);
    handleRefresh();
  };

  const handleDebugClose = () => {
    setShowDebugModal(false);
  };

  const handleInstallFirmware = () => {
    setShowDebugModal(false);
    // Trigger firmware installation
    // This will be handled by the parent component
    console.log("Firmware installation requested");
    // You can emit an event or call a callback here
    window.dispatchEvent(new CustomEvent("firmwareInstallRequested"));
  };

  const handleRefresh = async () => {
    setIsScanning(true);
    setHasScanned(true);
    
    try {
      // Check if Bluetooth is available
      if (!navigator.bluetooth) {
        throw new Error('Bluetooth is not supported in this browser');
      }
      
      // Request Bluetooth device access with filters for Neo/Magicbit devices
      const device = await navigator.bluetooth.requestDevice({
        filters: [
          { name: "Neo" },
          { namePrefix: "Neo" },
          { name: "Magicbit" },
          { namePrefix: "Magicbit" }
        ],
        optionalServices: ['battery_service', 'device_information']
      });
      
      // Add the found device to the list
      const newDevice: DeviceListItem = {
        id: device.id,
        name: device.name || 'Unknown Device',
        signal: 'Strong', // This would need to be determined from actual signal strength
        bluetoothDevice: device
      };
      
      setDevices([newDevice]);
      setPairingSuccess(true);
      
      // Auto-connect the device after successful pairing
      setTimeout(() => {
        handleDeviceSelect(device);
      }, 1500);
      
    } catch (error) {
      console.log('No device selected or Bluetooth not available:', error);
      // Keep devices array empty if no device selected
    } finally {
      setIsScanning(false);
    }
  };

  const getSignalColor = (signal: string) => {
    switch (signal.toLowerCase()) {
      case 'strong': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'weak': return 'text-red-600';
      default: return 'text-gray-600';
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

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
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
          className="bg-white rounded-2xl shadow-2xl border-2 border-blue-400 w-96 max-w-sm mx-4 overflow-hidden"
          style={{
            borderColor: '#60A5FA',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 3px rgba(96, 165, 250, 0.2), 0 0 20px rgba(96, 165, 250, 0.1)',
            animation: 'modalAppear 0.3s ease-out'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b-2 border-blue-300 flex items-center justify-between bg-blue-100/50">
            <div className="flex items-center gap-3">
              <button
                onClick={onBack}
                className="p-1 hover:bg-blue-200 rounded-full transition-colors"
                aria-label="Back"
              >
                <svg
                  className="w-6 h-6 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M7 12l-2-2-2 2 2 2 2-2zm10.71-4.29L12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29 4.3-4.29zM13 5.83l1.88 1.88L13 9.59V5.83zm1.88 10.46L13 18.17v-3.76l1.88 1.88z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#222E3A]">Bluetooth</h3>
                <p className="text-sm text-gray-600">Select Bluetooth Device</p>
              </div>
            </div>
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
          <div className="px-6 py-6 space-y-4">
            {/* Instructions */}
            <p className="text-sm text-gray-700 text-center">
              Choose your Neo device from the available Bluetooth devices.
            </p>

            {/* Success Message */}
            {pairingSuccess && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <div className="font-medium text-green-800 text-sm">Device Paired Successfully!</div>
                    <div className="text-xs text-green-700">Connecting automatically...</div>
                  </div>
                </div>
              </div>
            )}

            {/* Paired Devices */}
            {devices.length > 0 && !pairingSuccess && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-800">Paired Devices:</h4>
                <div className="space-y-2">
                  {devices.map((device) => (
                    <div
                      key={device.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                    >
                      <div>
                        <div className="font-medium text-gray-900">{device.name}</div>
                        <div className={`text-xs ${getSignalColor(device.signal)}`}>
                          Signal: {device.signal}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeviceSelect(device.bluetoothDevice)}
                        className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        Connect
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Device Selection Instructions */}
            {devices.length === 0 && (
              <div className="space-y-4">
                <div className="text-center">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">Device Selection</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    When you click "Scan for Devices", your browser will show a native Bluetooth pairing dialog like this:
                  </p>
                  
                  {/* Screenshot placeholder - you can replace this with actual screenshot */}
                  <div className="bg-gray-900 rounded-lg p-4 mb-4 border-2 border-gray-700">
                    <div className="text-white text-sm font-medium mb-3">http://localhost:3000 wants to pair</div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-gray-300 text-sm">
                        <div className="w-2 h-2 bg-gray-500"></div>
                        <span>Neo - Paired</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-300 text-sm">
                        <div className="w-2 h-2 bg-gray-500"></div>
                        <span>Other Device - Available</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-700">
                      <div className="flex items-center gap-2 text-gray-400 text-xs">
                        <div className="w-3 h-3 border border-gray-400 rounded-full"></div>
                        <span>Scanning...</span>
                      </div>
                      <div className="flex gap-2">
                        <button className="px-3 py-1 bg-gray-600 text-white text-xs rounded disabled:opacity-50" disabled>Pair</button>
                        <button className="px-3 py-1 bg-teal-500 text-white text-xs rounded">Cancel</button>
                      </div>
                    </div>
                  </div>
                  
                  <p className="text-xs text-gray-500">
                    Select your Neo device from the list and click "Pair" to connect.
                  </p>
                </div>
              </div>
            )}

            {/* Scan Button */}
            {!pairingSuccess && (
            <button
              onClick={handleRefresh}
              disabled={isScanning}
              className="w-full py-3 px-4 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {isScanning ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Scanning for devices...
                </div>
              ) : (
                'Scan for Devices'
              )}
            </button>
            )}

            {/* Debug Button */}
            {!pairingSuccess && (
            <button
              onClick={handleDebugClick}
              className="w-full py-2 px-4 bg-yellow-500 hover:bg-yellow-600 text-white font-medium rounded-lg transition-colors"
            >
              Can't see your device? Debug Steps
            </button>
            )}
          </div>

        </div>
      </div>

      {/* Debug Modal */}
      <BluetoothDebugModal
        isOpen={showDebugModal}
        onClose={handleDebugClose}
        onBack={handleDebugClose}
        onInstallFirmware={handleInstallFirmware}
      />
    </>
  );
}
