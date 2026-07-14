from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(
        String(50),
        nullable=False,
        default="viewer",
        # Allowed: 'admin', 'grc_manager', 'auditor', 'risk_owner', 'viewer'
    )
    is_active = Column(Boolean, default=True, nullable=False)
    mfa_enabled = Column(Boolean, default=False, nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    owned_risks = relationship("Risk", foreign_keys="Risk.owner_id", back_populates="owner")
    owned_assets = relationship("Asset", foreign_keys="Asset.owner_id", back_populates="owner")
    owned_policies = relationship("Policy", foreign_keys="Policy.policy_owner_id", back_populates="policy_owner")
    owned_objectives = relationship("ISMSObjective", foreign_keys="ISMSObjective.owner_id", back_populates="owner")

    def __repr__(self):
        return f"<User id={self.id} username={self.username} role={self.role}>"
