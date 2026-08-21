import hashlib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.auth import router as auth_router
from app.api.v1.waterbodies import router as water_bodies_router
from app.api.v1.devices import router as devices_router
from app.api.v1.telemetry import router as telemetry_router
from app.api.v1.alerts import router as alerts_router
from app.routers.reports import router as reports_router
from app.db.session import engine, Base, SessionLocal
from app.models.user import User, UserRole
from app.models.telemetry import WaterBody, Device
from app.core.security import get_password_hash

# Create tables on startup for local dev / MVP
Base.metadata.create_all(bind=engine)

def seed_initial_data():
    db = SessionLocal()
    try:
        # 1. Ensure Admin User exists
        admin = db.query(User).filter(User.email == "admin@hydrawatch.org").first()
        if not admin:
            admin = User(
                email="admin@hydrawatch.org",
                hashed_password=get_password_hash("Password123!"),
                full_name="System Administrator",
                role=UserRole.ADMIN,
                is_active=True
            )
            db.add(admin)
            db.commit()

        # 2. Ensure Target Water Body exists
        wb = db.query(WaterBody).filter(WaterBody.name == "Lake Chivero").first()
        if not wb:
            wb = WaterBody(
                name="Lake Chivero",
                location_type="lake",
                country="Zimbabwe",
                region="Mashonaland West",
                latitude=-17.9012,
                longitude=30.7945,
                area_km2=26.5,
                description="Primary reservoir providing drinking water to the Harare Metropolitan Area."
            )
            db.add(wb)
            db.commit()
            db.refresh(wb)

        # 3. Ensure Hardware Device & API Key exist
        dev_serial = "HW-ASV-PROD-001"
        raw_api_key = "HW-KEY-dd2ef46e8371082135770e97cbe44838e60ae736"
        key_hash = hashlib.sha256(raw_api_key.encode('utf-8')).hexdigest()

        device = db.query(Device).filter(Device.serial_number == dev_serial).first()
        if not device:
            device = Device(
                serial_number=dev_serial,
                device_type="asv_vessel",
                water_body_id=wb.id,
                firmware_version="1.0.0",
                status="active",
                api_key_hash=key_hash
            )
            db.add(device)
            db.commit()
    except Exception as e:
        db.rollback()
        print(f"[!] Warning during initial data seed: {e}")
    finally:
        db.close()

# Execute automatic database seed
seed_initial_data()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "https://hydrawatch.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/healthz", tags=["System"])
def healthz():
    return {
        "status": "healthy",
        "database": "connected",
        "version": settings.VERSION
    }

app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(water_bodies_router, prefix=settings.API_V1_STR)
app.include_router(devices_router, prefix=settings.API_V1_STR)
app.include_router(telemetry_router, prefix=settings.API_V1_STR)
app.include_router(alerts_router, prefix=settings.API_V1_STR)
app.include_router(reports_router, prefix=settings.API_V1_STR)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
