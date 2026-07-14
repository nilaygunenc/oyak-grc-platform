"""
Many-to-Many mapping (junction) tables.
These connect Risks ↔ Regulations, Risks ↔ Policies,
Risks ↔ Assets, Policies ↔ Regulations, Findings ↔ Risks,
Actions ↔ Risks.
"""
from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class RiskRegulationMapping(Base):
    __tablename__ = "risk_regulation_mapping"

    id = Column(Integer, primary_key=True, index=True)
    risk_id = Column(Integer, ForeignKey("risks.id", ondelete="CASCADE"), nullable=False, index=True)
    regulation_id = Column(Integer, ForeignKey("regulations.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("risk_id", "regulation_id", name="uq_risk_regulation"),
    )

    risk = relationship("Risk", back_populates="regulation_mappings")
    regulation = relationship("Regulation", back_populates="risk_mappings")


class RiskPolicyMapping(Base):
    __tablename__ = "risk_policy_mapping"

    id = Column(Integer, primary_key=True, index=True)
    risk_id = Column(Integer, ForeignKey("risks.id", ondelete="CASCADE"), nullable=False, index=True)
    policy_id = Column(Integer, ForeignKey("policies.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("risk_id", "policy_id", name="uq_risk_policy"),
    )

    risk = relationship("Risk", back_populates="policy_mappings")
    policy = relationship("Policy", back_populates="risk_mappings")


class RiskAssetMapping(Base):
    __tablename__ = "risk_asset_mapping"

    id = Column(Integer, primary_key=True, index=True)
    risk_id = Column(Integer, ForeignKey("risks.id", ondelete="CASCADE"), nullable=False, index=True)
    asset_id = Column(Integer, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("risk_id", "asset_id", name="uq_risk_asset"),
    )

    risk = relationship("Risk", back_populates="asset_mappings")
    asset = relationship("Asset", back_populates="risk_mappings")


class PolicyRegulationMapping(Base):
    __tablename__ = "policy_regulation_mapping"

    id = Column(Integer, primary_key=True, index=True)
    policy_id = Column(Integer, ForeignKey("policies.id", ondelete="CASCADE"), nullable=False, index=True)
    regulation_id = Column(Integer, ForeignKey("regulations.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("policy_id", "regulation_id", name="uq_policy_regulation"),
    )

    policy = relationship("Policy", back_populates="regulation_mappings")
    regulation = relationship("Regulation", back_populates="policy_mappings")


class FindingRiskMapping(Base):
    __tablename__ = "finding_risk_mapping"

    id = Column(Integer, primary_key=True, index=True)
    finding_id = Column(Integer, ForeignKey("findings.id", ondelete="CASCADE"), nullable=False, index=True)
    risk_id = Column(Integer, ForeignKey("risks.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("finding_id", "risk_id", name="uq_finding_risk"),
    )

    finding = relationship("Finding", back_populates="risk_mappings")
    risk = relationship("Risk", back_populates="finding_mappings")


class ActionRiskMapping(Base):
    __tablename__ = "action_risk_mapping"

    id = Column(Integer, primary_key=True, index=True)
    action_id = Column(Integer, ForeignKey("mitigation_actions.id", ondelete="CASCADE"), nullable=False, index=True)
    risk_id = Column(Integer, ForeignKey("risks.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("action_id", "risk_id", name="uq_action_risk"),
    )

    action = relationship("MitigationAction", back_populates="risk_mappings")
    risk = relationship("Risk", back_populates="action_mappings")
