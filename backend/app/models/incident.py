from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class Incident(Base, AuditMixin):
    """
    Olay Yönetimi (Incident Management)
    Siber saldırı, veri ihlali, servis kesintisi gibi güvenlik olaylarını tutar.
    """
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)

    incident_type = Column(
        String(100), nullable=False, index=True,
        # 'cyber_attack', 'data_breach', 'service_outage',
        # 'unauthorized_access', 'malware', 'phishing', 'other'
    )
    title       = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)

    severity = Column(
        String(50), nullable=False, index=True,
        # 'critical', 'high', 'medium', 'low'
    )
    status = Column(
        String(50), nullable=False, default="new", index=True,
        # 'new', 'investigating', 'contained', 'resolved', 'closed'
    )

    reported_by     = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_to     = Column(Integer, ForeignKey("users.id"), nullable=True)
    response_team   = Column(Text, nullable=True)   # virgülle ayrılmış kullanıcı adları
    resolution_notes = Column(Text, nullable=True)
    resolved_at     = Column(DateTime, nullable=True)

    # Relationships
    reporter = relationship("User", foreign_keys=[reported_by])
    assignee = relationship("User", foreign_keys=[assigned_to])
