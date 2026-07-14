from sqlalchemy import Column, Integer, String, Text, Date, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class Finding(Base, AuditMixin):
    __tablename__ = "findings"

    id = Column(Integer, primary_key=True, index=True)

    # --- Sütun sırası Excel tablosundaki sırayla birebir eşleşir ---

    pgadmin_no             = Column(String(100),  nullable=True,  comment="No")
    audit                  = Column(String(100),  nullable=True,  comment="Denetim",             index=True)
    code                   = Column(String(100),  nullable=True,  comment="Kod")
    record_key             = Column(String(100),  nullable=True,  comment="Kayıt Anahtarı")
    audit_type             = Column(String(50),   nullable=False, comment="IT Kategori (Denetim Tipi: internal/external)", index=True, default="internal")
    it_category            = Column(String(255),  nullable=True,  comment="IT Kategori")
    finding_category       = Column(String(255),  nullable=True,  comment="Bulgu Kategori")
    finding_risk           = Column(Text,         nullable=True,  comment="Bulgu / Risk")
    recommendation         = Column(Text,         nullable=True,  comment="Öneri / Hedef")
    action                 = Column(Text,         nullable=True,  comment="Aksiyon")
    severity               = Column(String(50),   nullable=False, comment="Risk Seviye (severity)", index=True, default="medium")
    risk_level             = Column(String(50),   nullable=True,  comment="Risk Seviye (label)")
    deadline_group         = Column(String(100),  nullable=True,  comment="Vade Grubu")
    last_audit_period      = Column(String(100),  nullable=True,  comment="Son Denetim Dönem")
    closure_deadline       = Column(Date,         nullable=True,  comment="Termin",               index=True)
    risk_action_owner      = Column(String(500),  nullable=True,  comment="Risk/Aksiyon Sorumlusu")
    record_app_status      = Column(String(255),  nullable=True,  comment="Kayıt Uygulaması Durumu")
    status                 = Column(String(50),   nullable=False, comment="Tamamlanma Durumu (status)", index=True, default="open")
    completion_status      = Column(String(100),  nullable=True,  comment="Tamamlanma Durumu (label)")
    completion_rate        = Column(Float,        nullable=True,  comment="Tamamlanma Oranı %")
    completion_date        = Column(Date,         nullable=True,  comment="Tamamlanma Tarihi")
    related_jira           = Column(String(500),  nullable=True,  comment="İlgili Jira")
    other_stakeholders     = Column(Text,         nullable=True,  comment="Diğer İlgililer / Sorumlular")
    it_team_comments       = Column(Text,         nullable=True,  comment="BT Ekip Yorumları")
    meeting_notes          = Column(Text,         nullable=True,  comment="Toplantı Kararları / Notlar")
    previous_notes         = Column(Text,         nullable=True,  comment="Önceki Notlar")
    business_unit_comments = Column(Text,         nullable=True,  comment="İş Birimi Yorumları")
    related_unit           = Column(String(255),  nullable=True,  comment="İlgili Birim")
    deadline_day_perf      = Column(String(100),  nullable=True,  comment="Termin Günü Performansı")

    # Ek alanlar (form/detay için)
    title                  = Column(String(500),  nullable=False, comment="Başlık", default="")
    description            = Column(Text,         nullable=True,  comment="Açıklama")
    closure_date           = Column(Date,         nullable=True,  comment="Kapanış Tarihi")
    closure_evidence       = Column(Text,         nullable=True,  comment="Kapanış Kanıtı")

    # --- İlişkiler ---
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    responsible_user    = relationship("User", foreign_keys=[responsible_user_id])
    risk_mappings       = relationship("FindingRiskMapping", back_populates="finding", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Finding id={self.id} code={self.code} severity={self.severity} status={self.status}>"
