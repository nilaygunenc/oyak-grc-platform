from sqlalchemy import Column, Integer, String, Text, ForeignKey, CheckConstraint, event  # noqa
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


def _calculate_risk_level(risk_score: int) -> str:
    """Calculate risk level from risk score."""
    if risk_score >= 16:
        return "critical"
    elif risk_score >= 11:
        return "high"
    elif risk_score >= 6:
        return "medium"
    else:
        return "low"


class Risk(Base, AuditMixin):
    __tablename__ = "risks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    threat = Column(String(500), nullable=True)
    vulnerability = Column(String(500), nullable=True)

    # Risk scoring: Impact (1-5) × Likelihood (1-5)
    impact = Column(Integer, nullable=False, default=1)
    likelihood = Column(Integer, nullable=False, default=1)
    risk_score = Column(Integer, nullable=False, default=1, index=True)
    # risk_score = impact × likelihood (computed in Python, stored in DB)
    risk_level = Column(
        String(50),
        nullable=False,
        default="low",
        index=True,
        # Allowed: 'critical', 'high', 'medium', 'low'
    )

    status = Column(
        String(50),
        nullable=False,
        default="open",
        index=True,
        # Allowed: 'open', 'mitigating', 'accepted', 'closed'
    )
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)

    __table_args__ = (
        CheckConstraint("impact BETWEEN 1 AND 5", name="ck_risk_impact"),
        CheckConstraint("likelihood BETWEEN 1 AND 5", name="ck_risk_likelihood"),
    )

    # Relationships
    owner = relationship("User", foreign_keys=[owner_id], back_populates="owned_risks")
    regulation_mappings = relationship("RiskRegulationMapping", back_populates="risk", cascade="all, delete-orphan")
    policy_mappings = relationship("RiskPolicyMapping", back_populates="risk", cascade="all, delete-orphan")
    asset_mappings = relationship("RiskAssetMapping", back_populates="risk", cascade="all, delete-orphan")
    finding_mappings = relationship("FindingRiskMapping", back_populates="risk", cascade="all, delete-orphan")
    action_mappings = relationship("ActionRiskMapping", back_populates="risk", cascade="all, delete-orphan")

    def recalculate_score(self):
        """Recalculate risk_score and risk_level from impact and likelihood."""
        self.risk_score = self.impact * self.likelihood
        self.risk_level = _calculate_risk_level(self.risk_score)

    def __repr__(self):
        return f"<Risk id={self.id} title={self.title} score={self.risk_score} level={self.risk_level}>"


# Auto-recalculate score before insert/update
@event.listens_for(Risk, "before_insert")
@event.listens_for(Risk, "before_update")
def recalculate_risk_score(mapper, connection, target):
    target.recalculate_score()
