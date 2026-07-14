from sqlalchemy import Column, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class Regulation(Base, AuditMixin):
    __tablename__ = "regulations"

    id = Column(Integer, primary_key=True, index=True)
    framework_name = Column(String(100), nullable=False, index=True)
    # e.g. 'ISO 27001', 'KVKK', 'SPK', 'EPDK'
    article_number = Column(String(50), nullable=False)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    compliance_status = Column(
        String(50),
        nullable=False,
        default="non_compliant",
        index=True,
        # Allowed: 'compliant', 'partially_compliant', 'non_compliant'
    )

    __table_args__ = (
        UniqueConstraint("framework_name", "article_number", name="uq_regulation_framework_article"),
    )

    # Relationships
    risk_mappings = relationship("RiskRegulationMapping", back_populates="regulation", cascade="all, delete-orphan")
    policy_mappings = relationship("PolicyRegulationMapping", back_populates="regulation", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Regulation id={self.id} framework={self.framework_name} article={self.article_number}>"
