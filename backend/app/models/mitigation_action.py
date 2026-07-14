from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class MitigationAction(Base, AuditMixin):
    __tablename__ = "mitigation_actions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(
        String(50),
        nullable=False,
        default="open",
        index=True,
        # Allowed: 'open', 'in_progress', 'completed', 'cancelled'
    )
    priority = Column(
        String(50),
        nullable=False,
        default="medium",
        # Allowed: 'critical', 'high', 'medium', 'low'
    )
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    due_date = Column(Date, nullable=True, index=True)
    completion_date = Column(Date, nullable=True)

    # Relationships
    assignee = relationship("User", foreign_keys=[assignee_id])
    risk_mappings = relationship("ActionRiskMapping", back_populates="action", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<MitigationAction id={self.id} title={self.title} status={self.status}>"
