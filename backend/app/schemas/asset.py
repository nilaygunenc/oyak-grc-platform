from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class AssetType(str, Enum):
    server         = "server"
    scada          = "scada"
    software       = "software"
    network_device = "network_device"
    data           = "data"
    workstation    = "workstation"
    mobile         = "mobile"
    cloud          = "cloud"
    other          = "other"


class AssetCriticality(str, Enum):
    critical = "critical"
    high     = "high"
    medium   = "medium"
    low      = "low"


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------

class AssetCreate(BaseModel):
    asset_type:  AssetType
    name:        str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    location:    Optional[str] = Field(None, max_length=255)
    criticality: AssetCriticality = AssetCriticality.medium
    owner_id:    Optional[int] = None


class AssetUpdate(BaseModel):
    asset_type:  Optional[AssetType]        = None
    name:        Optional[str]              = Field(None, min_length=1, max_length=255)
    description: Optional[str]             = None
    location:    Optional[str]             = Field(None, max_length=255)
    criticality: Optional[AssetCriticality] = None
    owner_id:    Optional[int]             = None


# ---------------------------------------------------------------------------
# Response Schemas
# ---------------------------------------------------------------------------

class UserBrief(BaseModel):
    id:        int
    username:  str
    full_name: Optional[str]

    class Config:
        from_attributes = True


class RiskBrief(BaseModel):
    id:         int
    title:      str
    risk_score: int
    risk_level: str
    status:     str

    class Config:
        from_attributes = True


class AssetResponse(BaseModel):
    id:           int
    asset_type:   str
    name:         str
    description:  Optional[str]
    location:     Optional[str]
    criticality:  str
    owner:        Optional[UserBrief]
    created_at:   datetime
    updated_at:   datetime

    class Config:
        from_attributes = True


class AssetDetailResponse(AssetResponse):
    """Eşlenmiş riskler de dahil detaylı yanıt."""
    risks: list[RiskBrief] = []

    class Config:
        from_attributes = True


class AssetListResponse(BaseModel):
    total: int
    items: list[AssetResponse]


class AssetSummary(BaseModel):
    total:              int
    critical_count:     int
    high_count:         int
    medium_count:       int
    low_count:          int
    by_type:            dict[str, int]
