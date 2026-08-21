from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import pytest

import app.models
from app.db.session import Base, get_db
from app.main import app
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    decode_token,
    require_role
)

# Use in-memory SQLite with StaticPool for fast, thread-safe test isolation
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Dummy test route to verify RBAC dependency
@app.get("/api/v1/test-admin-only", tags=["Testing"])
def admin_only_route(current_user = Depends(require_role("admin"))):
    return {"message": "Welcome Admin"}

@pytest.fixture(scope="function", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db():
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    yield session
    session.close()
    transaction.rollback()
    connection.close()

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

# ─── Unit Tests for Core Security Functions ───────────────────────────────────

def test_password_hashing():
    password = "SuperSecretPassword123!"
    hashed = get_password_hash(password)
    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword", hashed) is False

def test_jwt_token_generation_and_decoding():
    user_id = "test-uuid-1234"
    role = "admin"
    
    access_token = create_access_token(data={"sub": user_id, "role": role})
    payload = decode_token(access_token)
    assert payload["sub"] == user_id
    assert payload["role"] == role
    assert payload["token_type"] == "access"

    refresh_token = create_refresh_token(data={"sub": user_id, "role": role})
    refresh_payload = decode_token(refresh_token)
    assert refresh_payload["sub"] == user_id
    assert refresh_payload["token_type"] == "refresh"

# ─── Integration Tests for Auth Endpoints ─────────────────────────────────────

def test_user_registration_flow(client: TestClient):
    # 1. Register first user (should automatically become Admin)
    resp = client.post("/api/v1/auth/register", json={
        "email": "admin@hydrawatch.org",
        "password": "Password123!",
        "full_name": "Admin User"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert data["email"] == "admin@hydrawatch.org"
    assert data["role"] == "admin"
    assert "id" in data

    # 2. Register second user (should be Researcher role by default)
    resp2 = client.post("/api/v1/auth/register", json={
        "email": "researcher@hydrawatch.org",
        "password": "Password123!",
        "full_name": "Field Researcher"
    })
    assert resp2.status_code == 201
    data2 = resp2.json()
    assert data2["email"] == "researcher@hydrawatch.org"
    assert data2["role"] == "researcher"

    # 3. Duplicate registration attempt should fail with 400
    resp_dup = client.post("/api/v1/auth/register", json={
        "email": "admin@hydrawatch.org",
        "password": "Password123!",
        "full_name": "Duplicate Admin"
    })
    assert resp_dup.status_code == 400
    assert "already exists" in resp_dup.json()["detail"]

def test_user_login_flow(client: TestClient):
    # Create user
    client.post("/api/v1/auth/register", json={
        "email": "user@hydrawatch.org",
        "password": "CorrectPassword123!",
        "full_name": "Test User"
    })

    # Valid Login
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "user@hydrawatch.org",
        "password": "CorrectPassword123!"
    })
    assert login_resp.status_code == 200
    token_data = login_resp.json()
    assert "access_token" in token_data
    assert "refresh_token" in token_data
    assert token_data["token_type"] == "bearer"

    # Invalid Password Login
    bad_login = client.post("/api/v1/auth/login", json={
        "email": "user@hydrawatch.org",
        "password": "WrongPassword"
    })
    assert bad_login.status_code == 401

    # Non-existent Email Login
    no_email_login = client.post("/api/v1/auth/login", json={
        "email": "nonexistent@hydrawatch.org",
        "password": "Password123!"
    })
    assert no_email_login.status_code == 401

def test_get_me_endpoint(client: TestClient):
    # Register & Login
    client.post("/api/v1/auth/register", json={
        "email": "researcher@hydrawatch.org",
        "password": "Password123!",
        "full_name": "Dr. Smith"
    })
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "researcher@hydrawatch.org",
        "password": "Password123!"
    })
    access_token = login_resp.json()["access_token"]

    # Access /auth/me with Bearer token
    me_resp = client.get("/api/v1/auth/me", headers={
        "Authorization": f"Bearer {access_token}"
    })
    assert me_resp.status_code == 200
    me_data = me_resp.json()
    assert me_data["email"] == "researcher@hydrawatch.org"
    assert me_data["full_name"] == "Dr. Smith"

    # Unauthenticated request should fail with 401
    unauth_resp = client.get("/api/v1/auth/me")
    assert unauth_resp.status_code == 401

def test_refresh_token_flow(client: TestClient):
    # Register & Login
    client.post("/api/v1/auth/register", json={
        "email": "refreshtest@hydrawatch.org",
        "password": "Password123!"
    })
    login_resp = client.post("/api/v1/auth/login", json={
        "email": "refreshtest@hydrawatch.org",
        "password": "Password123!"
    })
    refresh_token = login_resp.json()["refresh_token"]

    # Refresh token
    refresh_resp = client.post("/api/v1/auth/refresh", json={
        "refresh_token": refresh_token
    })
    assert refresh_resp.status_code == 200
    new_tokens = refresh_resp.json()
    assert "access_token" in new_tokens
    assert "refresh_token" in new_tokens

    # Invalid refresh token attempt
    invalid_refresh = client.post("/api/v1/auth/refresh", json={
        "refresh_token": "invalid-token-string"
    })
    assert invalid_refresh.status_code == 401

def test_rbac_protection(client: TestClient):
    # Register Admin (1st user) & Researcher (2nd user)
    admin_reg = client.post("/api/v1/auth/register", json={"email": "admin1@hydrawatch.org", "password": "Password123!"})
    admin_token = client.post("/api/v1/auth/login", json={"email": "admin1@hydrawatch.org", "password": "Password123!"}).json()["access_token"]

    res_reg = client.post("/api/v1/auth/register", json={"email": "researcher1@hydrawatch.org", "password": "Password123!"})
    res_token = client.post("/api/v1/auth/login", json={"email": "researcher1@hydrawatch.org", "password": "Password123!"}).json()["access_token"]

    # Admin accessing admin-only route -> 200 OK
    admin_access = client.get("/api/v1/test-admin-only", headers={"Authorization": f"Bearer {admin_token}"})
    assert admin_access.status_code == 200
    assert admin_access.json()["message"] == "Welcome Admin"

    # Researcher accessing admin-only route -> 403 Forbidden
    res_access = client.get("/api/v1/test-admin-only", headers={"Authorization": f"Bearer {res_token}"})
    assert res_access.status_code == 403
    assert "Operation not permitted" in res_access.json()["detail"]
