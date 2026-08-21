from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone
from typing import Optional, List, Tuple

from app.models.telemetry import Alert, SensorReading, Device, WaterBody
from app.schemas.alert import AlertSeverity, AlertCategory, AlertStatus
from app.services.notification_service import send_alert_email_notification

def determine_alert_details(
    reading: SensorReading,
    category: Optional[AlertCategory] = None
) -> Tuple[str, AlertSeverity, AlertCategory, str, str, str]:
    """
    Derives alert title, severity, category, plain English general summary,
    limnological scientific detail, and recommended action item.
    """
    ph = reading.ph
    turb = reading.turbidity_ntu
    do = reading.dissolved_oxygen_mg_l
    tds = reading.tds_ppm
    temp = reading.temperature_c
    kd = reading.extinction_coefficient_kd

    # Default fallback category
    if category is None:
        if turb > 30.0 or (kd is not None and kd > 1.2):
            category = AlertCategory.SECURITY_POACHING
        elif ph < 5.5 or ph > 9.0 or tds > 500.0:
            category = AlertCategory.CHEMICAL_BALANCE
        elif do < 3.5 or turb > 15.0:
            category = AlertCategory.BIOLOGICAL
        else:
            category = AlertCategory.PHYSICAL_ANOMALY

    # Determine Severity
    if do < 2.5 or ph < 4.5 or ph > 9.5 or turb > 50.0:
        severity = AlertSeverity.CRITICAL
    elif do < 4.0 or ph < 6.0 or ph > 8.8 or turb > 25.0:
        severity = AlertSeverity.HIGH
    else:
        severity = AlertSeverity.MEDIUM

    # Format Details based on Category
    if category == AlertCategory.SECURITY_POACHING:
        title = "Severe Turbidity Spike & Potential Poaching / Dredging Activity"
        gen_sum = (
            "Submarine sensors detected an abrupt turbidity increase in the water column. "
            "This sudden cloudiness is consistent with unauthorized motorized propeller dragging, illegal netting, or benthic disturbance."
        )
        sci_det = (
            f"Particulate turbidity spiked to {turb} NTU with optical extinction coefficient Kd = {kd or 'N/A'} m⁻¹. "
            f"Acoustic scattering and bottom layer suspended solids reflect mechanical disturbance of benthic sediment."
        )
        action = "Dispatch ASV autonomous patrol unit to sector coordinates and notify local eco-rangers."

    elif category == AlertCategory.CHEMICAL_BALANCE:
        title = "Chemical Imbalance & Ionic Surge Alert"
        gen_sum = (
            f"Water chemical balance has breached safe thresholds. The current pH ({ph}) or dissolved solids ({tds} ppm) "
            "indicates potential agricultural runoff or chemical discharge."
        )
        sci_det = (
            f"Carbonate equilibrium shift detected at pH {ph}. Total Dissolved Solids = {tds} ppm. "
            f"High ionic conductivity suggests localized chemical inflow or acidic runoff."
        )
        action = "Perform targeted chemical water sampling and inspect upstream inflow channels."

    elif category == AlertCategory.BIOLOGICAL:
        title = "Eutrophication Risk & Low Dissolved Oxygen Warning"
        gen_sum = (
            f"Dissolved oxygen levels have dipped to {do} mg/L. Combined with warm water ({temp}°C), "
            "conditions may support cyanobacteria micro-algae growth over the next 24 to 48 hours."
        )
        sci_det = (
            f"Dissolved Oxygen = {do} mg/L (below 4.0 mg/L aquatic baseline). Temperature = {temp}°C. "
            f"Hypoxia risk detected with potential pycnocline layer formation."
        )
        action = "Deploy micro-bubble oxygenator unit and schedule spectral chlorophyll-a scanning mission."

    else: # PHYSICAL_ANOMALY
        title = "Physical Water Temperature / Thermal Anomaly"
        gen_sum = (
            f"Water temperature ({temp}°C) is outside normal baseline bounds for this ecosystem."
        )
        sci_det = f"Thermal sensor registered {temp}°C. Epilimnion-hypolimnion temperature delta exceeds normal seasonal threshold."
        action = "Verify thermal sensor calibration and monitor vertical depth profile."

    return title, severity, category, gen_sum, sci_det, action

def create_alert_for_anomaly(
    db: Session,
    reading: SensorReading,
    device: Device,
    category: Optional[AlertCategory] = None
) -> Alert:
    """
    Creates an Alert record in DB for an anomaly reading and sends SendGrid email notification.
    """
    title, severity, alert_cat, gen_sum, sci_det, action = determine_alert_details(reading, category)

    alert = Alert(
        reading_id=reading.id,
        device_id=device.id,
        water_body_id=device.water_body_id,
        title=title,
        severity=severity.value,
        category=alert_cat.value,
        general_summary=gen_sum,
        scientific_detail=sci_det,
        action_item=action,
        status=AlertStatus.ACTIVE.value
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)

    # Trigger email notification for High / Critical alerts
    if severity in [AlertSeverity.HIGH, AlertSeverity.CRITICAL]:
        water_body_name = device.water_body.name if device.water_body else "Unassigned Water Body"
        send_alert_email_notification(
            alert=alert,
            device_serial=device.serial_number,
            water_body_name=water_body_name
        )

    return alert

def get_all_alerts(
    db: Session,
    severity: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    device_id: Optional[str] = None,
    water_body_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
) -> List[Alert]:
    """Lists alerts with optional filters and pagination."""
    query = db.query(Alert)

    if severity:
        query = query.filter(Alert.severity == severity)
    if category:
        query = query.filter(Alert.category == category)
    if status:
        query = query.filter(Alert.status == status)
    if device_id:
        query = query.filter(Alert.device_id == device_id)
    if water_body_id:
        query = query.filter(Alert.water_body_id == water_body_id)

    return query.order_by(Alert.created_at.desc()).offset(offset).limit(limit).all()

def get_alert_by_id(db: Session, alert_id: str) -> Optional[Alert]:
    """Finds an alert by UUID."""
    return db.query(Alert).filter(Alert.id == alert_id).first()

def acknowledge_alert(db: Session, alert_id: str, user_id: str) -> Optional[Alert]:
    """Acknowledges an active alert."""
    alert = get_alert_by_id(db, alert_id)
    if not alert:
        return None

    alert.status = AlertStatus.ACKNOWLEDGED.value
    alert.acknowledged_by_user_id = user_id
    alert.acknowledged_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    return alert

def resolve_alert(db: Session, alert_id: str, user_id: str, resolution_notes: str) -> Optional[Alert]:
    """Resolves an alert with resolution notes."""
    alert = get_alert_by_id(db, alert_id)
    if not alert:
        return None

    alert.status = AlertStatus.RESOLVED.value
    alert.resolved_by_user_id = user_id
    alert.resolved_at = datetime.now(timezone.utc)
    alert.resolution_notes = resolution_notes
    db.commit()
    db.refresh(alert)
    return alert

def get_alert_stats(db: Session, device_id: Optional[str] = None, water_body_id: Optional[str] = None) -> dict:
    """Calculates aggregated alert statistics."""
    query = db.query(Alert)
    if device_id:
        query = query.filter(Alert.device_id == device_id)
    if water_body_id:
        query = query.filter(Alert.water_body_id == water_body_id)

    total = query.count()
    active_count = query.filter(Alert.status == AlertStatus.ACTIVE.value).count()
    acknowledged_count = query.filter(Alert.status == AlertStatus.ACKNOWLEDGED.value).count()
    resolved_count = query.filter(Alert.status == AlertStatus.RESOLVED.value).count()

    critical_count = query.filter(Alert.severity == AlertSeverity.CRITICAL.value).count()
    high_count = query.filter(Alert.severity == AlertSeverity.HIGH.value).count()
    medium_count = query.filter(Alert.severity == AlertSeverity.MEDIUM.value).count()
    low_count = query.filter(Alert.severity == AlertSeverity.LOW.value).count()

    # Category counts
    bio_count = query.filter(Alert.category == AlertCategory.BIOLOGICAL.value).count()
    sec_count = query.filter(Alert.category == AlertCategory.SECURITY_POACHING.value).count()
    chem_count = query.filter(Alert.category == AlertCategory.CHEMICAL_BALANCE.value).count()
    phys_count = query.filter(Alert.category == AlertCategory.PHYSICAL_ANOMALY.value).count()

    return {
        "total_alerts": total,
        "active_count": active_count,
        "acknowledged_count": acknowledged_count,
        "resolved_count": resolved_count,
        "critical_count": critical_count,
        "high_count": high_count,
        "medium_count": medium_count,
        "low_count": low_count,
        "by_category": {
            AlertCategory.BIOLOGICAL.value: bio_count,
            AlertCategory.SECURITY_POACHING.value: sec_count,
            AlertCategory.CHEMICAL_BALANCE.value: chem_count,
            AlertCategory.PHYSICAL_ANOMALY.value: phys_count
        }
    }
