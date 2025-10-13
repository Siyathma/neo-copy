# Bluetooth Device Not Showing - Troubleshooting

## Problem
When trying to connect to BLE device, no devices appear in the browser's Bluetooth pairing dialog.

## Current Configuration

The Bluetooth filter is set to show devices with names starting with:
- "Neo"
- "Magicbit"
- "ESP32"

```typescript
filters: [
  { namePrefix: "Neo" },
  { namePrefix: "Magicbit" },
  { namePrefix: "ESP32" },
]
```

## Troubleshooting Steps

### Step 1: Check Device Name

**What name is your device advertising?**

Check your ESP32 firmware:
```python
# firmware/python files/initBLE.py
uart = BLEUART(ble, name="Neo")  # ← This is the advertised name
```

**Common Names:**
- "Neo"
- "Magicbit"
- "ESP32"
- "MagicbitNeo"

**If your device has a different name**, you need to either:
1. Change the firmware to use "Neo" or "Magicbit"
2. OR add your device name to the filter

### Step 2: Check Browser Support

**Supported Browsers:**
- ✅ Chrome (Desktop & Android)
- ✅ Edge (Desktop)
- ✅ Opera (Desktop & Android)
- ❌ Firefox (not supported)
- ❌ Safari (limited/no support)
- ❌ iOS browsers (not supported)

**Check your browser:**
```javascript
// In console
console.log('Bluetooth supported:', 'bluetooth' in navigator);
```

### Step 3: Check HTTPS Requirement

Web Bluetooth API requires:
- ✅ `https://` (secure connection)
- ✅ `http://localhost` or `http://127.0.0.1` (local development)
- ❌ `http://` on other domains

**On neo.magicbit.cc:**
- Must be `https://neo.magicbit.cc` ✅

### Step 4: Check Bluetooth is Enabled

**On your computer:**
- Windows: Settings → Bluetooth & devices → Bluetooth (ON)
- Mac: System Preferences → Bluetooth (ON)
- Android: Settings → Bluetooth (ON)

**On your ESP32:**
- Device powered on
- Firmware running (check serial monitor)
- BLE advertising started

### Step 5: Check Device is Advertising

**Connect ESP32 to serial monitor and look for:**
```
Starting BLE service...
BLE service ready
Analog pins: [0, 2, 4, ...]
Streaming analog sensor data when connected
```

If you don't see this, the firmware isn't running properly.

### Step 6: Check Browser Permissions

**Chrome:**
1. Click lock icon in address bar
2. Site settings
3. Check "Bluetooth" permission
4. Should be "Ask" or "Allow" (not "Block")

### Step 7: Try Different Filter

If devices still don't show, try using `acceptAllDevices`:

**Temporary debug version:**
```typescript
// ONLY FOR DEBUGGING - Shows ALL Bluetooth devices
bluetoothDeviceRef.current = await navBle.requestDevice({
  acceptAllDevices: true,
  optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"],
});
```

**If this shows devices:**
→ Your device name doesn't match the filters
→ Check what name appears and add it to filters

**If this doesn't show devices:**
→ Bluetooth issue with browser/OS
→ Device not advertising
→ Device out of range

## Common Issues

### Issue 1: Device Name Mismatch

**Your device advertises as:** "MagicbitNeo_123"  
**Filter looks for:** "Neo" or "Magicbit"  

**Fix:** Device name starts with "Magicbit" so it should match! If not:
- Check exact device name in serial monitor
- Ensure no extra spaces
- Name is case-sensitive

### Issue 2: Service UUID Not Advertising

Some ESP32 BLE libraries don't advertise the service UUID properly.

**Fix:** Use name-based filtering (already implemented) instead of service-based.

### Issue 3: Device Already Paired

If device was paired before:
- Windows might not show it in the dialog
- Need to unpair first

**Fix:**
1. Windows Settings → Bluetooth & devices
2. Find "Neo" device
3. Remove/Unpair
4. Try scanning again

### Issue 4: Multiple Bluetooth Adapters

If computer has multiple Bluetooth adapters:
- Browser might use wrong one
- Device connected to different adapter

**Fix:**
- Disable extra Bluetooth adapters
- Keep only one active

### Issue 5: Browser Cache

Sometimes browser caches Bluetooth permissions.

**Fix:**
1. Clear browser cache
2. Reset Bluetooth permissions
3. Restart browser

## Debug Commands

### Check Bluetooth API:
```javascript
// In browser console
console.log('Bluetooth API:', navigator.bluetooth);
console.log('Bluetooth supported:', 'bluetooth' in navigator);
```

### List Paired Devices:
```javascript
// Get previously paired devices
const devices = await navigator.bluetooth.getDevices();
console.log('Paired devices:', devices);
```

### Test Request Device:
```javascript
// Try to request a device
try {
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"]
  });
  console.log('Found device:', device.name);
} catch (err) {
  console.error('Error:', err);
}
```

## Your ESP32 Firmware

**Check the BLE name in firmware:**
```python
# firmware/python files/initBLE.py
# Line 198:
uart = BLEUART(ble, name="Neo")
```

**Make sure it's one of:**
- "Neo"
- "Magicbit"
- "ESP32"

Or starts with one of these prefixes.

## Alternative: Use acceptAllDevices

If you want to see ALL Bluetooth devices for debugging:

**Update both files:**
```typescript
// app/playground/page.tsx and components/BlocklySplitLayout.tsx
bluetoothDeviceRef.current = await navBle.requestDevice({
  acceptAllDevices: true,
  optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"],
});
```

⚠️ **Warning:** This shows EVERY Bluetooth device nearby (phones, headphones, etc.)

## Summary

✅ **Filters configured:** Neo, Magicbit, ESP32  
✅ **Service UUID:** Nordic UART included  
✅ **Console logging:** Shows what's happening  

**Most likely issues:**
1. Device name doesn't match filters
2. Device not advertising/powered off
3. Browser doesn't support Bluetooth
4. Wrong browser (Firefox, iOS)
5. Not on HTTPS (on non-localhost)

**Check:**
1. What browser are you using?
2. What name does your device advertise?
3. Is device powered on and firmware running?
4. Are you on https://neo.magicbit.cc?

**Test:** Try `acceptAllDevices: true` to see if device appears at all.

---

**Files Already Fixed:**
- ✅ `app/playground/page.tsx`
- ✅ `components/BlocklySplitLayout.tsx`

**The code is correct - this is likely a hardware/browser/name issue!**

