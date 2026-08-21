from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid
from app.db.session import Base

def generate_uuid():
    return str(uuid.uuid4())

def utc_now():
    return datetime.now(timezone.utc)

class WaterBody(Base):
    __tablename__ = "water_bodies"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False, unique=True, index=True)
    location_type = Column(String, nullable=False) # lake, river, dam, reservoir, wetland
    country = Column(String, default="Zimbabwe", nullable=False)
    region = Column(String, nullable=True) # e.g. Mashonaland West / Lusaka Province
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    area_km2 = Column(Float, nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    devices = relationship("Device", back_populates="water_body")
    alerts = relationship("Alert", back_populates="water_body")

class Device(Base):
    __tablename__ = "devices"

    id = Column(String, primary_key=True, default=generate_uuid)
    serial_number = Column(String, nullable=False, unique=True, index=True)
    device_type = Column(String, nullable=False) # asv_vessel, stationary_buoy, handheld_probe
    api_key_hash = Column(String, nullable=False)
    water_body_id = Column(String, ForeignKey("water_bodies.id"), nullable=True)
    firmware_version = Column(String, default="0.1.0", nullable=False)
    status = Column(String, default="active", nullable=False) # active, inactive, error, calibrating
    last_seen_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    water_body = relationship("WaterBody", back_populates="devices")
    readings = relationship("SensorReading", back_populates="device")
    alerts = relationship("Alert", back_populates="device")

class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(String, primary_key=True, default=generate_uuid)
    device_id = Column(String, ForeignKey("devices.id"), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, default=utc_now, index=True)
    protocol_version = Column(String, default="v1.0")

    # Coordinates
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    altitude_m = Column(Float, nullable=True)

    # Core Sensor Metrics
    temperature_c = Column(Float, nullable=False)
    ph = Column(Float, nullable=False)
    turbidity_ntu = Column(Float, nullable=False)
    dissolved_oxygen_mg_l = Column(Float, nullable=False)
    tds_ppm = Column(Float, nullable=False)
    battery_level_pct = Column(Integer, nullable=True)

    # Extended Submarine & Optical Sensor Metrics (from Prototype Audit)
    depth_m = Column(Float, nullable=True)
    pressure_bar = Column(Float, nullable=True)
    density_g_cm3 = Column(Float, nullable=True)
    light_surface_lux = Column(Float, nullable=True)
    light_underwater_lux = Column(Float, nullable=True)
    extinction_coefficient_kd = Column(Float, nullable=True)
    tilt_x = Column(Float, nullable=True)
    tilt_y = Column(Float, nullable=True)

    # Calculated Analytics
    wqi_score = Column(Float, nullable=False)
    is_anomaly = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    device = relationship("Device", back_populates="readings")
    alerts = relationship("Alert", back_populates="reading")

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String, primary_key=True, default=generate_uuid)
    reading_id = Column(String, ForeignKey("sensor_readings.id"), nullable=False, index=True)
    device_id = Column(String, ForeignKey("devices.id"), nullable=False, index=True)
    water_body_id = Column(String, ForeignKey("water_bodies.id"), nullable=True, index=True)

    title = Column(String, nullable=False)
    severity = Column(String, nullable=False, default="Medium") # Low, Medium, High, Critical
    category = Column(String, nullable=False, default="Physical Anomaly") # Biological, Security / Human Activity, Chemical Balance, Physical Anomaly
    general_summary = Column(Text, nullable=False)
    scientific_detail = Column(Text, nullable=False)
    action_item = Column(Text, nullable=False)
    status = Column(String, nullable=False, default="active") # active, acknowledged, resolved

    acknowledged_by_user_id = Column(String, ForeignKey("users.id"), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_by_user_id = Column(String, ForeignKey("users.id"), nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)

    reading = relationship("SensorReading", back_populates="alerts")
    device = relationship("Device", back_populates="alerts")
    water_body = relationship("WaterBody", back_populates="alerts")
    acknowledged_by = relationship("User", foreign_keys=[acknowledged_by_user_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_user_id])
