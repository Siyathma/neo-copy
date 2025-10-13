# BLE UART Peripheral with safe random names
# This example demonstrates a peripheral implementing the Nordic UART Service (NUS).

import bluetooth
from ble_advertising import advertising_payload
from machine import PWM, Pin
from micropython import const
import time
import random

_IRQ_CENTRAL_CONNECT = const(1)
_IRQ_CENTRAL_DISCONNECT = const(2)
_IRQ_GATTS_WRITE = const(3)

_FLAG_WRITE = const(0x0008)
_FLAG_NOTIFY = const(0x0010)

_UART_UUID = bluetooth.UUID("6E400001-B5A3-F393-E0A9-E50E24DCCA9E")
_UART_TX = (
    bluetooth.UUID("6E400003-B5A3-F393-E0A9-E50E24DCCA9E"),
    _FLAG_NOTIFY,
)
_UART_RX = (
    bluetooth.UUID("6E400002-B5A3-F393-E0A9-E50E24DCCA9E"),
    _FLAG_WRITE,
)
_UART_SERVICE = (
    _UART_UUID,
    (_UART_TX, _UART_RX),
)

# org.bluetooth.characteristic.gap.appearance.xml
_ADV_APPEARANCE_GENERIC_COMPUTER = const(128)


def play_connect_sound():
    """Play a buzzer sound when BLE connects"""
    try:
        buzzer_pin = Pin(25, Pin.OUT)
        pwm = PWM(buzzer_pin)
        pwm.freq(1000)  # 1kHz frequency
        pwm.duty_u16(32768)  # 50% duty
        time.sleep_ms(200)
        pwm.duty_u16(0)
        pwm.deinit()
        print("BLE connection sound played")
    except Exception as e:
        print(f"Buzzer error: {e}")


class BLEUART:
    def __init__(self, ble, name="mpy-uart", rxbuf=100):
        self._ble = ble
        self._ble.active(True)
        self._ble.irq(self._irq)

        ((self._tx_handle, self._rx_handle),) = self._ble.gatts_register_services((_UART_SERVICE,))
        self._ble.gatts_set_buffer(self._rx_handle, rxbuf, True)
        self._connections = set()
        self._rx_buffer = bytearray()
        self._handler = None

        # sanitize name and truncate
        safe_name = self._sanitize_name(name)
        print("Requested BLE name:", name, "-> sanitized:", safe_name)

        # Try to build payload and advertise
        try:
            # Encode name as bytes for advertising payload
            # Include UART service in advertising data
            self._payload = advertising_payload(
                name=safe_name.encode(),
                services=[_UART_UUID]
            )
            print("Advertising payload created successfully")
            print("Payload length:", len(self._payload), "bytes")
            print("Advertising name:", safe_name)
            time.sleep_ms(100)
            self._advertise()
            print("Device is now advertising as:", safe_name)
        except Exception as e:
            print("Advertising failed with name:", safe_name, "error:", e)
            fallback_name = "Neo"
            try:
                print("Falling back to advertise with name:", fallback_name)
                # Encode fallback name as bytes
                self._payload = advertising_payload(
                    name=fallback_name.encode(),
                    services=[_UART_UUID]
                )
                time.sleep_ms(100)
                self._advertise()
                print("Device is now advertising as:", fallback_name)
            except Exception as e2:
                print("Fallback advertise also failed:", e2)

    def _sanitize_name(self, name, max_len=18):
        """Keep only A-Z a-z 0-9 characters, truncate to max_len"""
        if not isinstance(name, str):
            name = str(name)
        safe = []
        for ch in name:
            if ('A' <= ch <= 'Z') or ('a' <= ch <= 'z') or ('0' <= ch <= '9'):
                safe.append(ch)
        safe_name = ''.join(safe)[:max_len]
        if not safe_name:
            return "Neo"
        return safe_name

    def irq(self, handler):
        self._handler = handler

    def _irq(self, event, data):
        if event == _IRQ_CENTRAL_CONNECT:
            conn_handle, _, _ = data
            self._connections.add(conn_handle)
            print("BLE connected:", conn_handle)
            print("Currently connected:", len(self._connections) > 0)
            play_connect_sound()
        elif event == _IRQ_CENTRAL_DISCONNECT:
            conn_handle, _, _ = data
            if conn_handle in self._connections:
                self._connections.remove(conn_handle)
                print("BLE disconnected:", conn_handle)
                print("Currently connected:", len(self._connections) > 0)
            self._advertise()
        elif event == _IRQ_GATTS_WRITE:
            conn_handle, value_handle = data
            if conn_handle in self._connections and value_handle == self._rx_handle:
                self._rx_buffer += self._ble.gatts_read(self._rx_handle)
                if self._handler:
                    self._handler()

    def any(self):
        return len(self._rx_buffer)

    def read(self, sz=None):
        if not sz:
            sz = len(self._rx_buffer)
        result = self._rx_buffer[0:sz]
        self._rx_buffer = self._rx_buffer[sz:]
        return result

    def write(self, data):
        for conn_handle in self._connections:
            self._ble.gatts_notify(conn_handle, self._tx_handle, data)

    def close(self):
        for conn_handle in self._connections:
            self._ble.gap_disconnect(conn_handle)
        self._connections.clear()

    def _advertise(self, interval_us=500000):
        try:
            self._ble.gap_advertise(interval_us, adv_data=self._payload)
            print("gap_advertise started")
        except Exception as e:
            print("gap_advertise error:", e)
            try:
                # Encode fallback name as bytes
                payload = advertising_payload(name="Neo".encode())
                self._ble.gap_advertise(interval_us, adv_data=payload)
                print("gap_advertise with fallback 'Neo' succeeded")
            except Exception as e2:
                print("gap_advertise fallback also failed:", e2)


# Helper to generate random 3-letter uppercase suffix
def random_suffix(n=3):
    LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    return ''.join(random.choice(LETTERS) for _ in range(n))

