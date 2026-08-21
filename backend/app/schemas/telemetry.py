from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime
from enum import Enum

class AnomalyCategory(str, Enum):
    BIOLOGICAL = "Biological"
    SECURITY_POACHING = "Security / Human Activity"
    CHEMICAL_BALANCE = "Chemical Balance"
    PHYSICAL_ANOMALY = "Physical Anomaly"

class LocationCoordinates(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0, json_schema_extra={"example": -16.5234})
    longitude: float = Field(..., ge=-180.0, le=180.0, json_schema_extra={"example": 28.8123})
    altitude_m: Optional[float] = Field(None, json_schema_extra={"example": 485.0})

class TelemetryMetrics(BaseModel):
    # Core Sensors
    temperature_c: float = Field(..., json_schema_extra={"example": 24.5})
    ph: float = Field(..., ge=0.0, le=14.0, json_schema_extra={"example": 7.2})
    turbidity_ntu: float = Field(..., ge=0.0, json_schema_extra={"example": 12.4})
    dissolved_oxygen_mg_l: float = Field(..., ge=0.0, json_schema_extra={"example": 6.8})
    tds_ppm: float = Field(..., ge=0.0, json_schema_extra={"example": 215.0})
    battery_level_pct: Optional[int] = Field(None, ge=0, le=100, json_schema_extra={"example": 92})

    # Submarine & Optical Sensor Payload (from Prototype Audit)
    depth_m: Optional[float] = Field(None, ge=0.0, json_schema_extra={"example": 1.85})
    pressure_bar: Optional[float] = Field(None, ge=0.0, json_schema_extra={"example": 1.18})
    density_g_cm3: Optional[float] = Field(None, ge=0.0, json_schema_extra={"example": 1.001})
    light_surface_lux: Optional[float] = Field(None, ge=0.0, json_schema_extra={"example": 1200.0})
    light_underwater_lux: Optional[float] = Field(None, ge=0.0, json_schema_extra={"example": 450.0})
    extinction_coefficient_kd: Optional[float] = Field(None, ge=0.0, json_schema_extra={"example": 0.42})
    tilt_x: Optional[float] = Field(None, json_schema_extra={"example": 0.12})
    tilt_y: Optional[float] = Field(None, json_schema_extra={"example": -0.05})

class TelemetryIngestRequest(BaseModel):
    device_id: str = Field(..., json_schema_extra={"example": "HW-ASV-001"})
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    protocol_version: str = Field("v1.0", json_schema_extra={"example": "v1.0"})
    location: LocationCoordinates
    metrics: TelemetryMetrics

class TelemetryIngestResponse(BaseModel):
    status: str = Field("ingested", json_schema_extra={"example": "ingested"})
    reading_id: str
    wqi_score: float = Field(..., json_schema_extra={"example": 84.5})
    is_anomaly: bool = Field(False, json_schema_extra={"example": False})
    anomaly_category: Optional[AnomalyCategory] = None
    extinction_coefficient_kd: Optional[float] = None

class TelemetryReadingResponse(BaseModel):
    id: str
    device_id: str
    timestamp: datetime
    location: LocationCoordinates
    metrics: TelemetryMetrics
    wqi_score: float
    is_anomaly: bool

    model_config = ConfigDict(from_attributes=True)

class TelemetryStatsResponse(BaseModel):
    total_readings: int
    avg_wqi: float
    avg_ph: float
    avg_temp: float
    avg_turbidity: float
    avg_tds: float
    min_ph: float
    max_ph: float
    max_turbidity: float
    max_tds: float
    anomaly_count: int
