from sqlalchemy import Column, Integer, String, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import AuditMixin


class InternalIssue(Base, AuditMixin):
    """İç Konular - ISO 27001 Madde 4.1"""
    __tablename__ = "internal_issues"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(
        String(50),
        nullable=False,
        # culture, organizational_structure, technology, resources, processes
    )
    impact_level = Column(String(50), nullable=False, default="medium")
    status = Column(String(50), nullable=False, default="active")

    def __repr__(self):
        return f"<InternalIssue id={self.id} title={self.title}>"


class ExternalIssue(Base, AuditMixin):
    """Dış Konular - ISO 27001 Madde 4.1"""
    __tablename__ = "external_issues"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(
        String(50),
        nullable=False,
        # legal, technological, competitive, market, social, economic
    )
    impact_level = Column(String(50), nullable=False, default="medium")
    status = Column(String(50), nullable=False, default="active")

    def __repr__(self):
        return f"<ExternalIssue id={self.id} title={self.title}>"


class Stakeholder(Base, AuditMixin):
    """İlgili Taraflar - ISO 27001 Madde 4.2"""
    __tablename__ = "stakeholders"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    category = Column(
        String(50),
        nullable=False,
        # customers, employees, suppliers, regulators, shareholders, partners
    )
    requirements = Column(Text, nullable=True)
    expectations = Column(Text, nullable=True)
    influence_level = Column(String(50), nullable=False, default="medium")
    # high, medium, low
    contact_info = Column(String(500), nullable=True)

    def __repr__(self):
        return f"<Stakeholder id={self.id} name={self.name}>"


class ISMSScope(Base, AuditMixin):
    """ISMS Kapsamı - ISO 27001 Madde 4.3"""
    __tablename__ = "isms_scope"

    id = Column(Integer, primary_key=True, index=True)
    scope_statement = Column(Text, nullable=False)
    # Kapsam beyanı
    included_locations = Column(Text, nullable=True)
    # Dahil edilen lokasyonlar
    included_departments = Column(Text, nullable=True)
    # Dahil edilen departmanlar
    included_processes = Column(Text, nullable=True)
    # Dahil edilen süreçler
    excluded_areas = Column(Text, nullable=True)
    # Hariç tutulan alanlar ve gerekçeleri
    exclusion_justification = Column(Text, nullable=True)
    boundaries = Column(Text, nullable=True)
    # Fiziksel ve organizasyonel sınırlar
    is_active = Column(Boolean, default=True)
    effective_date = Column(String(50), nullable=True)

    def __repr__(self):
        return f"<ISMSScope id={self.id} active={self.is_active}>"
