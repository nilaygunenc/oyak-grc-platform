from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class IncidentType(str, Enum):
    cyber_attack        = "cyber_attack"
    data_breach         = "data_breach"
    service_outage      = "service_outage"
    unauthorized_access = "unauthorized_access"
    malware             = "malware"
    phishing            = "phishing"
    other               = "other"


class IncidentSeverity(str, Enum):
    critical = "critical"
    high     = "high"
    medium   = "medium"
    low      = "low"


class IncidentStatus(str, Enum):
    new          = "new"
    investigating = "investigating"
    contained    = "contained"
    resolved     = "resolved"
    closed       = "closed"


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------

class IncidentCreate(BaseModel):
    incident_type:    IncidentType
    title:            str = Field(..., min_length=1, max_length=500)
    description:      Optional[str] = None
    severity:         IncidentSeverity
    status:           IncidentStatus = IncidentStatus.new
    assigned_to:      Optional[int]  = None
    response_team:    Optional[str]  = Field(None, description="Virgülle ayrılmış kişi adları")
    resolution_notes: Optional[str]  = None


class IncidentUpdate(BaseModel):
    incident_type:    Optional[IncidentType]    = None
    title:            Optional[str]             = Field(None, min_length=1, max_length=500)
    description:      Optional[str]             = None
    severity:         Optional[IncidentSeverity] = None
    status:           Optional[IncidentStatus]   = None
    assigned_to:      Optional[int]             = None
    response_team:    Optional[str]             = None
    resolution_notes: Optional[str]             = None
    resolved_at:      Optional[datetime]        = None


# ---------------------------------------------------------------------------
# Response Schemas
# ---------------------------------------------------------------------------

class UserBrief(BaseModel):
    id:        int
    username:  str
    full_name: Optional[str]

    class Config:
        from_attributes = True


class IncidentResponse(BaseModel):
    id:               int
    incident_type:    str
    title:            str
    description:      Optional[str]
    severity:         str
    status:           str
    assigned_to:      Optional[int]
    response_team:    Optional[str]
    resolution_notes: Optional[str]
    resolved_at:      Optional[datetime]
    reporter:         Optional[UserBrief]
    assignee:         Optional[UserBrief]
    created_at:       datetime
    updated_at:       datetime

    class Config:
        from_attributes = True


class IncidentListResponse(BaseModel):
    total: int
    items: list[IncidentResponse]


class IncidentSummary(BaseModel):
    total:            int
    new_count:        int
    investigating:    int
    resolved_count:   int
    critical_count:   int
    high_count:       int
    by_type:          dict[str, int]
