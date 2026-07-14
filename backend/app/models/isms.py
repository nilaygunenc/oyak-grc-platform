from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class AuditProgram(Base, AuditMixin):
    """İç Denetim Programı - ISO 27001 Madde 9.2"""
    __tablename__ = "audit_programs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    audit_year = Column(Integer, nullable=False)
    # 2024, 2025 vb.
    frequency = Column(String(50), nullable=False, default="annual")
    # annual, semi_annual, quarterly
    scope = Column(Text, nullable=True)
    status = Column(String(50), nullable=False, default="planned")
    # planned, in_progress, completed, cancelled

    # Relationships
    audit_plans = relationship("AuditPlan", back_populates="program", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<AuditProgram id={self.id} year={self.audit_year} title={self.title}>"


class AuditPlan(Base, AuditMixin):
    """Denetim Planı - ISO 27001 Madde 9.2"""
    __tablename__ = "audit_plans"

    id = Column(Integer, primary_key=True, index=True)
    program_id = Column(Integer, ForeignKey("audit_programs.id"), nullable=False)
    audit_area = Column(String(200), nullable=False)
    # e.g., "Access Control", "Incident Management"
    audit_type = Column(String(50), nullable=False, default="internal")
    # internal, external, certification
    planned_date = Column(Date, nullable=True)
    actual_date = Column(Date, nullable=True)
    lead_auditor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    team_members = Column(Text, nullable=True)
    # JSON or comma-separated user IDs
    status = Column(String(50), nullable=False, default="planned")
    # planned, in_progress, completed, postponed
    findings_count = Column(Integer, default=0)
    report_url = Column(String(500), nullable=True)

    # Relationships
    program = relationship("AuditProgram", back_populates="audit_plans")
    lead_auditor = relationship("User", foreign_keys=[lead_auditor_id])

    def __repr__(self):
        return f"<AuditPlan id={self.id} area={self.audit_area} status={self.status}>"


class StatementOfApplicability(Base, AuditMixin):
    """Uygulama Bildirisi (SoA) - ISO 27001 Ek A"""
    __tablename__ = "statement_of_applicability"

    id = Column(Integer, primary_key=True, index=True)
    control_id = Column(String(20), nullable=False, unique=True, index=True)
    # e.g., "A.5.1", "A.8.1"
    control_title = Column(String(500), nullable=False)
    control_description = Column(Text, nullable=True)
    category = Column(String(50), nullable=False)
    # organizational, people, physical, technological
    is_applicable = Column(Boolean, default=True)
    implementation_status = Column(String(50), nullable=False, default="not_implemented")
    # fully_implemented, partially_implemented, not_implemented, not_applicable
    justification = Column(Text, nullable=True)
    # Gerekçe: Neden uygulanmış/uygulanmamış/uygulanamaz
    implementation_details = Column(Text, nullable=True)
    # Uygulama detayları
    responsible_person_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    last_review_date = Column(Date, nullable=True)

    # Relationships
    responsible_person = relationship("User", foreign_keys=[responsible_person_id])

    def __repr__(self):
        return f"<SoA {self.control_id} - {self.implementation_status}>"
