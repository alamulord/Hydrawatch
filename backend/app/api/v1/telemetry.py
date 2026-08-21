import json
from fastapi import APIRouter, Depends, HTTPException, status, Query, Response, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime

from app.db.session import get_db
from app.schemas.telemetry import (
    TelemetryIngestRequest,
    TelemetryIngestResponse,
    TelemetryReadingResponse,
    TelemetryStatsResponse,
    LocationCoordinates,
    TelemetryMetrics
)
from app.models.telemetry import SensorReading, Device, WaterBody
from app.core.device_auth import get_current_device
from app.services.wqi_calculator import calculate_wqi, calculate_extinction_coefficient
from app.services.alert_service import create_alert_for_anomaly

router = APIRouter(prefix="/telemetry", tags=["Telemetry"])

# WebSocket Manager for Zero-Latency Live Telemetry Push
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        for conn in disconnected:
            self.disconnect(conn)

manager = ConnectionManager()

@router.websocket("/ws")
async def websocket_telemetry_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep-alive loop
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)

@router.post("", response_model=TelemetryIngestResponse, status_code=status.HTTP_201_CREATED)
async def ingest_telemetry(
    payload: TelemetryIngestRequest,
    db: Session = Depends(get_db),
    device: Optional[Device] = Depends(get_current_device)
):
    """
    Ingest real-time or batched telemetry reading from an edge hardware device (ASV / buoy / probe).
    Authenticates device via `X-Device-API-Key`.
    Calculates Beer-Lambert optical extinction coefficient Kd, WQI score, and categorized anomaly status before persisting.
    Broadcasts live updates to connected WebSocket dashboard clients.
    """
    # Fallback auto-provision for mock local dev testing if no device provided
    if not device:
        device = db.query(Device).filter(Device.serial_number == payload.device_id).first()
        if not device:
            device = Device(
                serial_number=payload.device_id,
                device_type="asv_vessel",
                api_key_hash="dev_mock_key_hash",
                status="active"
            )
            db.add(device)
            db.commit()
            db.refresh(device)

    # Compute or verify Extinction Coefficient Kd
    kd = payload.metrics.extinction_coefficient_kd
    if kd is None:
        kd = calculate_extinction_coefficient(
            payload.metrics.light_surface_lux,
            payload.metrics.light_underwater_lux,
            payload.metrics.depth_m
        )

    # Compute Water Quality Index (WQI) 0-100 Score and Anomaly Detection
    wqi_score, is_anomaly, category = calculate_wqi(
        ph=payload.metrics.ph,
        temp_c=payload.metrics.temperature_c,
        turbidity_ntu=payload.metrics.turbidity_ntu,
        do_mg_l=payload.metrics.dissolved_oxygen_mg_l,
        tds_ppm=payload.metrics.tds_ppm,
        depth_m=payload.metrics.depth_m,
        light_surface_lux=payload.metrics.light_surface_lux,
        light_underwater_lux=payload.metrics.light_underwater_lux,
        kd=kd
    )

    # Parse timestamp safely whether string or datetime
    ts = payload.timestamp
    if isinstance(ts, str):
        ts = datetime.fromisoformat(ts.replace('Z', '+00:00'))
    elif not ts:
        ts = datetime.utcnow()

    reading = SensorReading(
        device_id=device.id,
        timestamp=ts,
        latitude=payload.location.latitude,
        longitude=payload.location.longitude,
        altitude_m=payload.location.altitude_m,

        temperature_c=payload.metrics.temperature_c,
        ph=payload.metrics.ph,
        turbidity_ntu=payload.metrics.turbidity_ntu,
        dissolved_oxygen_mg_l=payload.metrics.dissolved_oxygen_mg_l,
        tds_ppm=payload.metrics.tds_ppm,
        battery_level_pct=payload.metrics.battery_level_pct,

        depth_m=payload.metrics.depth_m,
        pressure_bar=payload.metrics.pressure_bar,
        density_g_cm3=payload.metrics.density_g_cm3,
        light_surface_lux=payload.metrics.light_surface_lux,
        light_underwater_lux=payload.metrics.light_underwater_lux,
        extinction_coefficient_kd=kd,
        tilt_x=payload.metrics.tilt_x,
        tilt_y=payload.metrics.tilt_y,

        wqi_score=wqi_score,
        is_anomaly=is_anomaly
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    # Automatically generate an Alert record if reading is an anomaly
    if is_anomaly:
        create_alert_for_anomaly(db, reading, device, category)

    # Construct broadcast payload for WebSockets
    ws_broadcast_data = {
        "id": reading.id,
        "device_id": reading.device_id,
        "timestamp": reading.timestamp.isoformat(),
        "location": {
            "latitude": reading.latitude,
            "longitude": reading.longitude,
            "altitude_m": reading.altitude_m
        },
        "metrics": {
            "temperature_c": reading.temperature_c,
            "ph": reading.ph,
            "turbidity_ntu": reading.turbidity_ntu,
            "dissolved_oxygen_mg_l": reading.dissolved_oxygen_mg_l,
            "tds_ppm": reading.tds_ppm,
            "battery_level_pct": reading.battery_level_pct,
            "depth_m": reading.depth_m,
            "pressure_bar": reading.pressure_bar,
            "density_g_cm3": reading.density_g_cm3,
            "light_surface_lux": reading.light_surface_lux,
            "light_underwater_lux": reading.light_underwater_lux,
            "extinction_coefficient_kd": reading.extinction_coefficient_kd,
            "tilt_x": reading.tilt_x,
            "tilt_y": reading.tilt_y
        },
        "wqi_score": reading.wqi_score,
        "is_anomaly": reading.is_anomaly
    }

    # Broadcast real-time reading to all connected WebSocket clients
    await manager.broadcast(ws_broadcast_data)

    return TelemetryIngestResponse(
        status="ingested",
        reading_id=reading.id,
        wqi_score=wqi_score,
        is_anomaly=is_anomaly,
        anomaly_category=category,
        extinction_coefficient_kd=kd
    )

@router.get("", response_model=List[TelemetryReadingResponse])
def get_telemetry_history(
    device_id: Optional[str] = None,
    water_body_id: Optional[str] = None,
    is_anomaly: Optional[bool] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    limit: int = Query(default=50, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db)
):
    """
    Retrieve historical telemetry readings for live web dashboard with optional filters.
    """
    query = db.query(SensorReading)

    if device_id:
        query = query.filter(SensorReading.device_id == device_id)

    if water_body_id:
        query = query.join(Device).filter(Device.water_body_id == water_body_id)

    if is_anomaly is not None:
        query = query.filter(SensorReading.is_anomaly == is_anomaly)

    if start_date:
        query = query.filter(SensorReading.timestamp >= start_date)

    if end_date:
        query = query.filter(SensorReading.timestamp <= end_date)

    readings = query.order_by(SensorReading.timestamp.desc()).offset(offset).limit(limit).all()

    result = []
    for r in readings:
        result.append(TelemetryReadingResponse(
            id=r.id,
            device_id=r.device_id,
            timestamp=r.timestamp,
            location=LocationCoordinates(
                latitude=r.latitude,
                longitude=r.longitude,
                altitude_m=r.altitude_m
            ),
            metrics=TelemetryMetrics(
                temperature_c=r.temperature_c,
                ph=r.ph,
                turbidity_ntu=r.turbidity_ntu,
                dissolved_oxygen_mg_l=r.dissolved_oxygen_mg_l,
                tds_ppm=r.tds_ppm,
                battery_level_pct=r.battery_level_pct,
                depth_m=r.depth_m,
                pressure_bar=r.pressure_bar,
                density_g_cm3=r.density_g_cm3,
                light_surface_lux=r.light_surface_lux,
                light_underwater_lux=r.light_underwater_lux,
                extinction_coefficient_kd=r.extinction_coefficient_kd,
                tilt_x=r.tilt_x,
                tilt_y=r.tilt_y
            ),
            wqi_score=r.wqi_score,
            is_anomaly=r.is_anomaly
        ))
    return result

@router.get("/export")
def export_telemetry_csv(
    device_id: Optional[str] = None,
    water_body_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Exports historical telemetry readings as downloadable CSV file.
    """
    query = db.query(SensorReading)
    if device_id:
        query = query.filter(SensorReading.device_id == device_id)
    if water_body_id:
        query = query.join(Device).filter(Device.water_body_id == water_body_id)

    readings = query.order_by(SensorReading.timestamp.desc()).limit(1000).all()

    csv_lines = [
        "id,device_id,timestamp,Latitude,Longitude,pH,Temperature_C,turbidity_ntu,dissolved_oxygen_mg_l,tds_ppm,wqi_score,is_anomaly"
    ]
    for r in readings:
        dev_str = r.device.serial_number if r.device else r.device_id
        csv_lines.append(
            f"{r.id},{dev_str},{r.timestamp.isoformat()},{r.latitude},{r.longitude},"
            f"{r.ph},{r.temperature_c},{r.turbidity_ntu},{r.dissolved_oxygen_mg_l},{r.tds_ppm},"
            f"{r.wqi_score},{r.is_anomaly}"
        )

    content = "\n".join(csv_lines)
    return Response(
        content=content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=telemetry_export.csv"}
    )

@router.get("/stats", response_model=TelemetryStatsResponse)
def get_telemetry_stats(
    device_id: Optional[str] = None,
    water_body_id: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Returns aggregated water quality telemetry stats (averages, min/max bounds, anomaly counts).
    """
    query = db.query(SensorReading)

    if device_id:
        query = query.filter(SensorReading.device_id == device_id)

    if water_body_id:
        query = query.join(Device).filter(Device.water_body_id == water_body_id)

    total = query.count()
    if total == 0:
        return TelemetryStatsResponse(
            total_readings=0,
            avg_wqi=0.0,
            avg_ph=0.0,
            avg_temp=0.0,
            avg_turbidity=0.0,
            avg_tds=0.0,
            min_ph=0.0,
            max_ph=0.0,
            max_turbidity=0.0,
            max_tds=0.0,
            anomaly_count=0
        )

    avg_wqi = db.query(func.avg(SensorReading.wqi_score)).scalar() or 0.0
    avg_ph = db.query(func.avg(SensorReading.ph)).scalar() or 0.0
    avg_temp = db.query(func.avg(SensorReading.temperature_c)).scalar() or 0.0
    avg_turb = db.query(func.avg(SensorReading.turbidity_ntu)).scalar() or 0.0
    avg_tds = db.query(func.avg(SensorReading.tds_ppm)).scalar() or 0.0
    min_ph = db.query(func.min(SensorReading.ph)).scalar() or 0.0
    max_ph = db.query(func.max(SensorReading.ph)).scalar() or 0.0
    max_turb = db.query(func.max(SensorReading.turbidity_ntu)).scalar() or 0.0
    max_tds = db.query(func.max(SensorReading.tds_ppm)).scalar() or 0.0
    anomalies = db.query(SensorReading).filter(SensorReading.is_anomaly == True).count()

    return TelemetryStatsResponse(
        total_readings=total,
        avg_wqi=round(float(avg_wqi), 2),
        avg_ph=round(float(avg_ph), 2),
        avg_temp=round(float(avg_temp), 2),
        avg_turbidity=round(float(avg_turb), 2),
        avg_tds=round(float(avg_tds), 2),
        min_ph=round(float(min_ph), 2),
        max_ph=round(float(max_ph), 2),
        max_turbidity=round(float(max_turb), 2),
        max_tds=round(float(max_tds), 2),
        anomaly_count=anomalies
    )
