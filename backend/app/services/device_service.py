import hashlib
import secrets
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from typing import Optional, List, Tuple
from app.models.telemetry import Device, SensorReading, WaterBody
from app.schemas.device import DeviceRegister, DeviceStatus

def generate_device_api_key() -> str:
    """Generates a secure, random device API key formatted as HW-KEY-<hex>."""
    random_part = secrets.token_hex(20)
    return f"HW-KEY-{random_part}"

def hash_api_key(api_key: str) -> str:
    """Computes SHA-256 hash of a device API key for secure storage."""
    return hashlib.sha256(api_key.encode('utf-8')).hexdigest()

def verify_device_api_key(db: Session, api_key: str) -> Optional[Device]:
    """Verifies a device API key against stored SHA-256 hashes and returns the matching Device."""
    key_hash = hash_api_key(api_key)
    return db.query(Device).filter(Device.api_key_hash == key_hash).first()

def get_device_by_id(db: Session, device_id: str) -> Optional[Device]:
    """Finds a device by UUID."""
    return db.query(Device).filter(Device.id == device_id).first()

def get_device_by_serial(db: Session, serial_number: str) -> Optional[Device]:
    """Finds a device by hardware serial number."""
    return db.query(Device).filter(Device.serial_number == serial_number.strip()).first()

def get_all_devices(
    db: Session,
    status: Optional[str] = None,
    water_body_id: Optional[str] = None
) -> List[Device]:
    """Lists all registered devices with optional status and water body filters."""
    query = db.query(Device)
    if status:
        query = query.filter(Device.status == status.lower())
    if water_body_id:
        query = query.filter(Device.water_body_id == water_body_id)
    return query.order_by(Device.serial_number.asc()).all()

def register_device(db: Session, device_in: DeviceRegister) -> Tuple[Device, str]:
    """
    Registers a new hardware device, generates its secure API key,
    stores the SHA-256 key hash, and returns (device, raw_api_key).
    """
    raw_api_key = generate_device_api_key()
    key_hash = hash_api_key(raw_api_key)

    device = Device(
        serial_number=device_in.serial_number.strip(),
        device_type=device_in.device_type.value,
        api_key_hash=key_hash,
        water_body_id=device_in.water_body_id,
        firmware_version=device_in.firmware_version,
        status=DeviceStatus.ACTIVE.value
    )
    db.add(device)
    db.commit()
    db.refresh(device)
    return device, raw_api_key

def update_device_status(db: Session, device_id: str, new_status: DeviceStatus) -> Optional[Device]:
    """Updates device operational status."""
    device = get_device_by_id(db, device_id)
    if not device:
        return None
    device.status = new_status.value
    db.commit()
    db.refresh(device)
    return device

def get_device_diagnostics(db: Session, device_id: str) -> Optional[dict]:
    """Compiles hardware health and telemetry stats for a device."""
    device = get_device_by_id(db, device_id)
    if not device:
        return None

    latest_reading = (
        db.query(SensorReading)
        .filter(SensorReading.device_id == device_id)
        .order_by(SensorReading.timestamp.desc())
        .first()
    )

    total_readings = (
        db.query(SensorReading)
        .filter(SensorReading.device_id == device_id)
        .count()
    )

    # Device is considered online if last_seen_at is within past 5 minutes
    is_online = False
    if device.last_seen_at:
        now = datetime.now(timezone.utc)
        last_seen = device.last_seen_at.replace(tzinfo=timezone.utc) if device.last_seen_at.tzinfo is None else device.last_seen_at
        is_online = (now - last_seen) < timedelta(minutes=5)

    return {
        "id": device.id,
        "serial_number": device.serial_number,
        "status": device.status,
        "firmware_version": device.firmware_version,
        "last_seen_at": device.last_seen_at,
        "total_readings_count": total_readings,
        "latest_wqi": latest_reading.wqi_score if latest_reading else None,
        "battery_level_pct": latest_reading.battery_level_pct if latest_reading else None,
        "is_online": is_online
    }
