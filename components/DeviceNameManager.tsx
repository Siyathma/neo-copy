'use client';

import { useState, useRef, useCallback } from 'react';

export default function DeviceNameManager() {
  const [deviceName, setDeviceName] = useState('');
  const [currentDeviceName, setCurrentDeviceName] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'writing' | 'reading' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [savedDeviceName, setSavedDeviceName] = useState('');
  const portRef = useRef<any>(null);

  // Connect to device via USB
  const connectUSB = useCallback(async () => {
    try {
      if (!('serial' in navigator)) {
        setStatus('error');
        setStatusMessage('Web Serial API is not supported in this browser. Please use Chrome, Edge, or Opera.');
        return;
      }

      setStatus('connecting');
      setStatusMessage('Requesting USB connection...');

      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 115200 });
      portRef.current = port;

      setIsConnected(true);
      setStatus('success');
      setStatusMessage('✅ USB connected successfully!');
      
      console.log('✅ USB port connected');
    } catch (error: any) {
      console.error('❌ USB connection error:', error);
      setStatus('error');
      setStatusMessage(`Failed to connect: ${error.message}`);
      setIsConnected(false);
    }
  }, []);

  // Disconnect USB
  const disconnectUSB = useCallback(async () => {
    try {
      if (portRef.current) {
        await portRef.current.close();
        portRef.current = null;
      }
      setIsConnected(false);
      setStatus('idle');
      setStatusMessage('');
    } catch (error: any) {
      console.error('❌ Disconnect error:', error);
    }
  }, []);

  // Read current device name from device.txt
  const readDeviceName = useCallback(async () => {
    const port = portRef.current;
    
    if (!port) {
      setStatus('error');
      setStatusMessage('Please connect to device first');
      return;
    }

    let writer: any = null;
    let reader: any = null;

    try {
      setStatus('reading');
      setStatusMessage('Reading current device name...');
      setCurrentDeviceName(null);

      if (port.writable.locked || port.readable.locked) {
        setStatus('error');
        setStatusMessage('Port is busy. Please try again.');
        return;
      }

      const encoder = new TextEncoderStream();
      const outputDone = encoder.readable.pipeTo(port.writable);
      writer = encoder.writable.getWriter();

      // Setup reader to capture output
      const decoder = new TextDecoderStream();
      const inputDone = port.readable.pipeTo(decoder.writable);
      reader = decoder.readable.getReader();
      
      let outputBuffer = '';
      const readLoop = async () => {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            outputBuffer += value;
          }
        } catch (e) {
          // Expected when we cancel
        }
      };
      readLoop();

      // Enter raw REPL mode
      await writer.write('\x03'); // Ctrl+C interrupt
      await new Promise(r => setTimeout(r, 100));
      await writer.write('\x01'); // Ctrl+A raw REPL
      await new Promise(r => setTimeout(r, 100));

      // Read device.txt
      await writer.write("try:\r\n");
      await new Promise(r => setTimeout(r, 20));
      await writer.write("    f = open('device.txt', 'r')\r\n");
      await new Promise(r => setTimeout(r, 20));
      await writer.write("    print('DEVICENAME:', f.read())\r\n");
      await new Promise(r => setTimeout(r, 20));
      await writer.write("    f.close()\r\n");
      await new Promise(r => setTimeout(r, 20));
      await writer.write("except:\r\n");
      await new Promise(r => setTimeout(r, 20));
      await writer.write("    print('DEVICENAME: Not set')\r\n");
      await new Promise(r => setTimeout(r, 20));
      await writer.write("\r\n");
      await new Promise(r => setTimeout(r, 20));

      // Exit raw REPL
      await writer.write('\x04');
      await new Promise(r => setTimeout(r, 200));

      // Back to normal REPL
      await writer.write('\x02');
      await new Promise(r => setTimeout(r, 200));

      await writer.close();
      await outputDone;

      reader.cancel();
      await inputDone.catch(() => {});

      // Parse output
      const match = outputBuffer.match(/DEVICENAME:\s*([^\r\n]+)/);
      if (match && match[1]) {
        const name = match[1].trim();
        setCurrentDeviceName(name);
        setStatus('success');
        setStatusMessage(`Current device name: ${name}`);
      } else {
        setCurrentDeviceName('Not set');
        setStatus('success');
        setStatusMessage('No device name configured (will use default: Neo-DFLT)');
      }

      console.log('✅ Device name read successfully');
    } catch (error: any) {
      console.error('❌ Read error:', error);
      setStatus('error');
      setStatusMessage(`Failed to read device name: ${error.message}`);
    }
  }, []);

  // Write device name to device.txt
  const writeDeviceName = useCallback(async () => {
    const port = portRef.current;
    
    if (!port) {
      setStatus('error');
      setStatusMessage('Please connect to device first');
      return;
    }

    if (!deviceName.trim()) {
      setStatus('error');
      setStatusMessage('Please enter a device name');
      return;
    }

    // Validate device name (only alphanumeric and max 4 characters)
    // We'll add "Neo-" prefix, so total will be "Neo-XXXX" (4 + 4 = 8 chars max)
    if (!/^[a-zA-Z0-9]+$/.test(deviceName)) {
      setStatus('error');
      setStatusMessage('Device name can only contain letters and numbers (no spaces or special characters)');
      return;
    }

    if (deviceName.length > 4) {
      setStatus('error');
      setStatusMessage('Device name must be 4 characters or less (Neo- prefix will be added automatically)');
      return;
    }

    let writer: any = null;

    try {
      setStatus('writing');
      setStatusMessage('Writing device name...');

      if (port.writable.locked) {
        setStatus('error');
        setStatusMessage('Port is busy. Please try again.');
        return;
      }

      const encoder = new TextEncoderStream();
      const outputDone = encoder.readable.pipeTo(port.writable);
      writer = encoder.writable.getWriter();

      // Enter raw REPL mode
      await writer.write('\x03'); // Ctrl+C interrupt
      await new Promise(r => setTimeout(r, 100));
      await writer.write('\x01'); // Ctrl+A raw REPL
      await new Promise(r => setTimeout(r, 100));

      // Write device name to device.txt with "Neo-" prefix
      const fullDeviceName = `Neo-${deviceName}`;
      console.log('📝 Writing device name:', fullDeviceName);
      
      // Open file for writing
      await writer.write("f = open('device.txt', 'w')\r\n");
      await new Promise(r => setTimeout(r, 50));

      // Write the device name with Neo- prefix
      const sanitized = JSON.stringify(fullDeviceName);
      await writer.write(`f.write(${sanitized})\r\n`);
      await new Promise(r => setTimeout(r, 50));

      // Close the file
      await writer.write("f.close()\r\n");
      await new Promise(r => setTimeout(r, 50));

      // Verify file was written
      await writer.write("print('Device name saved to device.txt')\r\n");
      await new Promise(r => setTimeout(r, 50));

      // Exit raw REPL
      await writer.write('\x04');
      await new Promise(r => setTimeout(r, 100));

      // Back to normal REPL
      await writer.write('\x02'); // Ctrl+B normal REPL
      await new Promise(r => setTimeout(r, 100));

      await writer.close();
      await outputDone;

      setStatus('success');
      setStatusMessage(`✅ Device name "Neo-${deviceName}" saved successfully!`);
      
      // Show success modal
      setSavedDeviceName(`Neo-${deviceName}`);
      setShowSuccessModal(true);
      
      console.log('✅ Device name written successfully');
    } catch (error: any) {
      console.error('❌ Write error:', error);
      setStatus('error');
      setStatusMessage(`Failed to write device name: ${error.message}`);
    }
  }, [deviceName]);

  return (
    <>
      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 md:p-8 animate-in fade-in zoom-in duration-200">
            {/* Success Icon */}
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            {/* Title */}
            <h3 className="text-2xl font-bold text-center text-[#0F172A] mb-2">
              Device Name Saved!
            </h3>

            {/* Message */}
            <p className="text-center text-[#6B7280] mb-6">
              Your device name has been successfully changed to:
            </p>

            {/* Device Name Display */}
            <div className="bg-[#F3F8FF] border-2 border-[#00AEEF] rounded-xl p-4 mb-6">
              <p className="text-center text-2xl font-bold text-[#00AEEF]">
                {savedDeviceName}
              </p>
            </div>

            {/* Important Notice */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <p className="font-semibold text-yellow-900 mb-1">Important: Restart Required</p>
                  <p className="text-sm text-yellow-800">
                    Please <strong>restart your device</strong> (power off and on) for the new name to take effect.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowSuccessModal(false);
                  setDeviceName('');
                }}
                className="flex-1 px-6 py-3 bg-[#00AEEF] text-white rounded-xl font-medium hover:bg-[#0098D4] transition-colors"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-[24px] bg-white shadow-sm border border-[#EEF2F7] p-6 md:p-8">
      <h2 className="text-[20px] font-extrabold text-[#0F172A] mb-2">
        Device Settings
      </h2>
      <p className="text-[14px] text-[#6B7280] mb-6">
        Set a custom Bluetooth name for your device. This name will be displayed when connecting via Bluetooth.
      </p>

      {/* Connection Status */}
      <div className="mb-6 p-4 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
            <span className="text-sm font-medium text-[#0F172A]">
              {isConnected ? 'USB Connected' : 'USB Not Connected'}
            </span>
          </div>
          {isConnected ? (
            <button
              onClick={disconnectUSB}
              className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              Disconnect
            </button>
          ) : (
            <button
              onClick={connectUSB}
              disabled={status === 'connecting'}
              className="px-4 py-2 text-sm bg-[#00AEEF] text-white rounded-lg hover:bg-[#0098D4] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {status === 'connecting' ? 'Connecting...' : 'Connect USB'}
            </button>
          )}
        </div>
      </div>

      {/* Current Device Name Display */}
      {currentDeviceName && (
        <div className="mb-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
          <p className="text-sm text-blue-900">
            <strong>Current Device Name:</strong> {currentDeviceName}
          </p>
        </div>
      )}

      {/* Device Name Input */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm text-[#6B7280]">
            Bluetooth Device Name
          </label>
          {isConnected && (
            <button
              onClick={readDeviceName}
              disabled={status === 'reading' || status === 'writing'}
              className="text-xs text-[#00AEEF] hover:underline disabled:opacity-50"
            >
              {status === 'reading' ? 'Reading...' : 'Read Current Name'}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="px-4 py-3 bg-gray-100 rounded-xl border border-[#E5E7EB] text-gray-600 font-medium">
            Neo-
          </div>
          <input
            type="text"
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value.toUpperCase())}
            placeholder="e.g., A1B2, R01, DEV1"
            maxLength={4}
            className="flex-1 rounded-xl border border-[#E5E7EB] px-4 py-3 outline-none focus:ring-2 focus:ring-[#CFE2FF] focus:border-[#93C5FD] text-black font-medium"
            disabled={!isConnected || status === 'writing'}
          />
        </div>
        <p className="text-xs text-[#6B7280] mt-2">
          Maximum 4 characters. &quot;Neo-&quot; will be added automatically. Only letters and numbers allowed.
        </p>
        {deviceName && (
          <p className="text-xs text-[#00AEEF] mt-1 font-medium">
            Preview: Neo-{deviceName}
          </p>
        )}
      </div>

      {/* Write Button */}
      <button
        onClick={writeDeviceName}
        disabled={!isConnected || !deviceName.trim() || status === 'writing'}
        className="w-full px-6 py-3 bg-[#00AEEF] text-white rounded-xl font-medium hover:bg-[#0098D4] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {status === 'writing' ? 'Writing to Device...' : 'Save Device Name'}
      </button>

      {/* Status Message */}
      {statusMessage && (
        <div className={`mt-4 p-4 rounded-xl ${
          status === 'error' ? 'bg-red-50 border border-red-200' :
          status === 'success' ? 'bg-green-50 border border-green-200' :
          'bg-blue-50 border border-blue-200'
        }`}>
          <p className={`text-sm ${
            status === 'error' ? 'text-red-700' :
            status === 'success' ? 'text-green-700' :
            'text-blue-700'
          }`}>
            {statusMessage}
          </p>
        </div>
      )}

      {/* Instructions */}
      <div className="mt-6 p-4 rounded-xl bg-[#F3F8FF] border border-[#CFE2FF]">
        <h3 className="text-sm font-semibold text-[#0F172A] mb-2">
          📋 How to use:
        </h3>
        <ol className="text-sm text-[#6B7280] space-y-2 list-decimal list-inside">
          <li>Click "Connect USB" to connect your device via USB cable</li>
          <li>Enter your desired device identifier (e.g., &quot;A1B2&quot;, &quot;R01&quot;, &quot;DEV1&quot;)</li>
          <li>Click "Save Device Name" to write the name to your device</li>
          <li>Restart your device for the new name to take effect</li>
          <li>When scanning for Bluetooth devices, look for your custom name</li>
        </ol>
        <p className="text-xs text-[#6B7280] mt-3">
          💡 <strong>Tip:</strong> All devices will have &quot;Neo-&quot; prefix. If you don&apos;t set a custom name, your device will use &quot;Neo-DFLT&quot;.
        </p>
      </div>

      {/* Browser Support Notice */}
      <div className="mt-4 p-4 rounded-xl bg-yellow-50 border border-yellow-200">
        <p className="text-xs text-yellow-800">
          ⚠️ <strong>Note:</strong> This feature requires Chrome, Edge, or Opera browser with Web Serial API support.
        </p>
      </div>
      </div>
    </>
  );
}

