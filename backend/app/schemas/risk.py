from pydantic import BaseModel, field_validator
from typing import Optional
from datetime import datetime
from enum import Enum


class RiskStatus(str, Enum):
    open = "open"
    mitigating = "mitigating"
    accepted = "accepted"
    closed = "closed"


class RiskLevel(str, Enum):
    critical = "critical"
    high = "high"
    medium = "medium"
    low = "low"


# --- Request Schemas ---

class RiskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    threat: Optional[str] = None
    vulnerability: Optional[str] = None
    impact: int
    likelihood: int
    status: RiskStatus = RiskStatus.open
    owner_id: Optional[int] = None

    @field_validator("impact", "likelihood")
    @classmethod
    def score_range(cls, v: int) -> int:
        if not 1 <= v <= 5:
            raise ValueError("Value must be between 1 and 5")
        return v


class RiskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    threat: Optional[str] = None
    vulnerability: Optional[str] = None
    impact: Optional[int] = None
    likelihood: Optional[int] = None
    status: Optional[RiskStatus] = None
    owner_id: Optional[int] = None

    @field_validator("impact", "likelihood", mode="before")
    @classmethod
    def score_range(cls, v):
        if v is not None and not 1 <= v <= 5:
            raise ValueError("Value must be between 1 and 5")
        return v


# --- Response Schemas ---

class RegulationBrief(BaseModel):
    id: int
    framework_name: str
    article_number: str
    title: str
    compliance_status: str

    class Config:
        from_attributes = True


class PolicyBrief(BaseModel):
    id: int
    title: str
    version: str
    status: str

    class Config:
        from_attributes = True


class AssetBrief(BaseModel):
    id: int
    name: str
    asset_type: str
    criticality: str

    class Config:
        from_attributes = True


class UserBrief(BaseModel):
    id: int
    username: str
    full_name: Optional[str]

    class Config:
        from_attributes = True


class RiskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    threat: Optional[str]
    vulnerability: Optional[str]
    impact: int
    likelihood: int
    risk_score: int
    risk_level: str
    status: str
    owner: Optional[UserBrief]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class RiskDetailResponse(RiskResponse):
    """Extended response with all mapped entities."""
    regulations: list[RegulationBrief] = []
    policies: list[PolicyBrief] = []
    assets: list[AssetBrief] = []

    class Config:
        from_attributes = True


class RiskListResponse(BaseModel):
    total: int
    items: list[RiskResponse]
