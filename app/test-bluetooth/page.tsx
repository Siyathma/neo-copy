'use client';

import { useState } from 'react';

export default function BluetoothTest() {
  const [log, setLog] = useState<string[]>([]);
  const [devices, setDevices] = useState<any[]>([]);

  const addLog = (message: string) => {
    console.log(message);
    setLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testAcceptAll = async () => {
    try {
      addLog('🔍 Testing with acceptAllDevices (will show ALL Bluetooth devices)...');
      
      const navBle = (navigator as any).bluetooth;
      
      if (!navBle) {
        addLog('❌ Web Bluetooth API not supported in this browser');
        return;
      }

      const device = await navBle.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"],
      });

      addLog(`✅ Selected device: ${device.name || 'Unknown'} (ID: ${device.id})`);
      setDevices(prev => [...prev, { name: device.name, id: device.id }]);
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
    }
  };

  const testNeoPrefix = async () => {
    try {
      addLog('🔍 Testing with service UUID filter (current method)...');
      
      const navBle = (navigator as any).bluetooth;
      
      if (!navBle) {
        addLog('❌ Web Bluetooth API not supported in this browser');
        return;
      }

      addLog('Looking for devices with Nordic UART Service...');
      const device = await navBle.requestDevice({
        filters: [
          { services: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"] },
        ],
      });

      addLog(`✅ Selected device: ${device.name || 'Unnamed Device'} (ID: ${device.id})`);
      setDevices(prev => [...prev, { name: device.name, id: device.id }]);
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
    }
  };

  const testService = async () => {
    try {
      addLog('🔍 Testing with service UUID only...');
      
      const navBle = (navigator as any).bluetooth;
      
      if (!navBle) {
        addLog('❌ Web Bluetooth API not supported in this browser');
        return;
      }

      const device = await navBle.requestDevice({
        filters: [
          { services: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"] },
        ],
      });

      addLog(`✅ Selected device: ${device.name || 'Unknown'} (ID: ${device.id})`);
      setDevices(prev => [...prev, { name: device.name, id: device.id }]);
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`);
    }
  };

  const clearLog = () => {
    setLog([]);
    setDevices([]);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Bluetooth Connection Test</h1>
        
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Different Scanning Methods</h2>
          
          <div className="space-y-3">
            <button
              onClick={testAcceptAll}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              Test 1: Show ALL Devices (Accept All - Debug Only)
            </button>
            <p className="text-xs text-gray-500 -mt-2 px-2">
              ⚠️ This shows ALL Bluetooth devices including phones, speakers, etc. Many will show as &quot;Unknown&quot;. Use Test 2 for actual device scanning.
            </p>
            
            <button
              onClick={testNeoPrefix}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              Test 2: Show Compatible Devices Only (Recommended)
            </button>
            <p className="text-xs text-gray-500 -mt-2 px-2">
              ✅ This is what the main app uses - only shows devices with Nordic UART Service
            </p>
            
            <button
              onClick={testService}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              Test 3: Show Devices with UART Service (Service Filter)
            </button>

            <button
              onClick={clearLog}
              className="w-full bg-gray-500 hover:bg-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              Clear Log
            </button>
          </div>
        </div>

        {devices.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Discovered Devices</h2>
            <div className="space-y-2">
              {devices.map((device, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded border">
                  <div className="font-medium">{device.name || 'Unnamed Device'}</div>
                  <div className="text-sm text-gray-600">ID: {device.id}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Console Log</h2>
          <div className="bg-gray-900 text-green-400 p-4 rounded font-mono text-sm h-96 overflow-y-auto">
            {log.length === 0 ? (
              <div className="text-gray-500">Click a test button above to start...</div>
            ) : (
              log.map((entry, idx) => (
                <div key={idx} className="mb-1">{entry}</div>
              ))
            )}
          </div>
        </div>

        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h3 className="font-semibold text-yellow-900 mb-2">⚠️ Requirements:</h3>
          <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
            <li>Must use HTTPS or localhost</li>
            <li>Bluetooth must be enabled on your computer</li>
            <li>Your device must be powered on and advertising</li>
            <li>Only works in Chrome, Edge, or Opera browsers</li>
          </ul>
        </div>
      </div>
    </div>
  );
}




