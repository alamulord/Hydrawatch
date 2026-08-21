from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime
from enum import Enum

class DeviceType(str, Enum):
    ASV_VESSEL = "asv_vessel"
    STATIONARY_BUOY = "stationary_buoy"
    HANDHELD_PROBE = "handheld_probe"

class DeviceStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    ERROR = "error"
    CALIBRATING = "calibrating"

class DeviceRegister(BaseModel):
    serial_number: str = Field(description="Hardware serial number (e.g. HW-ASV-001)")
    device_type: DeviceType = Field(default=DeviceType.ASV_VESSEL)
    water_body_id: Optional[str] = Field(default=None, description="UUID of assigned water body")
    firmware_version: str = Field(default="0.1.0")

class DeviceRegisterResponse(BaseModel):
    id: str
    serial_number: str
    device_type: DeviceType
    water_body_id: Optional[str]
    firmware_version: str
    status: DeviceStatus
    api_key: str = Field(description="Device API key — SAVE THIS, it will not be shown again!")
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DeviceResponse(BaseModel):
    id: str
    serial_number: str
    device_type: DeviceType
    water_body_id: Optional[str]
    water_body_name: Optional[str] = None
    firmware_version: str
    status: DeviceStatus
    last_seen_at: Optional[datetime]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DeviceStatusUpdate(BaseModel):
    status: DeviceStatus

class DeviceDiagnostics(BaseModel):
    id: str
    serial_number: str
    status: DeviceStatus
    firmware_version: str
    last_seen_at: Optional[datetime]
    total_readings_count: int
    latest_wqi: Optional[float]
    battery_level_pct: Optional[int]
    is_online: bool
