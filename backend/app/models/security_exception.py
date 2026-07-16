from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class SecurityException(Base, AuditMixin):
    """
    Güvenlik İstisnaları (Security Exceptions)
    -------------------------------------------
    ISO 27001 ve diğer çerçeveler kapsamında belgelenmiş,
    onaylanmış güvenlik istisna kayıtları.

    İş akışı:
      draft → pending_approval → approved / rejected → expired / closed
    """
    __tablename__ = "security_exceptions"

    id = Column(Integer, primary_key=True, index=True)

    # Temel Bilgiler
    title            = Column(String(500), nullable=False)
    description      = Column(Text,        nullable=True,  comment="İstisna gerekçesi")
    exception_type   = Column(String(100), nullable=False, index=True,
                              comment="policy_deviation / control_waiver / temporary_workaround / risk_acceptance")
    affected_asset   = Column(String(500), nullable=True,  comment="Etkilenen sistem/varlık")
    affected_control = Column(String(255), nullable=True,  comment="Etkilenen ISO 27001 / NIST kontrolü (Ör: A.8.1)")

    # Durum ve İş Akışı
    status           = Column(String(50),  nullable=False, default="draft", index=True,
                              comment="draft / pending_approval / approved / rejected / expired / closed")

    # Hesap Verebilirlik
    owner_id         = Column(Integer, ForeignKey("users.id"), nullable=True,  index=True,
                              comment="İstisna sahibi (sorumlu)")
    approver_id      = Column(Integer, ForeignKey("users.id"), nullable=True,
                              comment="Onaylayan kişi")
    approved_by_name = Column(String(255), nullable=True,
                              comment="Onaylayan (metin — approver DB'de yoksa)")

    # Risk Değerlendirmesi
    risk_level       = Column(String(50),  nullable=True,
                              comment="critical / high / medium / low")
    residual_risk    = Column(Text,        nullable=True,
                              comment="İstisna sonrası kalan risk açıklaması")
    compensating_controls = Column(Text,   nullable=True,
                              comment="Telafi edici kontroller")

    # Tarihler
    request_date     = Column(Date, nullable=True,  comment="Talep tarihi")
    approval_date    = Column(Date, nullable=True,  comment="Onay tarihi")
    expiry_date      = Column(Date, nullable=True,  index=True, comment="İstisna bitiş tarihi")
    review_date      = Column(Date, nullable=True,  comment="Planlı gözden geçirme tarihi")
    closure_date     = Column(Date, nullable=True,  comment="Kapanış tarihi")

    # Notlar
    approval_notes   = Column(Text, nullable=True, comment="Onay / ret gerekçesi")
    review_notes     = Column(Text, nullable=True, comment="Gözden geçirme notları")

    # İlişkiler
    owner    = relationship("User", foreign_keys=[owner_id])
    approver = relationship("User", foreign_keys=[approver_id])
