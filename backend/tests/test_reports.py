import os
import sys
import pytest
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app

client = TestClient(app)

@pytest.fixture
def auth_headers():
    # Register test user
    payload = {
        "email": "report_admin@hydrawatch.org",
        "password": "Password123!",
        "full_name": "Report Administrator",
        "role": "admin"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"email": payload["email"], "password": payload["password"]})
    token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def sample_water_body(auth_headers):
    wb_payload = {
        "name": "Report Test Reservoir unique_9",
        "location_type": "reservoir",
        "country": "Zimbabwe",
        "region": "Harare",
        "latitude": -17.8252,
        "longitude": 31.0335,
        "area_km2": 18.5,
        "description": "Test reservoir for compliance report generation"
    }
    resp = client.post("/api/v1/water-bodies", json=wb_payload, headers=auth_headers)
    if resp.status_code == 201:
        return resp.json()["id"]

    # Fallback to GET list
    list_resp = client.get("/api/v1/water-bodies", headers=auth_headers)
    return list_resp.json()[0]["id"]

def test_generate_pdf_and_csv_reports(auth_headers, sample_water_body):
    now = datetime.now(timezone.utc)
    start_date = (now - timedelta(days=30)).isoformat()
    end_date = now.isoformat()

    # 1. Generate PDF Report
    pdf_req = {
        "title": "Quarterly Environmental Audit PDF",
        "water_body_id": sample_water_body,
        "start_date": start_date,
        "end_date": end_date,
        "format": "pdf",
        "report_type": "compliance"
    }
    resp_pdf = client.post("/api/v1/reports/generate", json=pdf_req, headers=auth_headers)
    assert resp_pdf.status_code == 201
    pdf_data = resp_pdf.json()
    assert pdf_data["format"] == "pdf"
    assert pdf_data["water_body_id"] == sample_water_body
    pdf_id = pdf_data["id"]

    # 2. Generate CSV Report
    csv_req = {
        "title": "Quarterly Environmental Audit CSV",
        "water_body_id": sample_water_body,
        "start_date": start_date,
        "end_date": end_date,
        "format": "csv",
        "report_type": "compliance"
    }
    resp_csv = client.post("/api/v1/reports/generate", json=csv_req, headers=auth_headers)
    assert resp_csv.status_code == 201
    csv_data = resp_csv.json()
    assert csv_data["format"] == "csv"

    # 3. List Reports
    resp_list = client.get("/api/v1/reports", headers=auth_headers)
    assert resp_list.status_code == 200
    assert len(resp_list.json()) >= 2

    # 4. Download PDF Report
    resp_dl = client.get(f"/api/v1/reports/{pdf_id}/download", headers=auth_headers)
    assert resp_dl.status_code == 200
    assert "application/pdf" in resp_dl.headers["content-type"]
