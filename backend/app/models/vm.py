from sqlalchemy import Column, Integer, String, Text, Date, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from app.models.base import Base


class VMStatus(str, enum.Enum):
    running = "Çalışıyor"
    stopped = "Kapalı"
    maintenance = "Bakımda"
    error = "Hata"


class VMRiskLevel(str, enum.Enum):
    low = "Düşük"
    medium = "Orta"
    high = "Yüksek"
    critical = "Kritik"


class VirtualMachine(Base):
    __tablename__ = "virtual_machines"

    id = Column(Integer, primary_key=True, index=True)
    vm_name = Column(String(255), nullable=False, unique=True, index=True)
    server_name = Column(String(255), nullable=False)
    operating_system = Column(String(255), nullable=False)
    
    cpu_info = Column(String(100), nullable=True)  # e.g., "4 vCPU"
    ram_info = Column(String(100), nullable=True)  # e.g., "16 GB"
    ip_address = Column(String(45), nullable=True)  # IPv4 or IPv6
    
    last_update_date = Column(Date, nullable=True)
    last_backup_date = Column(Date, nullable=True)
    
    status = Column(SQLEnum(VMStatus), default=VMStatus.stopped)
    risk_level = Column(SQLEnum(VMRiskLevel), default=VMRiskLevel.low)
    
    description = Column(Text, nullable=True)
    
    # Audit fields
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    creator = relationship("User", foreign_keys=[created_by])
