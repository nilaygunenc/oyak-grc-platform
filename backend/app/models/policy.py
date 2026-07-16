from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class Policy(Base, AuditMixin):
    __tablename__ = "policies"

    id = Column(Integer, primary_key=True, index=True)

    # --- Mevcut alanlar ---
    title              = Column(String(500), nullable=False)
    description        = Column(Text, nullable=True)
    version            = Column(String(20),  nullable=False, default="1.0")
    status             = Column(String(50),  nullable=False, default="draft", index=True)
    policy_owner_id    = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    effective_date     = Column(Date, nullable=True)
    review_date        = Column(Date, nullable=True)
    parent_policy_id   = Column(Integer, ForeignKey("policies.id"), nullable=True)

    # Yeni QDMS / Doküman alanları (tablodaki sırayla) ---
    no                 = Column(String(100),  nullable=True, comment="No")
    unit               = Column(String(255),  nullable=True, comment="Birim")
    document_type      = Column(String(255),  nullable=True, comment="Doküman Tipi")
    qdms_code          = Column(String(255),  nullable=True, comment="QDMS Kodu/Açıklama")
    document_name      = Column(String(500),  nullable=True, comment="Doküman Adı")
    qdms_owner         = Column(String(255),  nullable=True, comment="QDMS Sorumlusu")
    qdms_document      = Column(String(500),  nullable=True, comment="QDMS/Belge")
    publish_rev_date   = Column(String(100),  nullable=True, comment="Yayım & Rev Tarihi")
    distribution       = Column(Text,         nullable=True, comment="Dağıtım")

    # --- Onay İş Akışı ---
    approved_by_id     = Column(Integer, ForeignKey("users.id"), nullable=True, comment="Onaylayan kullanıcı")
    approved_by_name   = Column(String(255),  nullable=True, comment="Onaylayan adı (metin)")
    approval_date      = Column(Date,         nullable=True, comment="Onay tarihi")
    approval_notes     = Column(Text,         nullable=True, comment="Onay / ret notu")
    rejected_reason    = Column(Text,         nullable=True, comment="Red gerekçesi")

    # --- İlişkiler ---
    policy_owner   = relationship("User", foreign_keys=[policy_owner_id], back_populates="owned_policies")
    approver       = relationship("User", foreign_keys=[approved_by_id])
    parent_policy  = relationship("Policy", foreign_keys=[parent_policy_id], remote_side="Policy.id", back_populates="child_versions")
    child_versions = relationship("Policy", foreign_keys=[parent_policy_id], back_populates="parent_policy")
    risk_mappings       = relationship("RiskPolicyMapping", back_populates="policy", cascade="all, delete-orphan")
    regulation_mappings = relationship("PolicyRegulationMapping", back_populates="policy", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Policy id={self.id} title={self.title} version={self.version} status={self.status}>"
