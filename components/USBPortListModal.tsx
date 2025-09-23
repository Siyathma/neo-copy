import React, { useState, useEffect } from "react";

// Web Serial API type declarations
declare global {
  interface Navigator {
    serial: {
      requestPort(): Promise<SerialPort>;
      getPorts(): Promise<SerialPort[]>;
    };
  }
  
  interface SerialPort {
    getInfo(): {
      usbVendorId?: number;
      usbProductId?: number;
    };
    open(options: SerialOptions): Promise<void>;
    close(): Promise<void>;
    readable: ReadableStream;
    writable: WritableStream;
  }
  
  interface SerialOptions {
    baudRate: number;
  }
}

interface USBPortListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPortSelect: (port: string) => void;
  onBack: () => void;
  onShowDebugModal?: () => void;
}

interface PortItem {
  id: string;
  name: string;
  description: string;
}

export default function USBPortListModal({
  isOpen,
  onClose,
  onPortSelect,
  onBack,
  onShowDebugModal,
}: USBPortListModalProps) {
  const [ports, setPorts] = useState<PortItem[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);

  // Simulate port scanning
  useEffect(() => {
    if (isOpen && !hasScanned) {
      setIsScanning(true);
      // Simulate scanning for ports
      setTimeout(() => {
        // Mock port data - in real implementation, this would scan actual ports
        const mockPorts: PortItem[] = [
          { id: "COM3", name: "COM3", description: "USB Serial Device" },
          { id: "COM5", name: "COM5", description: "Arduino Uno" },
        ];
        setPorts(mockPorts);
        setIsScanning(false);
        setHasScanned(true);
      }, 2000);
    }
  }, [isOpen, hasScanned]);

  const handlePortSelect = async (port: PortItem) => {
    try {
      // Get the stored serial port
      const serialPort = (window as any).selectedSerialPort;
      if (!serialPort) {
        throw new Error('No serial port available');
      }

      // Open the serial port
      await serialPort.open({ baudRate: 9600 });
      
      // Show success message
      alert('Successfully Connected!');
      
      // Call the port select handler
      onPortSelect(port.id);
      
    } catch (error: any) {
      console.error('Connection failed:', error);
      alert('Connection failed: ' + error.message);
    }
  };

  const handleRefresh = async () => {
    setIsScanning(true);
    
    try {
      // Check if Web Serial API is supported
      if (!('serial' in navigator)) {
        throw new Error('Web Serial API not supported in this browser');
      }

      // Request access to a serial port - this opens the browser dialog
      const port = await navigator.serial.requestPort();
      
      // Try to open the port to test connection
      try {
        await port.open({ baudRate: 9600 });
        
        // Store the selected port for later use
        (window as any).selectedSerialPort = port;
        
        // Success - no alert needed, success modal will show
        
        // Close the modal after successful connection
        setTimeout(() => {
          onPortSelect('connected');
        }, 1000);
        
      } catch (openError: any) {
        console.error('Error opening serial port:', openError);
        setIsScanning(false);
        alert('Connection failed: ' + openError.message);
      }
      
    } catch (error: any) {
      console.error('Error requesting serial port:', error);
      setIsScanning(false);
      
      // If user cancelled, just return to normal state
      if (error.name === 'NotFoundError' || error.name === 'NotAllowedError') {
        // User cancelled, no error message needed
      } else {
        // Show error state
        alert('Error accessing serial ports: ' + error.message);
      }
    }
  };

  const handleDebugClick = () => {
    if (onShowDebugModal) {
      onShowDebugModal();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 flex items-center justify-center z-[60]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 max-h-[80vh] overflow-y-auto border-2 border-blue-500">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Select USB Serial Port</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Browser Port Selection Screenshot */}
          <div className="mb-6">
            {isScanning ? (
              <div className="flex items-center justify-center py-8 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                  <span className="text-gray-600">Connecting to port...</span>
                </div>
              </div>
            ) : (
              <div className="bg-gray-800 border border-gray-600 rounded-lg p-4">
                <div className="text-white text-sm font-medium mb-3">http://localhost:3001 wants to connect to a serial port</div>
                <div className="bg-gray-700 border border-gray-500 rounded p-3 mb-4">
                  <div className="space-y-2">
                    <div className="text-white text-sm cursor-pointer hover:bg-gray-600 p-2 rounded transition-colors">
                      COM5 (COM3)
                    </div>
                    <div className="text-white text-sm cursor-pointer hover:bg-gray-600 p-2 rounded transition-colors">
                      Bluetooth Peripheral Device (COM4)
                    </div>
                    <div className="text-white text-sm cursor-pointer hover:bg-gray-600 p-2 rounded transition-colors bg-blue-600">
                      USB Serial (COM5) - Paired
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-gray-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">?</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="px-4 py-2 bg-gray-600 text-white text-sm rounded hover:bg-gray-500 transition-colors">
                      Connect
                    </button>
                    <button className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-500 transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
                <div className="mt-3 text-gray-400 text-xs">
                  This is how ports will appear in your browser when you click "Show Real Port List"
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            {/* Show Real Port List Button */}
            <button
              onClick={handleRefresh}
              className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              Show Real Port List
            </button>

            {/* Debug Button - Always show */}
            <button
              onClick={handleDebugClick}
              className="w-full py-2 px-4 bg-yellow-500 hover:bg-yellow-600 text-white font-medium rounded-lg transition-colors"
            >
              Can't see any port? Debug Steps
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
