const usbUpload = async (code, portRef) => {
  const currentCode = code.trim();
  console.log(currentCode);
  if (!currentCode) {
    console.error("No code to upload");
    return;
  }
  if (!("serial" in navigator)) {
    console.error("Web Serial API is not supported in this browser.");
    return;
  }

  let port = portRef.current;
  let writer = null;

  try {
    // Request port if not already open
    if (!port || !port.readable || !port.writable) {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: 115200 });
      portRef.current = port;
    }

    if (port.writable.locked) {
      console.log("Port busy");
      return;
    }

    const encoder = new TextEncoderStream();
    const outputDone = encoder.readable.pipeTo(port.writable);
    writer = encoder.writable.getWriter();

    // FORCE STOP any currently running code - multiple interrupts to be absolutely sure
    console.log("🛑 Stopping any previous code execution...");
    await writer.write('\x03'); // Ctrl+C interrupt #1
    await new Promise(r => setTimeout(r, 100));
    await writer.write('\x03'); // Ctrl+C interrupt #2
    await new Promise(r => setTimeout(r, 100));
    await writer.write('\x03'); // Ctrl+C interrupt #3 (triple to force stop)
    await new Promise(r => setTimeout(r, 100));
    
    // Enter raw REPL mode
    console.log("📝 Entering raw REPL mode...");
    await writer.write('\x01'); // Ctrl+A raw REPL
    await new Promise(r => setTimeout(r, 150));

    // Clear file and start writing (this also helps stop previous code)
    await writer.write("f = open('serialExec.py', 'w')\r\n");

    // Write setup code
    const setupLines = [
      "from machine import Pin",
      "for i in [21,22,26,27,4,2,12,13,14,15,5,32,33,16,17,18]:",
      "    Pin(i, Pin.OUT).value(0)"
    ];
    for (const line of setupLines) {
      const sanitized = JSON.stringify(line + "\n");
      await writer.write(`f.write(${sanitized})\r\n`);
      await new Promise(r => setTimeout(r, 20));
    }

    // Write user code directly
    for (const line of currentCode.split("\n")) {
      const sanitized = JSON.stringify(line + "\n");
      await writer.write(`f.write(${sanitized})\r\n`);
      await new Promise(r => setTimeout(r, 20));
    }

    // Close the file
    await writer.write("f.close()\r\n");
    await new Promise(r => setTimeout(r, 50));

    // Clear any previous imports and execute the new code
    const execLines = [
      "import sys",
      "# Clear the module from cache to force reload",
      "if 'serialExec' in sys.modules:",
      "    del sys.modules['serialExec']",
      "# Import and execute the new code",
      "import serialExec"
    ];
    for (const line of execLines) {
      const sanitized = JSON.stringify(line + "\n");
      await writer.write(`exec(${sanitized})\r\n`);
      await new Promise(r => setTimeout(r, 30));
    }

    // Exit raw REPL and return to normal REPL
    await writer.write('\x04');
    await new Promise(r => setTimeout(r, 100));
    
    // Back to normal REPL
    await writer.write('\x02'); // Ctrl+B
    await new Promise(r => setTimeout(r, 50));

    await writer.close();
    await outputDone;

  } catch (error) {
    console.error("Error uploading code:", error);
  }
};

export { usbUpload };
