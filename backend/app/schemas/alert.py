from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime
from enum import Enum

class AlertSeverity(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"

class AlertCategory(str, Enum):
    BIOLOGICAL = "Biological"
    SECURITY_POACHING = "Security / Human Activity"
    CHEMICAL_BALANCE = "Chemical Balance"
    PHYSICAL_ANOMALY = "Physical Anomaly"

class AlertStatus(str, Enum):
    ACTIVE = "active"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"

class AlertResponse(BaseModel):
    id: str
    reading_id: str
    device_id: str
    serial_number: Optional[str] = None
    water_body_id: Optional[str] = None
    water_body_name: Optional[str] = None

    title: str
    severity: AlertSeverity
    category: AlertCategory
    general_summary: str
    scientific_detail: str
    action_item: str
    status: AlertStatus

    acknowledged_by_user_id: Optional[str] = None
    acknowledged_by_user_name: Optional[str] = None
    acknowledged_at: Optional[datetime] = None

    resolved_by_user_id: Optional[str] = None
    resolved_by_user_name: Optional[str] = None
    resolved_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AlertResolveRequest(BaseModel):
    resolution_notes: str = Field(..., min_length=3, description="Details explaining how the alert was investigated & resolved.")

class AlertStatsResponse(BaseModel):
    total_alerts: int
    active_count: int
    acknowledged_count: int
    resolved_count: int
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int
    by_category: dict
