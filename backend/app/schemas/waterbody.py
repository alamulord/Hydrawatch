from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime
from enum import Enum

class LocationType(str, Enum):
    LAKE = "lake"
    RIVER = "river"
    DAM = "dam"
    RESERVOIR = "reservoir"
    WETLAND = "wetland"

class WaterBodyBase(BaseModel):
    name: str = Field(description="Unique name of the water body")
    location_type: LocationType = Field(default=LocationType.LAKE)
    country: str = Field(default="Zimbabwe")
    region: Optional[str] = None
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    area_km2: Optional[float] = Field(default=None, ge=0)
    description: Optional[str] = None

class WaterBodyCreate(WaterBodyBase):
    pass

class WaterBodyResponse(WaterBodyBase):
    id: str
    created_at: datetime
    device_count: Optional[int] = 0

    model_config = ConfigDict(from_attributes=True)
