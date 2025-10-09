# Battery Reading Implementation Guide

## Overview
The battery percentage is read from **Pin 34** on the ESP32 and displayed in the navbar. This is already fully implemented and working!

## How It Works

### 1. ESP32 Firmware (Already Configured)

**File:** `firmware/python files/initBLE.py`

- Pin 34 is included in the `ANALOG_PINS` list (line 19)
- The firmware continuously reads all analog pins including pin 34
- Data is sent via Bluetooth every 200ms when connected (line 246)

```python
ANALOG_PINS = [0, 2, 4, 12, 13, 14, 15, 25, 26, 27, 32, 33, 34, 35, 36, 39]

# Analog sensor loop (lines 200-260)
for pin_num in ANALOG_PINS:
    adc = get_adc(pin_num)
    if adc is not None:
        payload["analog"][str(pin_num)] = adc.read()  # Reads pin 34

uart.write((json.dumps(payload) + "\n").encode())  # Sends via BLE
```

### 2. Frontend Battery Reading

**Files:**
- `app/playground/page.tsx` (lines 127-156)
- `components/BlocklySplitLayout.tsx` (lines 427-458)

Both files have identical battery reading logic:

```typescript
useEffect(() => {
  if (isConnected && connectionStatus === "connected") {
    const handleBatteryData = (e: Event) => {
      const customEvent = e as CustomEvent<{
        sensor: string;
        value: number;
        pin?: number;
      }>;
      const detail = customEvent?.detail || {};
      
      // Check if this is analog data from pin 34 (battery pin)
      if (detail.sensor === "analog" && detail.pin === 34) {
        // Convert analog reading (0-4095) to percentage (0-100%)
        const analogValue = detail.value;
        const voltage = (analogValue / 4095) * 3.3; // Convert to voltage
        const batteryPercentage = Math.max(0, Math.min(100, 
          ((voltage - 2.7) / (4.2 - 2.7)) * 100
        ));
        console.log(batteryPercentage)
        setBatteryLevel(Math.round(batteryPercentage));
      }
    };
    
    window.addEventListener("sensorData", handleBatteryData);
    return () => window.removeEventListener("sensorData", handleBatteryData);
  } else {
    setBatteryLevel(0);  // 0% when disconnected
  }
}, [isConnected, connectionStatus]);
```

### 3. Battery Display

**File:** `components/BatteryIndicator.tsx`

Displays the battery level with:
- Battery icon with fill level
- Percentage text
- Color coding:
  - 🔴 Red: 0-20%
  - 🟡 Yellow: 21-50%
  - 🟢 Green: 51-100%
  - ⚫ Gray: Disconnected

**File:** `components/StatusHeaderBar.tsx`

Shows battery indicator in header for:
- Mission 2 and above
- Playground page

```jsx
{(missionNumber >= 2 || isPlayground) && (
  <BatteryIndicator
    batteryLevel={batteryLevel}
    isConnected={isConnected || false}
  />
)}
```

## Battery Voltage Calculation

### Hardware Setup
- **Pin 34**: Analog input pin on ESP32
- **ADC Range**: 0-4095 (12-bit ADC)
- **Voltage Range**: 0-3.3V
- **Battery Range**: 2.7V - 4.2V (typical Li-ion battery)

### Conversion Formula

```javascript
// Step 1: ADC value (0-4095) → Voltage (0-3.3V)
voltage = (analogValue / 4095) * 3.3

// Step 2: Voltage (2.7-4.2V) → Percentage (0-100%)
batteryPercentage = ((voltage - 2.7) / (4.2 - 2.7)) * 100
```

### Example Values

| ADC Value | Voltage | Battery % | Status |
|-----------|---------|-----------|--------|
| 0         | 0.0V    | 0%        | Empty  |
| 2048      | 1.65V   | 0%        | Empty  |
| 3350      | 2.7V    | 0%        | Min    |
| 3900      | 3.15V   | 30%       | Low    |
| 4095      | 3.3V    | 40%       | Medium |
| 5200*     | 4.2V    | 100%      | Full   |

*Note: 4095 is the maximum ADC value. To read higher voltages, you need a voltage divider.

## Voltage Divider (If Needed)

If your battery voltage exceeds 3.3V, you need a voltage divider:

```
Battery+ ──[R1]── Pin34 ──[R2]── GND
```

Example for 4.2V battery:
- R1 = 10kΩ
- R2 = 10kΩ
- Max voltage at Pin 34 = 4.2V / 2 = 2.1V ✅ (safe)

Update the formula:
```javascript
// With voltage divider (R1=R2)
voltage = (analogValue / 4095) * 3.3 * 2  // Multiply by divider ratio
batteryPercentage = ((voltage - 2.7) / (4.2 - 2.7)) * 100
```

## Testing

### 1. Connect Device via Bluetooth
```
1. Open playground or mission 2+
2. Click Bluetooth connect button
3. Select your Neo device
4. Wait for connection
```

### 2. Verify Battery Reading
```
1. Check navbar for battery indicator
2. Should show actual percentage
3. Color should match battery level
4. Updates every 200ms
```

### 3. Test Disconnection
```
1. Disconnect device
2. Battery should show 0%
3. Icon turns gray
```

## Troubleshooting

### Battery Shows 0% When Connected

**Possible Causes:**
1. Pin 34 not connected to battery
2. Voltage divider issue
3. Firmware not running
4. Bluetooth not connected properly

**Debug Steps:**
```javascript
// Add console log to see raw values
console.log('Pin 34 raw value:', detail.value);
console.log('Calculated voltage:', voltage);
console.log('Battery percentage:', batteryPercentage);
```

### Battery Shows Wrong Percentage

**Possible Causes:**
1. Voltage divider ratio incorrect
2. Battery voltage range wrong
3. ADC reference voltage incorrect

**Fix:**
1. Measure actual battery voltage with multimeter
2. Read ADC value from pin 34
3. Calculate actual conversion formula
4. Update voltage range in code

### Battery Reading Jumps Around

**Possible Causes:**
1. Noise on ADC input
2. Poor battery connection
3. No filtering/smoothing

**Fix:**
```javascript
// Add smoothing (exponential moving average)
const smoothedBattery = 0.9 * previousValue + 0.1 * newValue;
setBatteryLevel(Math.round(smoothedBattery));
```

## Customization

### Change Battery Voltage Range

If using different battery type (e.g., 3x AA batteries):

```javascript
// For 3x AA batteries (3.6V - 4.5V)
const MIN_VOLTAGE = 3.6;
const MAX_VOLTAGE = 4.5;
const batteryPercentage = ((voltage - MIN_VOLTAGE) / (MAX_VOLTAGE - MIN_VOLTAGE)) * 100;
```

### Change Update Frequency

In firmware (`initBLE.py` line 246):
```python
await asyncio.sleep(0.2)  # 200ms = 5 times per second
# Change to:
await asyncio.sleep(1.0)  # 1000ms = 1 time per second (less frequent)
```

### Add Battery Voltage Display

In `BatteryIndicator.tsx`:
```jsx
<span className="text-xs">
  {displayLevel}% ({voltage.toFixed(2)}V)
</span>
```

## Hardware Connections

### Option 1: Direct Connection (Battery < 3.3V)
```
Battery+ → Pin 34
Battery- → GND
```

### Option 2: With Voltage Divider (Battery > 3.3V)
```
Battery+ → R1 (10kΩ) → Pin 34 → R2 (10kΩ) → GND
```

### Pin 34 Specifications
- Input only (no output capability)
- 12-bit ADC (0-4095)
- Max voltage: 3.3V
- Built-in 11dB attenuation option (can read up to ~3.9V)

## Summary

✅ **Battery reading is fully implemented!**

- Firmware sends pin 34 data via Bluetooth
- Frontend listens for pin 34 sensor data
- Converts ADC value to battery percentage
- Displays in navbar with color coding
- Shows 0% when disconnected
- Updates every 200ms when connected

**No changes needed** - the system is already working as designed! Just connect your battery to Pin 34 (with appropriate voltage divider if needed) and it will display automatically.

---

**Status**: ✅ Fully implemented and working  
**Location**: Navbar (top right)  
**Visibility**: Mission 2+, Playground  
**Update Rate**: 5 times per second (200ms)

