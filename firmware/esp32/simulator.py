"""
HydraWatch ESP32 Telemetry Hardware Simulator
Simulates real-time ASV vessel mission telemetry with mathematical jitter,
depth oscillations, optical light extinction, and periodic anomaly injection for testing.
"""

import os
import sys
import time
import math
import json
import random
import urllib.request
import urllib.error
from datetime import datetime, timezone

# Configuration
DEVICE_SERIAL = os.getenv("HYDRAWATCH_DEVICE_SERIAL", "HW-ASV-PROD-001")
DEVICE_API_KEY = os.getenv("HYDRAWATCH_DEVICE_API_KEY", "HW-KEY-dd2ef46e8371082135770e97cbe44838e60ae736")
BACKEND_URL = os.getenv("HYDRAWATCH_BACKEND_URL", "http://localhost:8000/api/v1")
INTERVAL_SECONDS = int(os.getenv("SIMULATOR_INTERVAL", "3"))

print("=== HydraWatch ESP32 Hardware Simulator ===")
print(f"Target Backend: {BACKEND_URL}")
print(f"Device Serial : {DEVICE_SERIAL}")
print(f"Sampling Period: {INTERVAL_SECONDS}s\n")

sample_step = 0

def generate_telemetry_packet(step: int) -> dict:
    """Generates realistic telemetry packet with smooth mathematical jitter."""
    t = step * 0.2

    # Normal Baseline Values
    base_temp = 22.4 + math.sin(t / 10.0) * 1.5 + random.uniform(-0.1, 0.1)
    base_ph = 7.05 + math.sin(t / 5.0) * 0.25 + random.uniform(-0.02, 0.02)
    base_turb = 5.4 + math.cos(t / 8.0) * 2.0 + random.uniform(-0.2, 0.2)
    base_do = 7.8 - (base_temp - 20.0) * 0.15 + random.uniform(-0.1, 0.1)
    base_tds = 160.0 + math.sin(t / 15.0) * 15.0 + random.uniform(-1.0, 1.0)
    battery = max(10, 95 - int(step / 100))

    # Submarine Depth & Optical Irradiance
    depth_m = max(0.2, 1.85 + math.sin(t / 6.0) * 0.8)
    pressure_bar = 1.013 + (depth_m * 0.098)
    light_surface = max(10.0, 1200.0 + math.sin(t / 20.0) * 300.0)
    kd = round(0.35 + base_turb * 0.015, 3)
    light_underwater = round(light_surface * math.exp(-kd * depth_m), 1)

    # Periodic Anomaly Injection (Inject Security/Poaching turbidity anomaly every 25 steps)
    is_injected_anomaly = (step > 0 and step % 25 == 0)
    if is_injected_anomaly:
        print("[!] [INJECTING TEST ANOMALY] High Turbidity Spike & Benthic Sediment Disturbance")
        base_turb = 38.5 # Severe spike > 30 NTU

    return {
        "device_id": DEVICE_SERIAL,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "protocol_version": "v1.0",
        "location": {
            "latitude": -15.3875 + math.sin(t / 50.0) * 0.005,
            "longitude": 28.3228 + math.cos(t / 50.0) * 0.005,
            "altitude_m": 485.0
        },
        "metrics": {
            "temperature_c": round(base_temp, 2),
            "ph": round(base_ph, 2),
            "turbidity_ntu": round(max(0.1, base_turb), 1),
            "dissolved_oxygen_mg_l": round(max(0.1, base_do), 2),
            "tds_ppm": round(max(1.0, base_tds), 1),
            "battery_level_pct": battery,
            "depth_m": round(depth_m, 2),
            "pressure_bar": round(pressure_bar, 3),
            "density_g_cm3": 0.998,
            "light_surface_lux": round(light_surface, 1),
            "light_underwater_lux": light_underwater,
            "extinction_coefficient_kd": kd,
            "tilt_x": round(math.sin(t) * 0.05, 2),
            "tilt_y": round(math.cos(t) * 0.03, 2)
        }
    }

def send_packet(payload: dict) -> bool:
    """Posts telemetry payload to cloud API."""
    url = f"{BACKEND_URL}/telemetry"
    json_data = json.dumps(payload).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=json_data,
        headers={
            "Content-Type": "application/json",
            "X-Device-API-Key": DEVICE_API_KEY
        },
        method="POST"
    )

    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            if resp.status in (200, 201):
                body = json.loads(resp.read().decode("utf-8"))
                print(f"[{datetime.now().strftime('%H:%M:%S')}] Ingested Reading ID={body['reading_id'][:8]} | WQI={body['wqi_score']} | Anomaly={body['is_anomaly']}")
                return True
    except Exception as e:
        print(f"[X] Ingestion Failed: {e}")
    return False

if __name__ == "__main__":
    while True:
        sample_step += 1
        payload = generate_telemetry_packet(sample_step)
        send_packet(payload)
        time.sleep(INTERVAL_SECONDS)
