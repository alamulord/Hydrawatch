"""
HydraWatch Raspberry Pi 4 Edge Gateway Daemon
Reads UART telemetry packets from ESP32 sensor node, attaches NEO-6M GPS coordinates,
and posts to HydraWatch Cloud Backend with an offline SQLite Store-and-Forward Cache.
"""

import os
import sys
import time
import json
import math
import random
import sqlite3
import logging
import urllib.request
import urllib.error
from datetime import datetime, timezone
from typing import Optional, Dict, Any

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("HydraWatchGateway")

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# Configuration
DEVICE_SERIAL = os.getenv("HYDRAWATCH_DEVICE_SERIAL", "HW-ASV-PROD-001")
DEVICE_API_KEY = os.getenv("HYDRAWATCH_DEVICE_API_KEY", "HW-KEY-dd2ef46e8371082135770e97cbe44838e60ae736")
BACKEND_URL = os.getenv("HYDRAWATCH_BACKEND_URL", "http://127.0.0.1:8000/api/v1")
CACHE_DB_PATH = os.getenv("HYDRAWATCH_CACHE_DB", "./offline_cache.db")

class OfflineCache:
    """SQLite Store-and-Forward Cache for offline telemetry buffer."""

    def __init__(self, db_path: str = CACHE_DB_PATH):
        self.db_path = db_path
        self._init_db()

    def _init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS offline_queue (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    payload_json TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
            """)
            conn.commit()

    def enqueue(self, payload: Dict[str, Any]):
        """Persists telemetry packet to offline queue during network outage."""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                "INSERT INTO offline_queue (payload_json, created_at) VALUES (?, ?)",
                (json.dumps(payload), datetime.now(timezone.utc).isoformat())
            )
            conn.commit()
        logger.warning("Network offline. Telemetry packet cached to SQLite queue.")

    def get_queued_count(self) -> int:
        """Returns number of cached offline packets."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.execute("SELECT COUNT(*) FROM offline_queue")
            return cursor.fetchone()[0]

    def flush_queue(self, post_callback) -> int:
        """Flushes cached offline packets to cloud backend when connection is restored."""
        flushed_count = 0
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.execute("SELECT id, payload_json FROM offline_queue ORDER BY id ASC LIMIT 50")
            rows = cursor.fetchall()
            for item_id, payload_json in rows:
                payload = json.loads(payload_json)
                if post_callback(payload):
                    conn.execute("DELETE FROM offline_queue WHERE id = ?", (item_id,))
                    conn.commit()
                    flushed_count += 1
                else:
                    break # Stop if connection fails again
        if flushed_count > 0:
            logger.info(f"Store-and-Forward: Successfully flushed {flushed_count} cached offline telemetry packets to cloud backend.")
        return flushed_count

def send_telemetry_to_cloud(payload: Dict[str, Any]) -> bool:
    """Dispatches HTTP POST request with X-Device-API-Key to cloud API backend."""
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
                return True
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError) as e:
        logger.debug(f"Cloud HTTP POST failed: {e}")
    return False

def get_current_gps_fix() -> Dict[str, float]:
    """Obtains GPS fix from NEO-6M module (mock default coordinates for Lake Chivero basin)."""
    return {
        "latitude": -17.9012,
        "longitude": 30.7945,
        "altitude_m": 485.0
    }

def process_incoming_sensor_data(sensor_metrics: Dict[str, Any], cache: OfflineCache):
    """Processes ESP32 sensor packet, attaches GPS fix, and dispatches or caches."""
    gps = get_current_gps_fix()

    payload = {
        "device_id": DEVICE_SERIAL,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "protocol_version": sensor_metrics.get("protocol_version", "v1.0"),
        "location": gps,
        "metrics": sensor_metrics
    }

    # Attempt cloud transmission
    success = send_telemetry_to_cloud(payload)
    if success:
        logger.info(f"Telemetry transmitted: pH={sensor_metrics.get('ph')}, Temp={sensor_metrics.get('temperature_c')}°C, WQI Score Calculated.")
        # Attempt to flush any previously queued offline items
        if cache.get_queued_count() > 0:
            cache.flush_queue(send_telemetry_to_cloud)
    else:
        # Save to SQLite store-and-forward offline buffer
        cache.enqueue(payload)

if __name__ == "__main__":
    logger.info(f"Starting HydraWatch Edge Gateway Daemon for Device Serial '{DEVICE_SERIAL}'")
    cache = OfflineCache()
    logger.info(f"Offline cache initialized at '{CACHE_DB_PATH}'. Queued items: {cache.get_queued_count()}")

    # Main Gateway Loop (Simulated loop or UART listener)
    sample_count = 0
    try:
        while True:
            sample_count += 1
            t = sample_count * 0.2
            temp_c = round(22.0 + 1.5 * math.sin(t) + random.uniform(-0.2, 0.2), 2)
            ph_val = round(7.20 + 0.35 * math.cos(t * 0.7) + random.uniform(-0.05, 0.05), 2)
            turbidity = round(max(0.5, 5.0 + 2.5 * math.sin(t * 1.3) + random.uniform(-0.3, 0.3)), 2)
            do_mg_l = round(max(1.0, 7.8 + 1.2 * math.cos(t * 0.5) + random.uniform(-0.15, 0.15)), 2)
            tds_ppm = round(max(50.0, 155.0 + 15.0 * math.sin(t * 0.4) + random.uniform(-2.0, 2.0)), 1)
            depth_m = round(max(0.5, 1.85 + 0.15 * math.sin(t * 2.0)), 2)

            mock_metrics = {
                "temperature_c": temp_c,
                "ph": ph_val,
                "turbidity_ntu": turbidity,
                "dissolved_oxygen_mg_l": do_mg_l,
                "tds_ppm": tds_ppm,
                "battery_level_pct": max(10, 95 - (sample_count // 100)),
                "depth_m": depth_m,
                "pressure_bar": round(1.013 + (depth_m * 0.098), 2),
                "light_surface_lux": round(max(100.0, 1200.0 + 300.0 * math.sin(t * 0.1)), 1),
                "light_underwater_lux": round(max(20.0, 450.0 + 100.0 * math.sin(t * 0.1)), 1),
                "extinction_coefficient_kd": round(0.45 + (turbidity * 0.03), 2),
                "tilt_x": round(0.05 * math.sin(t * 3.0), 3),
                "tilt_y": round(0.05 * math.cos(t * 2.5), 3)
            }
            process_incoming_sensor_data(mock_metrics, cache)
            time.sleep(3)
    except KeyboardInterrupt:
        logger.info("Gateway daemon stopped by operator.")
