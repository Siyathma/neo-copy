'use client';

import { useState, useEffect, useRef } from 'react';

interface SerialConsoleProps {
  isConnected: boolean;
  connectionType: 'bluetooth' | 'serial' | 'none';
  portRef?: React.MutableRefObject<any>;
  readCharacteristicRef?: React.MutableRefObject<any>;
  writeCharacteristicRef?: React.MutableRefObject<any>;
  sidebarCollapsed?: boolean;
}

export default function SerialConsole({ 
  isConnected, 
  connectionType,
  portRef,
  readCharacteristicRef,
  writeCharacteristicRef,
  sidebarCollapsed = false
}: SerialConsoleProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [inputCommand, setInputCommand] = useState('');
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const readerRef = useRef<any>(null);
  const isReadingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (isExpanded && consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isExpanded]);

  // Listen to serial output from USB
  useEffect(() => {
    if (!isConnected || connectionType !== 'serial' || !portRef?.current) {
      return;
    }

    const startReading = async () => {
      if (isReadingRef.current) return;
      
      const port = portRef.current;
      if (!port || !port.readable || port.readable.locked) {
        console.log('[USB] Port not readable or locked');
        return;
      }

      try {
        isReadingRef.current = true;
        console.log('[USB] Starting serial reader...');
        
        const decoder = new TextDecoderStream();
        const inputDone = port.readable.pipeTo(decoder.writable);
        const reader = decoder.readable.getReader();
        readerRef.current = reader;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          
          if (value) {
            const lines = value.split('\n').filter((line: string) => line.trim());
            lines.forEach((line: string) => {
              console.log('[USB Serial]', line); // Debug: show in browser console
              setLogs(prev => [...prev.slice(-200), line]); // Keep last 200 lines
              
              // Check if line is a JSON error message
              try {
                const json = JSON.parse(line);
                if (json.type === 'error') {
                  // Dispatch error event to show popup
                  window.dispatchEvent(new CustomEvent('deviceCodeError', {
                    detail: {
                      message: json.message || 'Unknown error',
                      line: json.line,
                      details: json.details
                    }
                  }));
                }
              } catch (e) {
                // Not JSON, just regular log output
              }
            });
          }
        }
      } catch (error: any) {
        if (error.name === 'InvalidStateError') {
          console.log('[USB] Port locked - USB upload in progress');
        } else if (error.name !== 'NetworkError') {
          console.log('[USB] Serial read stopped:', error.message);
        }
      } finally {
        isReadingRef.current = false;
        console.log('[USB] Reader stopped');
      }
    };

    startReading();

    return () => {
      if (readerRef.current) {
        try {
          readerRef.current.cancel();
          readerRef.current = null;
        } catch (e) {
          // Ignore cleanup errors
        }
      }
      isReadingRef.current = false;
    };
  }, [isConnected, connectionType, portRef]);

  // Listen to serial output from Bluetooth via custom event
  useEffect(() => {
    console.log('[Console] useEffect running - connectionType:', connectionType, 'isConnected:', isConnected);
    
    if (!isConnected || connectionType !== 'bluetooth') {
      console.log('[Console] Not listening - not connected via Bluetooth');
      return;
    }
    
    console.log('[Console] Setting up serialOutput listener');

    const handleSerialOutput = (event: CustomEvent) => {
      const line = event.detail.line;
      console.log('[Console] Received serialOutput event:', line);
      
      if (!line) {
        console.log('[Console] Empty line, ignoring');
        return;
      }
      
      console.log('[Console] Adding to logs:', line);
      setLogs(prev => {
        const newLogs = [...prev.slice(-200), line];
        console.log('[Console] Total logs:', newLogs.length);
        return newLogs;
      });
      
      // Check if line is a JSON error message
      try {
        const json = JSON.parse(line);
        if (json.type === 'error') {
          // Dispatch error event to show popup
          window.dispatchEvent(new CustomEvent('deviceCodeError', {
            detail: {
              message: json.message || 'Unknown error',
              line: json.line,
              details: json.details
            }
          }));
        }
      } catch (e) {
        // Not JSON, just regular log output
      }
    };

    window.addEventListener('serialOutput' as any, handleSerialOutput);

    return () => {
      window.removeEventListener('serialOutput' as any, handleSerialOutput);
    };
  }, [isConnected, connectionType]);

  const clearConsole = () => {
    setLogs([]);
  };

  // Send command to device
  const sendCommand = async () => {
    if (!inputCommand.trim() || !isConnected) return;

    const command = inputCommand.trim();
    
    // Add command to logs with prompt
    setLogs(prev => [...prev.slice(-200), `>>> ${command}`]);
    
    try {
      if (connectionType === 'serial' && portRef?.current) {
        // Send via USB
        const port = portRef.current;
        if (port.writable && !port.writable.locked) {
          const encoder = new TextEncoderStream();
          const outputDone = encoder.readable.pipeTo(port.writable);
          const writer = encoder.writable.getWriter();
          
          await writer.write(`${command}\r\n`);
          await writer.close();
          await outputDone.catch(() => {}); // Ignore pipe errors
        }
      } else if (connectionType === 'bluetooth' && writeCharacteristicRef?.current) {
        // Send via Bluetooth as console command
        const encoder = new TextEncoder();
        const payload = JSON.stringify({
          mode: 'console',
          data: command
        });
        await writeCharacteristicRef.current.writeValue(encoder.encode(payload + '\n'));
      }
    } catch (error: any) {
      console.error('Failed to send command:', error);
      setLogs(prev => [...prev.slice(-200), `❌ Failed to send: ${error.message}`]);
    }

    setInputCommand('');
    inputRef.current?.focus();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendCommand();
    }
  };

  const getLogColor = (log: string) => {
    // User input commands
    if (log.startsWith('>>> ')) {
      return 'font-bold';
    }
    // Critical errors
    if (log.includes('[CRITICAL]')) {
      return 'font-bold';
    }
    // Errors
    if (log.includes('[ERROR]') || log.includes('Error') || log.includes('error')) {
      return '';
    }
    // Success
    if (log.includes('[SUCCESS]') || log.includes('[OK]') || log.includes('success') || log.includes('Success')) {
      return '';
    }
    // Warnings
    if (log.includes('[WARN]') || log.includes('Warning') || log.includes('warning')) {
      return '';
    }
    // Stop/halt
    if (log.includes('[STOP]') || log.includes('Stop')) {
      return '';
    }
    // Tips
    if (log.includes('[TIP]')) {
      return '';
    }
    // Upload/info
    if (log.includes('Upload') || log.includes('upload')) {
      return '';
    }
    // Section headers (lines with ===)
    if (log.includes('===')) {
      return 'font-bold';
    }
    return '';
  };

  const getLogStyle = (log: string): React.CSSProperties => {
    // User input commands
    if (log.startsWith('>>> ')) {
      return { color: '#00AEEF' };
    }
    // Critical errors
    if (log.includes('[CRITICAL]')) {
      return { color: '#FF4757' };
    }
    // Errors
    if (log.includes('[ERROR]') || log.includes('Error') || log.includes('error')) {
      return { color: '#FF6B81' };
    }
    // Success
    if (log.includes('[SUCCESS]') || log.includes('[OK]') || log.includes('success') || log.includes('Success')) {
      return { color: '#2ED573' };
    }
    // Warnings
    if (log.includes('[WARN]') || log.includes('Warning') || log.includes('warning')) {
      return { color: '#FFA502' };
    }
    // Stop/halt
    if (log.includes('[STOP]') || log.includes('Stop')) {
      return { color: '#FF6348' };
    }
    // Tips
    if (log.includes('[TIP]')) {
      return { color: '#70A1FF' };
    }
    // Upload/info
    if (log.includes('Upload') || log.includes('upload')) {
      return { color: '#5F27CD' };
    }
    // Section headers (lines with ===)
    if (log.includes('===')) {
      return { color: '#00AEEF' };
    }
    return { color: '#A0AEC0' };
  };

  return (
    <div 
      className={`fixed bottom-0 shadow-2xl transition-all duration-300 ease-in-out z-[100] ${
        isExpanded ? 'h-80' : 'h-11'
      }`}
      style={{ 
        left: sidebarCollapsed ? '80px' : '260px',
        right: 0,
        backgroundColor: '#181E2A',
        borderTop: '1px solid rgba(0, 174, 239, 0.2)'
      }}
    >
      {/* Header Bar */}
      <div 
        className="h-11 flex items-center justify-between px-5 cursor-pointer transition-all duration-200"
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          backgroundColor: isExpanded ? 'rgba(0, 174, 239, 0.05)' : 'transparent',
        }}
        onMouseEnter={(e) => {
          if (!isExpanded) {
            e.currentTarget.style.backgroundColor = 'rgba(0, 174, 239, 0.03)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isExpanded) {
            e.currentTarget.style.backgroundColor = 'transparent';
          }
        }}
      >
        <div className="flex items-center gap-3">
          {/* Terminal Icon */}
          <svg 
            className="w-4 h-4" 
            fill="none" 
            stroke="#00AEEF" 
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          
          <span className="text-sm font-medium" style={{ color: '#E0E6ED' }}>
            Console
          </span>
          
          <div className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-[#00AEEF] shadow-[0_0_8px_rgba(0,174,239,0.6)]' : 'bg-gray-600'}`} />
            <span className="text-xs" style={{ color: isConnected ? '#00AEEF' : '#6B7280' }}>
              {isConnected ? (connectionType === 'bluetooth' ? 'BLE' : 'USB') : 'Offline'}
            </span>
          </div>
          
          {logs.length > 0 && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(0, 174, 239, 0.1)' }}>
              <div className="w-1 h-1 rounded-full bg-[#00AEEF]" />
              <span className="text-xs font-medium text-[#00AEEF]">
                {logs.length}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isExpanded && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                clearConsole();
              }}
              className="px-3 py-1.5 text-xs font-medium rounded transition-all duration-200"
              style={{
                backgroundColor: 'rgba(0, 174, 239, 0.1)',
                color: '#00AEEF',
                border: '1px solid rgba(0, 174, 239, 0.2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(0, 174, 239, 0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(0, 174, 239, 0.1)';
              }}
            >
              Clear
            </button>
          )}
          <div 
            className="p-1.5 rounded transition-all duration-200"
            style={{
              backgroundColor: isExpanded ? 'rgba(0, 174, 239, 0.15)' : 'transparent'
            }}
          >
            <svg 
              className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
              fill="none" 
              stroke="#00AEEF" 
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Console Content */}
      {isExpanded && (
        <>
          <div 
            className="h-[calc(100%-6.75rem)] overflow-y-auto px-5 py-3"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.2)',
              borderTop: '1px solid rgba(0, 174, 239, 0.1)'
            }}
          >
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2">
                <svg 
                  className="w-10 h-10 opacity-30" 
                  fill="none" 
                  stroke="#00AEEF" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-sm" style={{ color: 'rgba(224, 230, 237, 0.4)' }}>
                  {isConnected 
                    ? 'Waiting for output...' 
                    : 'Connect device to view output'}
                </p>
              </div>
            ) : (
              <div className="font-mono text-xs leading-relaxed space-y-0.5">
                {logs.map((log, index) => (
                  <div 
                    key={index} 
                    className="px-2.5 py-1 rounded transition-colors duration-150"
                    style={{
                      backgroundColor: 'transparent'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(0, 174, 239, 0.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <span className="mr-3 opacity-30" style={{ color: '#00AEEF' }}>
                      {String(index + 1).padStart(3, '0')}
                    </span>
                    <span className={getLogColor(log)} style={getLogStyle(log)}>{log}</span>
                  </div>
                ))}
                <div ref={consoleEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div 
            className="h-14 px-5 py-2.5 flex items-center gap-3"
            style={{
              backgroundColor: '#181E2A',
              borderTop: '1px solid rgba(0, 174, 239, 0.1)'
            }}
          >
            <span className="font-mono text-sm font-bold" style={{ color: '#00AEEF' }}>
              {'>>>'}
            </span>
            <input
              ref={inputRef}
              type="text"
              value={inputCommand}
              onChange={(e) => setInputCommand(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={isConnected ? "Type command..." : "Connect device to send commands"}
              disabled={!isConnected}
              className="flex-1 font-mono text-sm px-3 py-2 rounded transition-all duration-200 focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.3)',
                color: '#E0E6ED',
                border: '1px solid rgba(0, 174, 239, 0.2)',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#00AEEF';
                e.target.style.backgroundColor = 'rgba(0, 174, 239, 0.05)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(0, 174, 239, 0.2)';
                e.target.style.backgroundColor = 'rgba(0, 0, 0, 0.3)';
              }}
            />
            <button
              onClick={sendCommand}
              disabled={!isConnected || !inputCommand.trim()}
              className="px-4 py-2 text-sm font-medium rounded transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                backgroundColor: '#00AEEF',
                color: '#181E2A',
              }}
              onMouseEnter={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.backgroundColor = '#00C4FF';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#00AEEF';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Send
            </button>
          </div>
        </>
      )}
    </div>
  );
}

