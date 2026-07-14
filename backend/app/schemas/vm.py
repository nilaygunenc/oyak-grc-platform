from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from enum import Enum


class VMStatus(str, Enum):
    running = "Çalışıyor"
    stopped = "Kapalı"
    maintenance = "Bakımda"
    error = "Hata"


class VMRiskLevel(str, Enum):
    low = "Düşük"
    medium = "Orta"
    high = "Yüksek"
    critical = "Kritik"


# Request Schemas
class VMCreate(BaseModel):
    vm_name: str
    server_name: str
    operating_system: str
    cpu_info: Optional[str] = None
    ram_info: Optional[str] = None
    ip_address: Optional[str] = None
    last_update_date: Optional[date] = None
    last_backup_date: Optional[date] = None
    status: VMStatus = VMStatus.stopped
    risk_level: VMRiskLevel = VMRiskLevel.low
    description: Optional[str] = None


class VMUpdate(BaseModel):
    vm_name: Optional[str] = None
    server_name: Optional[str] = None
    operating_system: Optional[str] = None
    cpu_info: Optional[str] = None
    ram_info: Optional[str] = None
    ip_address: Optional[str] = None
    last_update_date: Optional[date] = None
    last_backup_date: Optional[date] = None
    status: Optional[VMStatus] = None
    risk_level: Optional[VMRiskLevel] = None
    description: Optional[str] = None


# Response Schemas
class VMResponse(BaseModel):
    id: int
    vm_name: str
    server_name: str
    operating_system: str
    cpu_info: Optional[str]
    ram_info: Optional[str]
    ip_address: Optional[str]
    last_update_date: Optional[date]
    last_backup_date: Optional[date]
    status: str
    risk_level: str
    description: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class VMListResponse(BaseModel):
    total: int
    items: list[VMResponse]
