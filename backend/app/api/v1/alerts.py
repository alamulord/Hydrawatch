from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.db.session import get_db
from app.core.security import get_current_active_user
from app.models.user import User
from app.schemas.alert import (
    AlertResponse,
    AlertResolveRequest,
    AlertStatsResponse,
    AlertSeverity,
    AlertCategory,
    AlertStatus
)
from app.services.alert_service import (
    get_all_alerts,
    get_alert_by_id,
    acknowledge_alert,
    resolve_alert,
    get_alert_stats
)

router = APIRouter(prefix="/alerts", tags=["Alerts"])

@router.get("", response_model=List[AlertResponse], summary="List environmental alerts")
def list_alerts(
    severity: Optional[AlertSeverity] = None,
    category: Optional[AlertCategory] = None,
    status: Optional[AlertStatus] = None,
    device_id: Optional[str] = None,
    water_body_id: Optional[str] = None,
    limit: int = Query(default=50, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns environmental alerts filtered by severity, category, status, device, or water body.
    """
    alerts = get_all_alerts(
        db,
        severity=severity.value if severity else None,
        category=category.value if category else None,
        status=status.value if status else None,
        device_id=device_id,
        water_body_id=water_body_id,
        limit=limit,
        offset=offset
    )

    results = []
    for a in alerts:
        res = AlertResponse.model_validate(a)
        if a.device:
            res.serial_number = a.device.serial_number
        if a.water_body:
            res.water_body_name = a.water_body.name
        if a.acknowledged_by:
            res.acknowledged_by_user_name = a.acknowledged_by.full_name or a.acknowledged_by.email
        if a.resolved_by:
            res.resolved_by_user_name = a.resolved_by.full_name or a.resolved_by.email
        results.append(res)

    return results

@router.get("/stats", response_model=AlertStatsResponse, summary="Get summary alert statistics")
def get_stats(
    device_id: Optional[str] = None,
    water_body_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns aggregated alert statistics (active, acknowledged, resolved, critical/high counts, by category).
    """
    stats = get_alert_stats(db, device_id=device_id, water_body_id=water_body_id)
    return stats

@router.get("/{alert_id}", response_model=AlertResponse, summary="Get single alert details")
def get_alert(
    alert_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns details for a single alert.
    """
    alert = get_alert_by_id(db, alert_id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )
    res = AlertResponse.model_validate(alert)
    if alert.device:
        res.serial_number = alert.device.serial_number
    if alert.water_body:
        res.water_body_name = alert.water_body.name
    if alert.acknowledged_by:
        res.acknowledged_by_user_name = alert.acknowledged_by.full_name or alert.acknowledged_by.email
    if alert.resolved_by:
        res.resolved_by_user_name = alert.resolved_by.full_name or alert.resolved_by.email
    return res

@router.post("/{alert_id}/acknowledge", response_model=AlertResponse, summary="Acknowledge active alert")
def acknowledge(
    alert_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Marks an alert as acknowledged by the current authenticated user.
    """
    alert = acknowledge_alert(db, alert_id, current_user.id)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )
    res = AlertResponse.model_validate(alert)
    if alert.device:
        res.serial_number = alert.device.serial_number
    if alert.water_body:
        res.water_body_name = alert.water_body.name
    if alert.acknowledged_by:
        res.acknowledged_by_user_name = alert.acknowledged_by.full_name or alert.acknowledged_by.email
    return res

@router.post("/{alert_id}/resolve", response_model=AlertResponse, summary="Resolve alert with resolution notes")
def resolve(
    alert_id: str,
    req_in: AlertResolveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Marks an alert as resolved, recording resolution notes and current user timestamp.
    """
    alert = resolve_alert(db, alert_id, current_user.id, req_in.resolution_notes)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )
    res = AlertResponse.model_validate(alert)
    if alert.device:
        res.serial_number = alert.device.serial_number
    if alert.water_body:
        res.water_body_name = alert.water_body.name
    if alert.resolved_by:
        res.resolved_by_user_name = alert.resolved_by.full_name or alert.resolved_by.email
    return res
