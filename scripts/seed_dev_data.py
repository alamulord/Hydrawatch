import os
import sys
import hashlib
from datetime import datetime, timezone

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.db.session import SessionLocal, Base, engine
from app.models.user import User, UserRole
from app.models.telemetry import WaterBody, Device
from app.core.security import get_password_hash

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # 1. Admin User
    admin = db.query(User).filter(User.email == "admin@hydrawatch.org").first()
    if not admin:
        admin = User(
            email="admin@hydrawatch.org",
            hashed_password=get_password_hash("Password123!"),
            full_name="System Admin",
            role=UserRole.ADMIN,
            is_active=True
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        print("[+] Created Admin User: admin@hydrawatch.org / Password123!")

    # 2. Water Body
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
        print("[+] Created Water Body: Lake Chivero")

    # 3. Hardware Device for Simulator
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
        print(f"[+] Registered Device '{dev_serial}' with API Key '{raw_api_key}'")

    db.close()
    print("=== Development Data Seeding Complete ===")

if __name__ == "__main__":
    seed()
