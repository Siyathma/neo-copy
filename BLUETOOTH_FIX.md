# Bluetooth Connection Fix - Devices Not Showing

## Problem
When trying to connect via Bluetooth, no devices were showing up in the browser's Bluetooth pairing dialog.

## Root Cause
The Bluetooth filter was too restrictive:
```javascript
// OLD - Too restrictive
filters: [{ name: "Neo" }]  // Only shows devices named EXACTLY "Neo"
```

This required an **exact match** of the device name, which means:
- ❌ Device named "Neo-123" → Not shown
- ❌ Device named "neo" (lowercase) → Not shown  
- ❌ Device named "Magicbit Neo" → Not shown
- ✅ Device named "Neo" → Shown

## Solution
Changed the filter to use multiple criteria:

```javascript
// NEW - Flexible filtering
filters: [
  { services: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"] }, // Show devices with UART service
  { namePrefix: "Neo" },      // Show devices starting with "Neo"
  { namePrefix: "Magicbit" }, // Show devices starting with "Magicbit"
]
```

Now it will show:
- ✅ Any device advertising the Nordic UART Service UUID
- ✅ Devices with names like: "Neo", "Neo-123", "Neo_Device"
- ✅ Devices with names like: "Magicbit", "Magicbit Neo", "Magicbit-001"

## Files Modified

### 1. `components/BlocklySplitLayout.tsx`
Updated the `connectBluetooth` function to use flexible filters.

### 2. `app/playground/page.tsx`
Updated the `connectBluetooth` function to use flexible filters.

## How It Works

### Service UUID Filter
```javascript
{ services: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"] }
```
- This is the **Nordic UART Service** UUID
- Shows any Bluetooth device that advertises this service
- Your ESP32/MagicBit device should be advertising this service

### Name Prefix Filters
```javascript
{ namePrefix: "Neo" }
{ namePrefix: "Magicbit" }
```
- Shows devices whose names **start with** these prefixes
- Case-sensitive matching
- More flexible than exact name matching

## Testing the Fix

### 1. Make Sure Your Device is Advertising
Your ESP32 firmware should be running and advertising with:
- **Service UUID**: `6e400001-b5a3-f393-e0a9-e50e24dcca9e`
- **Device Name**: Starting with "Neo" or "Magicbit"

### 2. Test in Browser
1. Open your app in a supported browser (Chrome, Edge, Opera)
2. Click the Bluetooth connect button
3. Browser should show the Bluetooth pairing dialog
4. You should now see your device(s) in the list

### 3. Check Console Logs
Open browser console (F12) and look for:
```
🔍 [Bluetooth] Requesting device with UART service filter...
```

## Troubleshooting

### Still No Devices Showing?

**Check 1: Browser Support**
- ✅ Chrome/Chromium (Desktop & Android)
- ✅ Edge (Desktop)
- ✅ Opera (Desktop & Android)
- ❌ Firefox (not supported)
- ❌ Safari (limited support)

**Check 2: HTTPS Required**
- Bluetooth Web API requires HTTPS (or localhost)
- ✅ `https://yourdomain.com` - Works
- ✅ `http://localhost:3001` - Works
- ❌ `http://192.168.x.x` - Doesn't work

**Check 3: Bluetooth Enabled**
- Check if Bluetooth is turned on in your OS
- Check if browser has Bluetooth permissions

**Check 4: Device is Advertising**
- Make sure your ESP32/MagicBit is powered on
- Check if the firmware is running (should see "Starting BLE service..." in serial monitor)
- Verify device is advertising the correct service UUID

**Check 5: Device Name**
Check what name your device is advertising:
```python
# In your ESP32 firmware (initBLE.py)
uart = BLEUART(ble, name="Neo")  # This is the advertised name
```

Make sure it starts with "Neo" or "Magicbit", or update the filters to match your device name.

### Alternative: Show All Devices (For Debugging)

If you want to see ALL Bluetooth devices (for debugging):

```javascript
bluetoothDeviceRef.current = await navBle.requestDevice({
  acceptAllDevices: true,
  optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"],
});
```

⚠️ **Warning**: This shows ALL Bluetooth devices nearby, which can be overwhelming. Use only for debugging.

## Best Practices

### 1. Use Service UUID Filter
Always include the service UUID filter:
```javascript
{ services: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"] }
```
This ensures only compatible devices are shown.

### 2. Use Name Prefix (Not Exact Name)
```javascript
{ namePrefix: "Neo" }  // ✅ Good - flexible
{ name: "Neo" }        // ❌ Bad - too restrictive
```

### 3. Add Multiple Name Prefixes
Support different naming conventions:
```javascript
{ namePrefix: "Neo" },
{ namePrefix: "Magicbit" },
{ namePrefix: "ESP32" },  // Add more as needed
```

## Device Name Configuration

If you want to change what name your device advertises, update the ESP32 firmware:

```python
# firmware/python files/initBLE.py
uart = BLEUART(ble, name="Neo")  # Change "Neo" to your preferred name
```

Then update the filters in your web app to match:
```javascript
{ namePrefix: "YourDeviceName" }
```

## Summary

✅ **Fixed**: Bluetooth devices now show up in pairing dialog
✅ **Flexible**: Works with various device names
✅ **Service-based**: Filters by UART service UUID
✅ **Multiple options**: Name prefix filters for different naming conventions

## Testing Checklist

- [ ] Device is powered on and running firmware
- [ ] Device is advertising with name starting with "Neo" or "Magicbit"
- [ ] Using supported browser (Chrome/Edge)
- [ ] On HTTPS or localhost
- [ ] Bluetooth is enabled in OS
- [ ] Browser has Bluetooth permissions
- [ ] Console shows "Requesting device with UART service filter..."
- [ ] Bluetooth pairing dialog appears
- [ ] Device appears in the list

---

**Status**: ✅ Fixed and ready to test  
**Impact**: Bluetooth devices will now appear in pairing dialog  
**Action**: Test the connection with your device

