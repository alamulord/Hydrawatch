from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.db.session import get_db
from app.core.security import get_current_active_user, require_role
from app.models.user import User
from app.models.telemetry import Device
from app.schemas.waterbody import WaterBodyCreate, WaterBodyResponse, LocationType
from app.services.waterbody_service import (
    get_all_water_bodies,
    get_water_body_by_id,
    get_water_body_by_name,
    create_water_body
)

router = APIRouter(prefix="/water-bodies", tags=["Water Bodies"])

@router.get(
    "",
    response_model=List[WaterBodyResponse],
    summary="List all registered water bodies"
)
def list_water_bodies(
    location_type: Optional[LocationType] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns a list of all registered water bodies with optional location_type filtering.
    """
    water_bodies = get_all_water_bodies(
        db,
        location_type=location_type.value if location_type else None
    )
    
    # Attach device count per water body
    results = []
    for wb in water_bodies:
        count = db.query(Device).filter(Device.water_body_id == wb.id).count()
        wb_dict = WaterBodyResponse.model_validate(wb)
        wb_dict.device_count = count
        results.append(wb_dict)

    return results

@router.post(
    "",
    response_model=WaterBodyResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new water body (Admin/Developer role required)"
)
def register_water_body(
    wb_in: WaterBodyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "developer"]))
):
    """
    Registers a new water body. Requires Admin or Developer role.
    """
    existing = get_water_body_by_name(db, wb_in.name)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A water body with the name '{wb_in.name}' already exists."
        )

    water_body = create_water_body(db, wb_in)
    wb_res = WaterBodyResponse.model_validate(water_body)
    wb_res.device_count = 0
    return wb_res

@router.get(
    "/{water_body_id}",
    response_model=WaterBodyResponse,
    summary="Get single water body details"
)
def get_water_body(
    water_body_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns single water body metadata and device count.
    """
    wb = get_water_body_by_id(db, water_body_id)
    if not wb:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Water body not found"
        )
    count = db.query(Device).filter(Device.water_body_id == wb.id).count()
    wb_res = WaterBodyResponse.model_validate(wb)
    wb_res.device_count = count
    return wb_res
