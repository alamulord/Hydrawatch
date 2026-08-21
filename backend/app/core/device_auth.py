from fastapi import Security, HTTPException, status, Depends, Header
from fastapi.security import APIKeyHeader
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from typing import Optional

from app.db.session import get_db
from app.models.telemetry import Device
from app.services.device_service import hash_api_key

X_DEVICE_API_KEY_HEADER = APIKeyHeader(name="X-Device-API-Key", auto_error=False)

def get_current_device(
    x_device_api_key: Optional[str] = Security(X_DEVICE_API_KEY_HEADER),
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Device:
    """
    FastAPI dependency that authenticates hardware devices via X-Device-API-Key header.
    Fallbacks to Authorization: Bearer HW-KEY-... header.
    Validates SHA-256 hash against database, ensures device status is active,
    and updates device.last_seen_at.
    """
    raw_api_key = x_device_api_key

    # Fallback to Authorization: Bearer header
    if not raw_api_key and authorization and authorization.startswith("Bearer "):
        raw_api_key = authorization.split(" ")[1]

    if not raw_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Device API key missing. Provide 'X-Device-API-Key' header or 'Authorization: Bearer HW-KEY-...'."
        )

    # Compute SHA-256 hash of incoming API key
    key_hash = hash_api_key(raw_api_key)

    device = db.query(Device).filter(Device.api_key_hash == key_hash).first()
    if not device:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid device API key."
        )

    if device.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Device is not active (current status: '{device.status}')."
        )

    # Update last_seen_at timestamp
    device.last_seen_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(device)

    return device
