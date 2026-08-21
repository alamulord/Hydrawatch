from fastapi import Depends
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
def auth_headers(client: TestClient):
    # Register & Login user
    client.post("/api/v1/auth/register", json={
        "email": "operator@hydrawatch.org",
        "password": "OperatorPassword123!",
        "full_name": "Field Operator"
    })
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "operator@hydrawatch.org",
        "password": "OperatorPassword123!"
    })
    token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def device_and_key():
    session = TestingSessionLocal()
    dev_in = DeviceRegister(
        serial_number="HW-ASV-ALERT-001",
        device_type=DeviceType.ASV_VESSEL,
        firmware_version="1.0.0"
    )
    device, raw_key = register_device(session, dev_in)
    session.close()
    return device, raw_key

# ─── Alert Ingestion & Lifecycle Integration Tests ────────────────────────────

def test_automatic_alert_creation_and_lifecycle(client: TestClient, auth_headers: dict, device_and_key):
    device, raw_key = device_and_key

    # 1. Ingest Anomaly Telemetry (Turbidity spike > 30 NTU triggers Security/Poaching alert)
    ingest_payload = {
        "device_id": device.serial_number,
        "location": {"latitude": -15.4120, "longitude": 28.2850},
        "metrics": {
            "temperature_c": 24.0,
            "ph": 6.8,
            "turbidity_ntu": 35.0, # Anomaly trigger
            "dissolved_oxygen_mg_l": 6.5,
            "tds_ppm": 220.0
        }
    }
    ingest_resp = client.post(
        "/api/v1/telemetry",
        json=ingest_payload,
        headers={"X-Device-API-Key": raw_key}
    )
    assert ingest_resp.status_code == 201
    assert ingest_resp.json()["is_anomaly"] is True

    # 2. List Alerts
    alerts_resp = client.get("/api/v1/alerts", headers=auth_headers)
    assert alerts_resp.status_code == 200
    alerts = alerts_resp.json()
    assert len(alerts) == 1
    alert_id = alerts[0]["id"]
    assert alerts[0]["category"] == "Security / Human Activity"
    assert alerts[0]["status"] == "active"
    assert alerts[0]["serial_number"] == "HW-ASV-ALERT-001"

    # 3. Acknowledge Alert
    ack_resp = client.post(f"/api/v1/alerts/{alert_id}/acknowledge", headers=auth_headers)
    assert ack_resp.status_code == 200
    ack_data = ack_resp.json()
    assert ack_data["status"] == "acknowledged"
    assert ack_data["acknowledged_by_user_name"] == "Field Operator"
    assert ack_data["acknowledged_at"] is not None

    # 4. Resolve Alert
    res_resp = client.post(
        f"/api/v1/alerts/{alert_id}/resolve",
        json={"resolution_notes": "Dispatched ASV patrol; confirmed legal dredging permit."},
        headers=auth_headers
    )
    assert res_resp.status_code == 200
    res_data = res_resp.json()
    assert res_data["status"] == "resolved"
    assert res_data["resolution_notes"] == "Dispatched ASV patrol; confirmed legal dredging permit."

    # 5. Alert Statistics
    stats_resp = client.get("/api/v1/alerts/stats", headers=auth_headers)
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["total_alerts"] == 1
    assert stats["resolved_count"] == 1
    assert stats["active_count"] == 0
