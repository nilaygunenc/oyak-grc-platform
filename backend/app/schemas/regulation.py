from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum


class ComplianceStatus(str, Enum):
    compliant = "compliant"
    partially_compliant = "partially_compliant"
    non_compliant = "non_compliant"


class FrameworkName(str, Enum):
    iso_27001 = "ISO 27001"
    kvkk = "KVKK"
    spk = "SPK"
    epdk = "EPDK"


# --- Request Schemas ---

class RegulationCreate(BaseModel):
    framework_name: str
    article_number: str
    title: str
    description: Optional[str] = None
    compliance_status: ComplianceStatus = ComplianceStatus.non_compliant


class RegulationUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    compliance_status: Optional[ComplianceStatus] = None


# --- Response Schemas ---

class RegulationResponse(BaseModel):
    id: int
    framework_name: str
    article_number: str
    title: str
    description: Optional[str]
    compliance_status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class RegulationListResponse(BaseModel):
    total: int
    items: list[RegulationResponse]


class ComplianceSummaryItem(BaseModel):
    framework_name: str
    total: int
    compliant: int
    partially_compliant: int
    non_compliant: int
    compliance_percentage: float


class ComplianceSummaryResponse(BaseModel):
    frameworks: list[ComplianceSummaryItem]
    overall_percentage: float
