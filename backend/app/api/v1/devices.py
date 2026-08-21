from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.db.session import get_db
from app.core.security import get_current_active_user, require_role
from app.models.user import User
from app.models.telemetry import WaterBody
from app.schemas.device import (
    DeviceRegister,
    DeviceRegisterResponse,
    DeviceResponse,
    DeviceStatusUpdate,
    DeviceDiagnostics,
    DeviceStatus,
    DeviceType
)
from app.services.device_service import (
    get_all_devices,
    get_device_by_id,
    get_device_by_serial,
    register_device,
    update_device_status,
    get_device_diagnostics
)

router = APIRouter(prefix="/devices", tags=["Devices"])

@router.get(
    "",
    response_model=List[DeviceResponse],
    summary="List all registered devices"
)
def list_devices(
    status: Optional[DeviceStatus] = None,
    water_body_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns all registered hardware devices with optional status & water body filters.
    """
    devices = get_all_devices(
        db,
        status=status.value if status else None,
        water_body_id=water_body_id
    )

    results = []
    for dev in devices:
        res = DeviceResponse.model_validate(dev)
        if dev.water_body:
            res.water_body_name = dev.water_body.name
        results.append(res)

    return results

@router.post(
    "/register",
    response_model=DeviceRegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new hardware device & issue API key (Admin/Developer role required)"
)
def register_new_device(
    device_in: DeviceRegister,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "developer"]))
):
    """
    Registers a new ASV vessel, buoy, or handheld probe.
    Generates a secure `HW-KEY-...` device API key and returns it ONCE.
    Stores only the SHA-256 hash of the API key in the database.
    """
    existing = get_device_by_serial(db, device_in.serial_number)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A device with serial number '{device_in.serial_number}' is already registered."
        )

    if device_in.water_body_id:
        wb = db.query(WaterBody).filter(WaterBody.id == device_in.water_body_id).first()
        if not wb:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Specified water body does not exist."
            )

    device, raw_api_key = register_device(db, device_in)

    res = DeviceRegisterResponse(
        id=device.id,
        serial_number=device.serial_number,
        device_type=DeviceType(device.device_type),
        water_body_id=device.water_body_id,
        firmware_version=device.firmware_version,
        status=DeviceStatus(device.status),
        api_key=raw_api_key,
        created_at=device.created_at
    )
    return res

@router.get(
    "/{device_id}",
    response_model=DeviceResponse,
    summary="Get single device details"
)
def get_device(
    device_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns single device metadata.
    """
    device = get_device_by_id(db, device_id)
    if not device:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found"
        )
    res = DeviceResponse.model_validate(device)
    if device.water_body:
        res.water_body_name = device.water_body.name
    return res

@router.patch(
    "/{device_id}/status",
    response_model=DeviceResponse,
    summary="Update device operational status (Admin/Developer role required)"
)
def update_status(
    device_id: str,
    status_in: DeviceStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "developer"]))
):
    """
    Updates device status (e.g. active -> calibrating / error / inactive).
    """
    updated_device = update_device_status(db, device_id, status_in.status)
    if not updated_device:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found"
        )
    res = DeviceResponse.model_validate(updated_device)
    if updated_device.water_body:
        res.water_body_name = updated_device.water_body.name
    return res

@router.get(
    "/{device_id}/diagnostics",
    response_model=DeviceDiagnostics,
    summary="Get device hardware health & telemetry diagnostics"
)
def get_diagnostics(
    device_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns hardware health diagnostics including online status, total telemetry count, and latest WQI.
    """
    diagnostics = get_device_diagnostics(db, device_id)
    if not diagnostics:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found"
        )
    return diagnostics
