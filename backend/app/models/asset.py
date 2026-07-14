from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class Asset(Base, AuditMixin):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    asset_type = Column(
        String(100),
        nullable=False,
        index=True,
        # Allowed: 'server', 'scada', 'software', 'network_device', 'data', 'other'
    )
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    location = Column(String(255), nullable=True)
    criticality = Column(
        String(50),
        nullable=False,
        default="medium",
        index=True,
        # Allowed: 'critical', 'high', 'medium', 'low'
    )
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)

    # Relationships
    owner = relationship("User", foreign_keys=[owner_id], back_populates="owned_assets")
    risk_mappings = relationship("RiskAssetMapping", back_populates="asset", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Asset id={self.id} name={self.name} type={self.asset_type} criticality={self.criticality}>"
