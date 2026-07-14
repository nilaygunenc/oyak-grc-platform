from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from app.models.base import Base


class ClassificationCode(int, enum.Enum):
    """Sınıflandırma Kodu"""
    two = 2
    three = 3
    four = 4
    five = 5


class ClassificationName(str, enum.Enum):
    """Sınıflandırma Adı"""
    low = "Düşük"
    medium = "Orta"
    high = "Yüksek"
    very_high = "Çok Yüksek"


class BackupType(str, enum.Enum):
    """Yedekleme Tipi"""
    azure_backup = "Azure Backup"
    veeam_backup = "Veeam Backup"
    acronis_backup = "Acronis Backup"
    commvault = "Commvault"
    veritas_netbackup = "Veritas NetBackup"
    other = "Diğer"


class BackupFrequency(str, enum.Enum):
    """Yedekleme Sıklığı"""
    daily = "Günlük"
    weekly = "Haftalık"
    monthly = "Aylık"
    hourly = "Saatlik"
    real_time = "Gerçek Zamanlı"


class BackupLogStatus(str, enum.Enum):
    """Yedekleme İşlem Durumu"""
    success   = "Başarılı"
    failed    = "Başarısız"
    skipped   = "Atlandı"
    running   = "Devam Ediyor"


class Backup(Base):
    __tablename__ = "backups"

    id = Column(Integer, primary_key=True, index=True)
    
    # Sınıflandırma
    classification_code = Column(Integer, nullable=False, comment="2, 3, 4 veya 5")
    classification_name = Column(SQLEnum(ClassificationName), nullable=False)
    
    # Sunucu Bilgileri
    server_name = Column(String(255), nullable=False, index=True)
    ip_address = Column(String(45), nullable=True)  # IPv4 or IPv6
    
    # Yedekleme Detayları
    backup_type = Column(SQLEnum(BackupType), nullable=False)
    backup_target_server = Column(String(255), nullable=True, comment="Yedeklendiği sunucu")
    retention_period_days = Column(Integer, nullable=True, comment="Saklama süresi (gün)")
    frequency = Column(SQLEnum(BackupFrequency), nullable=False)
    location = Column(String(500), nullable=True, comment="Fiziksel veya mantıksal lokasyon")
    
    # Sorumlu
    responsible_person = Column(String(255), nullable=True, comment="Sorumlu kişi")
    
    # Notlar
    description = Column(Text, nullable=True)
    
    # Audit fields
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    creator = relationship("User", foreign_keys=[created_by])

    # Bir backup kaydına ait tüm log geçmişi (1 → N)
    logs = relationship(
        "BackupLog",
        back_populates="backup",
        cascade="all, delete-orphan",
        order_by="BackupLog.operation_date.desc()",
    )


class BackupLog(Base):
    """
    Yedekleme Geçmişi (backup_logs)
    --------------------------------
    Her Backup kaydına ait çalışma geçmişini tutar.
    İlişki: backups.id  ──< backup_logs.backup_id   (One-to-Many)
    """
    __tablename__ = "backup_logs"

    id = Column(Integer, primary_key=True, index=True)

    # FK → backups.id
    backup_id = Column(
        Integer,
        ForeignKey("backups.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        comment="Hangi yedekleme tanımına ait",
    )

    # İşlem bilgileri
    operation_date = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        index=True,
        comment="Yedekleme işleminin gerçekleştiği tarih/saat",
    )
    status = Column(
        SQLEnum(BackupLogStatus),
        nullable=False,
        default=BackupLogStatus.success,
        index=True,
        comment="Başarılı / Başarısız / Atlandı / Devam Ediyor",
    )
    technician_name = Column(
        String(255),
        nullable=True,
        comment="İşlemi gerçekleştiren teknisyen",
    )
    notes = Column(
        Text,
        nullable=True,
        comment="Hata mesajı, açıklama vb.",
    )

    # Audit
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    backup = relationship("Backup", back_populates="logs")
