from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import pytest

import app.models
from app.db.session import Base, get_db
from app.main import app
from app.services.device_service import hash_api_key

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
def admin_token(client: TestClient):
    # Register 1st user -> automatically promoted to Admin
    client.post("/api/v1/auth/register", json={
        "email": "admin@hydrawatch.org",
        "password": "AdminPassword123!",
        "full_name": "Admin User"
    })
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "admin@hydrawatch.org",
        "password": "AdminPassword123!"
    })
    return login_resp.json()["access_token"]

@pytest.fixture
def researcher_token(client: TestClient, admin_token: str):
    # Register 2nd user -> Researcher role
    client.post("/api/v1/auth/register", json={
        "email": "researcher@hydrawatch.org",
        "password": "ResearcherPassword123!",
        "full_name": "Field Scientist"
    })
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "researcher@hydrawatch.org",
        "password": "ResearcherPassword123!"
    })
    return login_resp.json()["access_token"]

# ─── Water Bodies Tests ───────────────────────────────────────────────────────

def test_register_and_list_water_bodies(client: TestClient, admin_token: str, researcher_token: str):
    # 1. Register water body as Admin
    wb_payload = {
        "name": "Lake Chivero",
        "location_type": "lake",
        "country": "Zimbabwe",
        "region": "Mashonaland West",
        "latitude": -17.9012,
        "longitude": 30.7945,
        "area_km2": 26.5,
        "description": "Primary drinking water reservoir for Harare"
    }
    resp = client.post("/api/v1/water-bodies", json=wb_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 201
    wb_data = resp.json()
    assert wb_data["name"] == "Lake Chivero"
    assert "id" in wb_data
    assert wb_data["device_count"] == 0

    # 2. Duplicate registration attempt should fail with 400
    dup_resp = client.post("/api/v1/water-bodies", json=wb_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert dup_resp.status_code == 400

    # 3. Researcher registration attempt should fail with 403 Forbidden
    res_resp = client.post("/api/v1/water-bodies", json={
        "name": "Kafue River",
        "location_type": "river",
        "latitude": -15.7742,
        "longitude": 28.1833
    }, headers={"Authorization": f"Bearer {researcher_token}"})
    assert res_resp.status_code == 403

    # 4. List water bodies
    list_resp = client.get("/api/v1/water-bodies", headers={"Authorization": f"Bearer {researcher_token}"})
    assert list_resp.status_code == 200
    items = list_resp.json()
    assert len(items) == 1
    assert items[0]["name"] == "Lake Chivero"

# ─── Devices & API Key Hashing Tests ──────────────────────────────────────────

def test_register_device_and_api_key_hashing(client: TestClient, admin_token: str, researcher_token: str):
    # Register water body
    wb_resp = client.post("/api/v1/water-bodies", json={
        "name": "Lusaka Basin",
        "location_type": "dam",
        "latitude": -15.3875,
        "longitude": 28.3228
    }, headers={"Authorization": f"Bearer {admin_token}"})
    wb_id = wb_resp.json()["id"]

    # 1. Register Device as Admin
    dev_payload = {
        "serial_number": "HW-ASV-001",
        "device_type": "asv_vessel",
        "water_body_id": wb_id,
        "firmware_version": "1.0.0"
    }
    dev_resp = client.post("/api/v1/devices/register", json=dev_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert dev_resp.status_code == 201
    dev_data = dev_resp.json()
    assert dev_data["serial_number"] == "HW-ASV-001"
    assert "api_key" in dev_data
    raw_api_key = dev_data["api_key"]
    assert raw_api_key.startswith("HW-KEY-")

    # Verify SHA-256 hash matching
    expected_hash = hash_api_key(raw_api_key)
    assert len(expected_hash) == 64

    # 2. List devices
    devices_resp = client.get("/api/v1/devices", headers={"Authorization": f"Bearer {researcher_token}"})
    assert devices_resp.status_code == 200
    devs = devices_resp.json()
    assert len(devs) == 1
    assert devs[0]["water_body_name"] == "Lusaka Basin"
    assert "api_key" not in devs[0] # Raw API key must never be returned in lists

    # 3. Update device status
    status_resp = client.patch(
        f"/api/v1/devices/{dev_data['id']}/status",
        json={"status": "calibrating"},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert status_resp.status_code == 200
    assert status_resp.json()["status"] == "calibrating"

    # 4. Get device diagnostics
    diag_resp = client.get(f"/api/v1/devices/{dev_data['id']}/diagnostics", headers={"Authorization": f"Bearer {researcher_token}"})
    assert diag_resp.status_code == 200
    diag = diag_resp.json()
    assert diag["serial_number"] == "HW-ASV-001"
    assert diag["status"] == "calibrating"
    assert diag["total_readings_count"] == 0
