# Import all models so Alembic can detect them for migrations
from app.models.user import User
from app.models.regulation import Regulation
from app.models.policy import Policy
from app.models.asset import Asset
from app.models.risk import Risk
from app.models.mitigation_action import MitigationAction
from app.models.finding import Finding
from app.models.backup import Backup, BackupLog
from app.models.vm import VirtualMachine
from app.models.incident import Incident
from app.models.security_exception import SecurityException
from app.models.mappings import (
    RiskRegulationMapping,
    RiskPolicyMapping,
    RiskAssetMapping,
    PolicyRegulationMapping,
    FindingRiskMapping,
    ActionRiskMapping,
)
from app.models.attachment import Attachment
from app.models.organizational_context import (
    InternalIssue,
    ExternalIssue,
    Stakeholder,
    ISMSScope,
)
from app.models.isms import (
    AuditProgram,
    AuditPlan,
    StatementOfApplicability,
)
from app.models.objective import (
    ISMSObjective,
    KPI,
    KPIMeasurement,
)

__all__ = [
    "User",
    "Regulation",
    "Policy",
    "Asset",
    "Risk",
    "MitigationAction",
    "Finding",
    "Backup",
    "BackupLog",
    "VirtualMachine",
    "Incident",
    "SecurityException",
    "RiskRegulationMapping",
    "RiskPolicyMapping",
    "RiskAssetMapping",
    "PolicyRegulationMapping",
    "FindingRiskMapping",
    "ActionRiskMapping",
    "Attachment",
    "InternalIssue",
    "ExternalIssue",
    "Stakeholder",
    "ISMSScope",
    "AuditProgram",
    "AuditPlan",
    "StatementOfApplicability",
    "ISMSObjective",
    "KPI",
    "KPIMeasurement",
]
