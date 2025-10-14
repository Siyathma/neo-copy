import uasyncio as asyncio
from ble_uart_peripheral import BLEUART
import machine
import json
import re
import gc
import sys
from machine import Pin, ADC
import time
import bluetooth
import random
import io

# Global UART reference for print redirection
global_uart = None

# Custom print function that sends to both USB and BLE
def ble_print(*args, **kwargs):
    """Print that sends output to both USB serial and BLE UART"""
    # Convert to string
    message = ' '.join(str(arg) for arg in args)
    end = kwargs.get('end', '\n')
    full_message = message + end
    
    # Send to USB serial (for Thonny)
    print(message, end=end)
    
    # Send to BLE if connected
    if global_uart and hasattr(global_uart, '_connections') and len(global_uart._connections) > 0:
        try:
            global_uart.write(full_message.encode())
        except:
            pass

# GPIO pins that can be reset
GPIO_PINS = [0, 2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33]

# Global task reference
main_task = None

# Pin definitions - only analog input pins
ANALOG_PINS = [0, 2, 4,  12, 13, 14, 15, 25, 26, 27, 32, 33, 34, 35, 36, 39]
writing_code = False
code = ""
ULTRASOUND_PIN = Pin(26, Pin.OUT)  # single pin

def read_ultrasound():
    try:
        # Send trigger pulse
        ULTRASOUND_PIN.init(Pin.OUT)
        ULTRASOUND_PIN.value(0)
        time.sleep_us(2)
        ULTRASOUND_PIN.value(1)
        time.sleep_us(10)
        ULTRASOUND_PIN.value(0)

        # Switch to input to read echo
        ULTRASOUND_PIN.init(Pin.IN)
        duration = machine.time_pulse_us(ULTRASOUND_PIN, 1, 30000)  # max 30ms
        distance_cm = (duration / 2) / 29.1
        return round(distance_cm, 2)
    except OSError as e:
        print(f"[ERROR] Ultrasound Pin Error: {e}")
        print(f"Check if pin {ULTRASOUND_PIN} is available and properly connected")
        return None
    except Exception as e:
        print(f"[ERROR] Ultrasound Read Error ({type(e).__name__}): {e}")
        print(f"Error details: {str(e)}")
        return None
 
    
def reset_gpio_pins():
    """Reset all GPIO pins to low state"""
    for pin_num in GPIO_PINS:
        try:
            Pin(pin_num, Pin.OUT).value(0)
        except Exception as e:
            print(f"[WARN] Pin {pin_num} reset failed: {type(e).__name__}: {e}")

def clear_modules():
    """Clear main and keyboardhandler modules from cache"""
    for mod in ["main", "keyboardhandler"]:
        if mod in sys.modules:
            del sys.modules[mod]

async def reload_user_code(uart=None):
    """Reload and restart user code modules WITHOUT disconnecting BLE"""
    global main_task, global_uart
    
    ble_print("=" * 40)
    ble_print("RELOADING USER CODE")
    ble_print("=" * 40)

    # Cancel existing main task FIRST
    if main_task and not main_task.done():
        ble_print("Stopping previous code...")
        main_task.cancel()
        try:
            await main_task
        except asyncio.CancelledError:
            ble_print("Previous code stopped")
        await asyncio.sleep(0.1)  # Small delay to ensure cleanup
    
    # Reset GPIO pins to clean state
    ble_print("Resetting GPIO pins...")
    reset_gpio_pins()
    
    # Clear module cache to force reload
    ble_print("Clearing module cache...")
    clear_modules()
    
    # Force garbage collection to free memory before importing
    ble_print("Cleaning up memory...")
    gc.collect()
    
    # Small delay before importing new code
    await asyncio.sleep(0.1)
    
    # Import fresh modules and start new task with detailed error tracking
    try:
        ble_print("Loading new code...")
        
        # Import main module with error handling
        try:
            import main
            ble_print("Main module loaded successfully")
        except Exception as e:
            error_msg = f"Failed to load main module: {type(e).__name__}: {e}"
            ble_print(f"[ERROR] {error_msg}")
            if uart:
                error_response = json.dumps({
                    "type": "error",
                    "message": error_msg,
                    "details": "Error loading main.py"
                })
                uart.write((error_response + "\n").encode())
            return False
        
        # Import keyboardhandler module with error handling
        try:
            import keyboardhandler
            ble_print("Keyboard handler loaded successfully")
        except Exception as e:
            error_msg = f"Failed to load keyboardhandler: {type(e).__name__}: {e}"
            ble_print(f"[ERROR] {error_msg}")
            if uart:
                error_response = json.dumps({
                    "type": "error",
                    "message": error_msg,
                    "details": "Error loading keyboardhandler.py"
                })
                uart.write((error_response + "\n").encode())
            return False
        
        ble_print("Starting new code execution...")
        
        # Wrap the main task to catch runtime errors
        async def wrapped_main_loop():
            try:
                await main.mainLoop()
                ble_print("User code completed")
            except asyncio.CancelledError:
                ble_print("User code cancelled")
                raise  # Re-raise to allow proper cancellation
            except Exception as e:
                error_msg = f"[ERROR] Runtime Error in main.mainLoop(): {type(e).__name__}: {e}"
                ble_print(error_msg)
                ble_print(f"Error details: {str(e)}")
                if uart:
                    try:
                        error_response = json.dumps({
                            "type": "error",
                            "message": f"{type(e).__name__}: {str(e)}",
                            "details": "Runtime error during code execution"
                        })
                        uart.write((error_response + "\n").encode())
                    except:
                        pass
                # Don't crash the whole system, just stop this task
                reset_gpio_pins()
        
        # Create task but don't await it - let it run in background
        main_task = asyncio.create_task(wrapped_main_loop())
        
        # Small delay to let the task start
        await asyncio.sleep(0.05)
        
        # Clean up memory
        gc.collect()
        
        ble_print("=" * 40)
        ble_print("[SUCCESS] USER CODE LOADED & RUNNING")
        ble_print("=" * 40)
        return True
    except SyntaxError as e:
        error_msg = f"Syntax Error on line {e.lineno}: {e.msg}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print(f"File: {e.filename if hasattr(e, 'filename') else 'unknown'}")
        ble_print(f"Text: {e.text if hasattr(e, 'text') else 'N/A'}")
        if uart:
            error_response = json.dumps({
                "type": "error",
                "message": f"Syntax Error (line {e.lineno}): {e.msg}",
                "line": e.lineno,
                "details": e.text if hasattr(e, 'text') else str(e)
            })
            uart.write((error_response + "\n").encode())
        return False
    except ImportError as e:
        error_msg = f"Import Error: {e}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print("Make sure all required modules are available")
        if uart:
            error_response = json.dumps({
                "type": "error", 
                "message": f"Import Error: {str(e)}",
                "details": "Module or function not found"
            })
            uart.write((error_response + "\n").encode())
        return False
    except NameError as e:
        error_msg = f"Name Error: {e}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print("Variable or function not defined")
        if uart:
            error_response = json.dumps({
                "type": "error",
                "message": f"Name Error: {str(e)}",
                "details": "Undefined variable or function"
            })
            uart.write((error_response + "\n").encode())
        return False
    except Exception as e:
        error_msg = f"Error: {type(e).__name__}: {e}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print(f"Error type: {type(e).__name__}")
        if uart:
            error_response = json.dumps({
                "type": "error", 
                "message": f"{type(e).__name__}: {str(e)}",
                "details": f"Unexpected error during code load"
            })
            uart.write((error_response + "\n").encode())
        return False
    


def process_code_upload(code_buffer):
    """Process uploaded code and save to files"""
    try:
        # Split main code and event handlers
        parts = code_buffer.split("#Event Handlers")
        main_code = parts[0] if parts else ""
        handler_code = "".join(parts[1:]) if len(parts) > 1 else ""
        
        # Process main.py
        with open('main.py', 'w') as f:
            main_code = "import uasyncio as asyncio\n" + main_code
            lines = main_code.splitlines()
            converted = []
            
            for line in lines:
                # Convert time.sleep to asyncio.sleep
               if re.match(r'^\s*while\s+True\s*:', line):
                    converted.append("    " + line)               # indent once inside async def
                    converted.append("      await asyncio.sleep(0)")  # properly nested sleep
               else:
                    converted.append("    " + line)     
            
            final_code = "async def mainLoop():\n" + "\n".join(converted) + "\n"
            # Don't print entire code - too large for BLE buffer
            ble_print(f"Generated main.py ({len(final_code)} bytes)")
            f.write(final_code)
        
        with open('keyboardhandler.py', 'w') as f:
            f.write("""import uasyncio as asyncio
from machine import Pin,PWM\nimport neopixel
M1_IN1 = PWM(Pin(16), freq=500)
M1_IN2 = PWM(Pin(17), freq=500)
M2_IN1 = PWM(Pin(18), freq=500)
M2_IN2 = PWM(Pin(27), freq=500)
def key_stop_all_pressed():
  await asyncio.sleep(0.01)
  M1_IN1.duty(0)
  M1_IN2.duty(0) 
  M2_IN1.duty(0)
  M2_IN2.duty(0)
  await asyncio.sleep(0.01)
  """)
            # Convert to async functions
            handler_code = re.sub(r'time\.sleep', r'await asyncio.sleep', handler_code)
            handler_code = re.sub(r'def ', r'async def ', handler_code)
            # Don't print entire code - too large for BLE buffer
            ble_print(f"Generated keyboardhandler.py ({len(handler_code)} bytes)")
            # Remove indentation
            f.write(handler_code)
        
        ble_print("Code files written successfully")
        return True, None
        
    except OSError as e:
        error_msg = f"File System Error: {e}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print("Failed to write code files - check storage space")
        return False, error_msg
    except Exception as e:
        error_msg = f"Code Processing Error: {type(e).__name__}: {e}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print(f"Error type: {type(e).__name__}")
        ble_print(f"Error details: {str(e)}")
        return False, error_msg

async def handle_keypress(key_name):
    """Handle keypress events"""
    method_name = f"key_{key_name}_pressed"
    try:
        # Clear module cache and reimport
        if "keyboardhandler" in sys.modules:
            del sys.modules["keyboardhandler"]
        
        import keyboardhandler
        method = getattr(keyboardhandler, method_name, None)
        
        if method:
            await method()
        else:
            error_msg = f"Method {method_name} not found in keyboardhandler.py"
            ble_print(f"[ERROR] {error_msg}")
            
    except AttributeError as e:
        error_msg = f"Keypress Error - {method_name} not found: {e}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print("Make sure keyboard handler functions are defined properly")
    except Exception as e:
        error_msg = f"Keypress Error ({type(e).__name__}): {e}"
        ble_print(f"[ERROR] {error_msg}")
        ble_print(f"Error in {method_name}: {str(e)}")

async def process_ble_command(data_json, uart):
    global writing_code, code, main_task
    
    """Process incoming BLE commands"""
    mode = data_json.get('mode', '')
    
    if mode == "stop":
        # Force stop any running code immediately
        ble_print("[STOP] STOP command received - halting code execution")
        if main_task and not main_task.done():
            main_task.cancel()
            try:
                await main_task
            except asyncio.CancelledError:
                pass
        reset_gpio_pins()
        ble_print("[OK] Code execution stopped")
        
    elif mode == "start":
        # Stop any previous code before starting new upload
        if main_task and not main_task.done():
            ble_print("Stopping previous code for new upload...")
            main_task.cancel()
            try:
                await main_task
            except asyncio.CancelledError:
                pass
            reset_gpio_pins()
        writing_code = True
        code = ""  # Clear any previous code buffer
        ble_print("Code upload started")
        
    elif mode == "upload":
        code += data_json.get('data', '') + '\n'
        
    elif mode == "end":
        ble_print("Code upload finished, processing...")
        
        try:
            success, error = process_code_upload(code)
            code = ""
            
            if not success:
                # Send error back to app
                error_response = json.dumps({
                    "type": "error",
                    "message": error or "Code processing failed"
                })
                uart.write((error_response + "\n").encode())
            else:
                uart.write(b"Upload complete\n")
                # Reload user code with error protection
                try:
                    await reload_user_code(uart)
                except Exception as e:
                    ble_print(f"[ERROR] Failed to reload code: {type(e).__name__}: {e}")
                    error_response = json.dumps({
                        "type": "error",
                        "message": f"Reload failed: {str(e)}",
                        "details": "Error during code reload"
                    })
                    uart.write((error_response + "\n").encode())
        except Exception as e:
            ble_print(f"[ERROR] Upload processing error: {type(e).__name__}: {e}")
            error_response = json.dumps({
                "type": "error",
                "message": f"Upload error: {str(e)}"
            })
            uart.write((error_response + "\n").encode())
            
    elif mode == "keypress":
        key_name = data_json.get('data', '')
        await handle_keypress(key_name)
    
    elif mode == "get_analog_data":
        # Send current analog readings
        uart.write((json.dumps({"ack": "get_analog_data", "message": "Analog data streaming"}) + "\n").encode())
    
    elif mode == "console":
        # Execute console command from user
        command = data_json.get('data', '')
        if command:
            ble_print(f">>> {command}")
            try:
                # Execute the command and capture output
                exec_result = eval(command)
                if exec_result is not None:
                    result_str = str(exec_result)
                    ble_print(result_str)
                    # Send result back to console
                    uart.write(f"{result_str}\n".encode())
            except SyntaxError as e:
                # If eval fails, try exec for statements
                try:
                    exec(command)
                except SyntaxError as e:
                    error_msg = f"[ERROR] Syntax Error: {e.msg if hasattr(e, 'msg') else str(e)}"
                    ble_print(error_msg)
                    if hasattr(e, 'lineno'):
                        ble_print(f"   Line: {e.lineno}")
                    if hasattr(e, 'text'):
                        ble_print(f"   Text: {e.text}")
                    uart.write((error_msg + "\n").encode())
                except NameError as e:
                    error_msg = f"[ERROR] Name Error: {str(e)}"
                    ble_print(error_msg)
                    ble_print("   Variable or function not defined")
                    uart.write((error_msg + "\n").encode())
                except Exception as e:
                    error_msg = f"[ERROR] {type(e).__name__}: {str(e)}"
                    ble_print(error_msg)
                    uart.write((error_msg + "\n").encode())
            except NameError as e:
                error_msg = f"[ERROR] Name Error: {str(e)}"
                ble_print(error_msg)
                ble_print("   Variable or function not defined")
                uart.write((error_msg + "\n").encode())
            except AttributeError as e:
                error_msg = f"[ERROR] Attribute Error: {str(e)}"
                ble_print(error_msg)
                ble_print("   Object doesn't have this attribute or method")
                uart.write((error_msg + "\n").encode())
            except Exception as e:
                error_msg = f"[ERROR] {type(e).__name__}: {str(e)}"
                ble_print(error_msg)
                ble_print(f"   Error type: {type(e).__name__}")
                uart.write((error_msg + "\n").encode())

async def start_ble_service():
    """Main BLE service loop - Maintains persistent connection"""
    global global_uart
    
    print("Starting BLE service...")  # Keep USB print for debugging
    
    try:
        ble = bluetooth.BLE()
        
        # ALWAYS try to read device name from device.txt first
        # All device names will have "Neo-" prefix for easy filtering
        name = None
        
        try:
            with open('device.txt', 'r') as f:
                custom_name = f.read().strip()
                if custom_name and len(custom_name) > 0:
                    # Limit name length to keep advertising payload under 31 bytes
                    if len(custom_name) > 8:
                        print(f"[WARN] Device name '{custom_name}' is too long (max 8 chars), truncating...")
                        name = custom_name[:8]
                    else:
                        name = custom_name
                    print("[OK] Loaded device name from device.txt:", name)
                else:
                    print("[WARN] device.txt is empty")
        except OSError:
            print("[WARN] device.txt not found")
        
        # Only use default if no custom name was set
        # Default also has Neo- prefix for consistency
        if not name:
            name = "Neo-DFLT"  # Default fallback name (8 chars with Neo- prefix)
            print("Using default name:", name)
            print("[TIP] Set a custom name in Settings -> Device tab")
        
        print("=" * 40)
        print("BLE DEVICE NAME:", name)
        print("=" * 40)
        
        #uart = BLEUART(ble, name=name)
        uart = BLEUART(ble, name=name)
        
        # Set global UART for print redirection
        global_uart = uart
        
        # Send test message to BLE - now using ble_print which works with global_uart
        ble_print("========================================")
        ble_print("BLE UART READY")
        ble_print("Serial console should now receive messages")
        ble_print("========================================")

        async def analog_sensor_loop():
            """Continuously read analog pins and send data when connected"""
            # ADC cache for analog pins
            adc_cache = {}
            
            def get_adc(pin_num):
                if pin_num not in ANALOG_PINS:
                    return None
                if pin_num in adc_cache:
                    return adc_cache[pin_num]
                try:
                    adc_obj = ADC(Pin(pin_num))
                    adc_cache[pin_num] = adc_obj
                    return adc_obj
                except OSError as e:
                    print(f"[ERROR] ADC Init Error on pin {pin_num}: {e}")
                    print(f"   Pin may not support ADC or is already in use")
                    adc_cache[pin_num] = None
                    return None
                except Exception as e:
                    print(f"[ERROR] ADC Error ({type(e).__name__}) on pin {pin_num}: {e}")
                    adc_cache[pin_num] = None
                    return None

            while True:
                try:
                    if len(uart._connections) > 0:
                        # Read all analog pins
                        payload = {
                            "type": "sensors",
                            "timestamp": time.ticks_ms() if hasattr(time, 'ticks_ms') else int(time.time() * 1000),
                            "analog": {},
                        }
                        
                        # Read analog values from all analog pins
                        for pin_num in ANALOG_PINS:
                            adc = get_adc(pin_num)
                            if adc is not None:
                                try:
                                    if (pin_num == 26):
                                        payload["analog"][str(pin_num)] = read_ultrasound()
                                    else:
                                        payload["analog"][str(pin_num)] = adc.read()
                                except OSError as e:
                                    print(f"[ERROR] Pin {pin_num} Read Error: {e}")
                                    print(f"   OSError - pin may be in use by another function")
                                except Exception as e:
                                    print(f"[ERROR] Sensor Read Error ({type(e).__name__}) on pin {pin_num}: {e}")

                        # Send data if we have any readings
                        if payload["analog"]:
                            uart.write((json.dumps(payload) + "\n").encode())
                                
                        # Send data 5 times per second
                        await asyncio.sleep(0.2)
                    else:
                        # No connections, sleep longer
                        await asyncio.sleep(1.0)
                        
                except Exception as e:
                    print(f"[ERROR] Analog Sensor Loop Error ({type(e).__name__}): {e}")
                    print(f"   Error details: {str(e)}")
                    await asyncio.sleep(0.5)
        
        ble_print("BLE service ready")
        ble_print("Console test: If you see this in the web app console, serial output is working!")

        # Start background analog sensor streaming task
        asyncio.create_task(analog_sensor_loop())
        
        # Status indicator
        last_status_time = 0
        
        # Main BLE command processing loop - NEVER exit to maintain connection
        while True:
            if uart.any():
                try:
                    chunk = uart.read().decode('utf-8')
                    buffer = chunk
                    
                    # Process complete lines
                    while '\n' in buffer:
                        line, buffer = buffer.split('\n', 1)
                        line = line.strip()
                        
                        if not line:
                            continue
                        
                        data_json = json.loads(line)
                        ble_print(f"Received command: {data_json}")
                        await process_ble_command(data_json, uart)
                        
                except json.JSONDecodeError as e:
                    ble_print(f"[ERROR] JSON Parse Error: {e}")
                    ble_print(f"Invalid JSON received: {line if 'line' in locals() else 'N/A'}")
                except UnicodeDecodeError as e:
                    ble_print(f"[ERROR] Decode Error: {e}")
                    ble_print("Received corrupted data - check BLE connection")
                except Exception as e:
                    ble_print(f"[ERROR] BLE Processing Error ({type(e).__name__}): {e}")
                    ble_print(f"Error details: {str(e)}")
                    # Send error to app
                    try:
                        error_response = json.dumps({
                            "type": "error",
                            "message": f"BLE Error: {str(e)}",
                            "details": type(e).__name__
                        })
                        uart.write((error_response + "\n").encode())
                    except:
                        pass
            
            # Show status every 30 seconds (reduced frequency)
            current_time = time.ticks_ms() if hasattr(time, 'ticks_ms') else int(time.time() * 1000)
            if current_time - last_status_time > 30000:  # 30 seconds
                if len(uart._connections) > 0:
                    print("status: Connected")
                    #ble_print("Status: Connected")
                else:
                    
                    print("Status: No connections")  # Keep on USB only when not connected
                last_status_time = current_time
            
            await asyncio.sleep(0.01)
            
    except Exception as e:
        # Critical error - log to USB only and attempt recovery
        print("=" * 40)
        print(f"[CRITICAL] BLE SERVICE ERROR")
        print("=" * 40)
        print(f"Error type: {type(e).__name__}")
        print(f"Error message: {e}")
        print(f"Error details: {str(e)}")
        print("Attempting to restart BLE service...")
        await asyncio.sleep(2)
        # Restart service
        await start_ble_service()
        

