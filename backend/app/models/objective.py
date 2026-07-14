from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey, Float
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class ISMSObjective(Base, AuditMixin):
    """ISMS Hedefleri - ISO 27001 Madde 6.2"""
    __tablename__ = "isms_objectives"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(50), nullable=False)
    # strategic, operational, compliance, improvement
    target_value = Column(Float, nullable=True)
    # Hedef değer (sayısal)
    current_value = Column(Float, nullable=True)
    # Mevcut değer
    unit = Column(String(50), nullable=True)
    # percentage, count, days vb.
    target_date = Column(Date, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(50), nullable=False, default="in_progress")
    # not_started, in_progress, at_risk, achieved, cancelled
    progress_percentage = Column(Float, default=0.0)

    # Relationships
    owner = relationship("User", foreign_keys=[owner_id], back_populates="owned_objectives")
    kpis = relationship("KPI", back_populates="objective", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<ISMSObjective id={self.id} title={self.title} status={self.status}>"


class KPI(Base, AuditMixin):
    """Performans Göstergeleri - ISO 27001 Madde 9.1"""
    __tablename__ = "kpis"

    id = Column(Integer, primary_key=True, index=True)
    objective_id = Column(Integer, ForeignKey("isms_objectives.id"), nullable=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(50), nullable=False)
    # security_incidents, compliance, availability, response_time, training
    measurement_unit = Column(String(50), nullable=False)
    # percentage, count, hours, days
    measurement_frequency = Column(String(50), nullable=False, default="monthly")
    # daily, weekly, monthly, quarterly, annual
    target_value = Column(Float, nullable=False)
    current_value = Column(Float, nullable=True)
    threshold_min = Column(Float, nullable=True)
    # Minimum kabul edilebilir değer
    threshold_max = Column(Float, nullable=True)
    # Maximum kabul edilebilir değer
    data_source = Column(String(200), nullable=True)
    # Veri kaynağı
    responsible_person_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(50), nullable=False, default="active")
    # active, at_risk, achieved, inactive

    # Relationships
    objective = relationship("ISMSObjective", back_populates="kpis")
    responsible_person = relationship("User", foreign_keys=[responsible_person_id])
    measurements = relationship("KPIMeasurement", back_populates="kpi", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<KPI id={self.id} name={self.name} current={self.current_value}/{self.target_value}>"


class KPIMeasurement(Base, AuditMixin):
    """KPI Ölçümleri - Zaman serisi veri"""
    __tablename__ = "kpi_measurements"

    id = Column(Integer, primary_key=True, index=True)
    kpi_id = Column(Integer, ForeignKey("kpis.id"), nullable=False, index=True)
    measurement_date = Column(Date, nullable=False, index=True)
    value = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)
    measured_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Relationships
    kpi = relationship("KPI", back_populates="measurements")
    measured_by = relationship("User", foreign_keys=[measured_by_id])

    def __repr__(self):
        return f"<KPIMeasurement kpi_id={self.kpi_id} date={self.measurement_date} value={self.value}>"
