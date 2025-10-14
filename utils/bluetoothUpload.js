const bluetoothUpload = async (allCode, txChar) => {
  if (!txChar) throw new Error("Bluetooth characteristic not available");

  const encoder = new TextEncoder();
  const code = allCode.trim();

  console.log("📤 Starting BLE code upload...");
  
  // Send stop signal first to halt any running code
  console.log("🛑 Stopping previous code execution via BLE...");
  await txChar.writeValue(
    encoder.encode(JSON.stringify({ mode: "stop" }) + "\n")
  );
  await new Promise((r) => setTimeout(r, 150));

  // Start upload - this signals the firmware to prepare for new code
  console.log("📝 Starting new code upload...");
  await txChar.writeValue(
    encoder.encode(JSON.stringify({ mode: "start" }) + "\n")
  );
  await new Promise((r) => setTimeout(r, 150)); // Increased delay

  // Send setup code (GPIO reset)
  let lines = [
    `from machine import Pin\n`,
    `for i in [21,22,26,27,4,2,12,13,14,15,5,32,33,16,17,18]:\n`,
    `    Pin(i, Pin.OUT).value(0)\n`,
  ];

  for (const line of lines) {
    const payload = JSON.stringify({
      mode: "upload",
      type: "code",
      data: line,
    });
    await txChar.writeValue(encoder.encode(payload + "\n"));
    await new Promise((r) => setTimeout(r, 20)); // Add delay between lines
  }

  // Send user code line by line with delays
  lines = code.split("\n");
  for (const line of lines) {
    const payload = JSON.stringify({
      mode: "upload",
      type: "code",
      data: line,
    });
    await txChar.writeValue(encoder.encode(payload + "\n"));
    await new Promise((r) => setTimeout(r, 20)); // Add delay between lines
  }

  // End upload - this triggers code execution
  await txChar.writeValue(
    encoder.encode(JSON.stringify({ mode: "end" }) + "\n")
  );
  await new Promise((r) => setTimeout(r, 200)); // Increased delay for processing

  console.log("✅ BLE code upload complete");
};

export { bluetoothUpload };
