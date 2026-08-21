from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import pytest

import app.models
from app.db.session import Base, get_db
from app.main import app
from app.services.device_service import register_device
from app.schemas.device import DeviceRegister, DeviceType

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="function", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def client():
    def _get_test_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()
            
    app.dependency_overrides[get_db] = _get_test_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()

@pytest.fixture
def active_device_and_key():
    session = TestingSessionLocal()
    dev_in = DeviceRegister(
        serial_number="HW-ASV-PROD-001",
        device_type=DeviceType.ASV_VESSEL,
        firmware_version="1.2.0"
    )
    device, raw_key = register_device(session, dev_in)
    session.close()
    return device, raw_key

# ─── System Health Check ───────────────────────────────────────────────────────

def test_healthz(client: TestClient):
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

# ─── Telemetry Ingest & Device API Key Auth Tests ─────────────────────────────

def test_telemetry_ingest_with_device_key(client: TestClient, active_device_and_key):
    device, raw_key = active_device_and_key

    payload = {
        "device_id": device.serial_number,
        "timestamp": "2026-07-26T00:00:00Z",
        "protocol_version": "v1.0",
        "location": {
            "latitude": -16.5234,
            "longitude": 28.8123,
            "altitude_m": 485.0
        },
        "metrics": {
            "temperature_c": 22.4,
            "ph": 7.02,
            "turbidity_ntu": 5.4,
            "dissolved_oxygen_mg_l": 7.8,
            "tds_ppm": 156.0,
            "battery_level_pct": 84,
            "depth_m": 1.85,
            "pressure_bar": 1.18,
            "light_surface_lux": 1200.0,
            "light_underwater_lux": 450.0
        }
    }

    # 1. Ingest with valid X-Device-API-Key
    response = client.post(
        "/api/v1/telemetry",
        json=payload,
        headers={"X-Device-API-Key": raw_key}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "ingested"
    assert "reading_id" in data
    assert data["wqi_score"] > 80.0
    assert data["is_anomaly"] is False
    assert data["extinction_coefficient_kd"] is not None
    assert data["extinction_coefficient_kd"] > 0 # Kd = (ln(1200) - ln(450))/1.85 ~= 0.53

    # 2. Ingest with invalid API key should fail with 401
    bad_key_resp = client.post(
        "/api/v1/telemetry",
        json=payload,
        headers={"X-Device-API-Key": "HW-KEY-invalidkey123"}
    )
    assert bad_key_resp.status_code == 401

def test_categorized_anomaly_detection(client: TestClient, active_device_and_key):
    device, raw_key = active_device_and_key

    # Payload simulating Security / Poaching anomaly (High Turbidity Spike)
    poaching_payload = {
        "device_id": device.serial_number,
        "location": {"latitude": -15.4120, "longitude": 28.2850},
        "metrics": {
            "temperature_c": 23.8,
            "ph": 6.85,
            "turbidity_ntu": 35.0, # Spike > 30 NTU
            "dissolved_oxygen_mg_l": 6.5,
            "tds_ppm": 225.0,
            "depth_m": 2.1
        }
    }
    response = client.post(
        "/api/v1/telemetry",
        json=poaching_payload,
        headers={"X-Device-API-Key": raw_key}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["is_anomaly"] is True
    assert data["anomaly_category"] == "Security / Human Activity"

def test_telemetry_stats_and_csv_export(client: TestClient, active_device_and_key):
    device, raw_key = active_device_and_key

    # Ingest 2 readings
    for i in range(2):
        client.post(
            "/api/v1/telemetry",
            json={
                "device_id": device.serial_number,
                "location": {"latitude": -15.3875, "longitude": 28.3228},
                "metrics": {
                    "temperature_c": 22.0 + i,
                    "ph": 7.0 + (i * 0.2),
                    "turbidity_ntu": 5.0 + i,
                    "dissolved_oxygen_mg_l": 7.5,
                    "tds_ppm": 160.0
                }
            },
            headers={"X-Device-API-Key": raw_key}
        )

    # Stats
    stats_resp = client.get("/api/v1/telemetry/stats")
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["total_readings"] == 2
    assert stats["avg_wqi"] > 80.0
    assert stats["anomaly_count"] == 0

    # CSV Export
    csv_resp = client.get("/api/v1/telemetry/export")
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    csv_text = csv_resp.text
    assert "Latitude,Longitude,pH,Temperature_C" in csv_text
    assert "HW-ASV-PROD-001" in csv_text
