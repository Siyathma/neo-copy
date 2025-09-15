let activeReader = null;
let abortController = null;

export const startSerialLogger = async (portRef, options = {}) => {
  const { baudRate = 115200, onData } = options;
  if (!('serial' in navigator)) {
    console.error('Web Serial API is not supported in this browser.');
    return;
  }

  try {
    let port = portRef?.current;
    if (!port) {
      port = await navigator.serial.requestPort();
      if (portRef) portRef.current = port;
    }

    if (!port.readable || !port.writable) {
      await port.open({ baudRate });
    }

    if (activeReader) {
      try { await activeReader.cancel(); } catch {}
    }
    abortController = new AbortController();

    const textDecoder = new TextDecoderStream();
    const readableStreamClosed = port.readable.pipeTo(textDecoder.writable, { signal: abortController.signal }).catch(() => {});
    const reader = textDecoder.readable.getReader();
    activeReader = reader;

    console.log('[SerialLogger] Started listening to serial output...');
    (async () => {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) {
            if (onData) onData(value);
            console.log(value);
          }
        }
      } catch (e) {
        if (abortController?.signal?.aborted) {
          console.log('[SerialLogger] Stopped.');
        } else {
          console.error('[SerialLogger] Error while reading:', e);
        }
      } finally {
        try { reader.releaseLock(); } catch {}
        try { await readableStreamClosed; } catch {}
        activeReader = null;
      }
    })();
  } catch (error) {
    console.error('[SerialLogger] Failed to start:', error);
  }
};

export const stopSerialLogger = async () => {
  try {
    if (abortController) abortController.abort();
    if (activeReader) {
      try { await activeReader.cancel(); } catch {}
      try { activeReader.releaseLock(); } catch {}
      activeReader = null;
    }
  } catch (e) {
    console.error('[SerialLogger] Failed to stop:', e);
  }
};

// Optional: expose simple global controls for quick manual testing
if (typeof window !== 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window;
  w.serialLogger = {
    start: startSerialLogger,
    stop: stopSerialLogger,
  };
}


