from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class ClassificationName(str, Enum):
    low = "Düşük"
    medium = "Orta"
    high = "Yüksek"
    very_high = "Çok Yüksek"


class BackupType(str, Enum):
    azure_backup = "Azure Backup"
    veeam_backup = "Veeam Backup"
    acronis_backup = "Acronis Backup"
    commvault = "Commvault"
    veritas_netbackup = "Veritas NetBackup"
    other = "Diğer"


class BackupFrequency(str, Enum):
    daily = "Günlük"
    weekly = "Haftalık"
    monthly = "Aylık"
    hourly = "Saatlik"
    real_time = "Gerçek Zamanlı"


# Request Schemas
class BackupCreate(BaseModel):
    classification_code: int = Field(..., ge=2, le=5, description="2, 3, 4 veya 5")
    classification_name: ClassificationName
    server_name: str
    ip_address: Optional[str] = None
    backup_type: BackupType
    backup_target_server: Optional[str] = None
    retention_period_days: Optional[int] = Field(None, ge=1, description="Saklama süresi (gün)")
    frequency: BackupFrequency
    location: Optional[str] = None
    responsible_person: Optional[str] = None
    description: Optional[str] = None


class BackupUpdate(BaseModel):
    classification_code: Optional[int] = Field(None, ge=2, le=5)
    classification_name: Optional[ClassificationName] = None
    server_name: Optional[str] = None
    ip_address: Optional[str] = None
    backup_type: Optional[BackupType] = None
    backup_target_server: Optional[str] = None
    retention_period_days: Optional[int] = Field(None, ge=1)
    frequency: Optional[BackupFrequency] = None
    location: Optional[str] = None
    responsible_person: Optional[str] = None
    description: Optional[str] = None


# Response Schemas
class BackupResponse(BaseModel):
    id: int
    classification_code: int
    classification_name: str
    server_name: str
    ip_address: Optional[str]
    backup_type: str
    backup_target_server: Optional[str]
    retention_period_days: Optional[int]
    frequency: str
    location: Optional[str]
    responsible_person: Optional[str]
    description: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BackupListResponse(BaseModel):
    total: int
    items: list[BackupResponse]


# ---------------------------------------------------------------------------
# Excel Import / Export Şemaları
# ---------------------------------------------------------------------------

class BackupImportRow(BaseModel):
    """
    Excel'den satır satır okunan ham veriyi doğrulamak için kullanılan şema.
    Esnek doğrulama — serbest metin değerler normalize edildikten sonra gelir.
    """
    classification_code: int = Field(..., ge=1, le=100, description="Sınıflandırma kodu (sayısal)")
    classification_name: str = Field(..., min_length=1, max_length=255)
    server_name: str = Field(..., min_length=1, max_length=255)
    ip_address: Optional[str] = Field(None, max_length=45)
    backup_type: str = Field(..., min_length=1, max_length=100)
    backup_target_server: Optional[str] = Field(None, max_length=255)
    retention_period_days: Optional[int] = Field(None, ge=1)
    frequency: str = Field(..., min_length=1, max_length=100)
    location: Optional[str] = Field(None, max_length=500)
    responsible_person: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None


class ImportRowError(BaseModel):
    """Tek bir satırdaki doğrulama hatasını temsil eder."""
    row: int = Field(..., description="Excel'deki satır numarası (1'den başlar, başlık hariç)")
    errors: list[str]


class BackupImportResponse(BaseModel):
    """POST /api/v1/backups/import yanıt şeması."""
    success_count: int = Field(..., description="Başarıyla eklenen kayıt sayısı")
    error_count: int = Field(..., description="Hatalı / atlandı kayıt sayısı")
    errors: list[ImportRowError] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Yedekleme Geçmişi (BackupLog) Şemaları
# ---------------------------------------------------------------------------

class BackupLogStatus(str, Enum):
    success = "Başarılı"
    failed  = "Başarısız"
    skipped = "Atlandı"
    running = "Devam Ediyor"


class BackupLogCreate(BaseModel):
    """Yeni log kaydı oluşturmak için — technician_name JWT'den otomatik alınır."""
    operation_date: datetime = Field(
        default_factory=datetime.utcnow,
        description="Yedekleme işlem tarihi",
    )
    status: BackupLogStatus = Field(..., description="Başarılı / Başarısız / Atlandı")
    notes: Optional[str] = Field(None, description="Açıklama / hata mesajı")


class BackupLogUpdate(BaseModel):
    """Log kaydını güncellemek için (kısmi güncelleme)."""
    status: Optional[BackupLogStatus] = None
    technician_name: Optional[str] = Field(None, max_length=255)
    notes: Optional[str] = None


class BackupLogResponse(BaseModel):
    """Log kaydı okuma şeması."""
    id: int
    backup_id: int
    operation_date: datetime
    status: str
    technician_name: Optional[str]
    notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class BackupLogListResponse(BaseModel):
    total: int
    items: list[BackupLogResponse]
