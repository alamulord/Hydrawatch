from sqlalchemy.orm import Session
from typing import Optional, List
from app.models.telemetry import WaterBody
from app.schemas.waterbody import WaterBodyCreate

def get_water_body_by_id(db: Session, water_body_id: str) -> Optional[WaterBody]:
    """Finds a water body by UUID."""
    return db.query(WaterBody).filter(WaterBody.id == water_body_id).first()

def get_water_body_by_name(db: Session, name: str) -> Optional[WaterBody]:
    """Finds a water body by unique name."""
    return db.query(WaterBody).filter(WaterBody.name == name.strip()).first()

def get_all_water_bodies(db: Session, location_type: Optional[str] = None) -> List[WaterBody]:
    """Lists all registered water bodies with optional location_type filter."""
    query = db.query(WaterBody)
    if location_type:
        query = query.filter(WaterBody.location_type == location_type.lower())
    return query.order_by(WaterBody.name.asc()).all()

def create_water_body(db: Session, wb_in: WaterBodyCreate) -> WaterBody:
    """Creates a new water body registry entry."""
    water_body = WaterBody(
        name=wb_in.name.strip(),
        location_type=wb_in.location_type.value,
        country=wb_in.country,
        region=wb_in.region,
        latitude=wb_in.latitude,
        longitude=wb_in.longitude,
        area_km2=wb_in.area_km2,
        description=wb_in.description
    )
    db.add(water_body)
    db.commit()
    db.refresh(water_body)
    return water_body
