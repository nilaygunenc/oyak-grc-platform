from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel

from app.core.database import get_db
from app.models.risk import Risk
from app.models.regulation import Regulation
from app.models.finding import Finding
from app.models.mitigation_action import MitigationAction
from app.models.policy import Policy
from app.models.mappings import PolicyRegulationMapping
from app.models.user import User
from app.dependencies import get_current_user
from datetime import date

router = APIRouter()


# --- Response models ---

class SummaryResponse(BaseModel):
    total_risks: int
    critical_risks: int
    high_risks: int
    open_findings: int
    overdue_actions: int
    overall_compliance_percentage: float


class HeatmapCell(BaseModel):
    impact: int
    likelihood: int
    count: int
    risk_level: str


class HeatmapResponse(BaseModel):
    cells: list[HeatmapCell]
    total_risks: int


class FrameworkComplianceItem(BaseModel):
    framework_name: str
    compliance_percentage: float
    compliant: int
    total: int


class ComplianceChartResponse(BaseModel):
    frameworks: list[FrameworkComplianceItem]


class ActionSummaryResponse(BaseModel):
    total_open: int
    overdue: int
    due_this_week: int
    completed_this_month: int


class TopRiskItem(BaseModel):
    id: int
    title: str
    risk_score: int
    risk_level: str
    status: str
    owner_name: str | None


class TopRisksResponse(BaseModel):
    risks: list[TopRiskItem]


class ComplianceGapItem(BaseModel):
    framework_name: str
    article_number: str
    title: str
    gap_description: str | None
    mitigation_action: str | None


class ComplianceGapsResponse(BaseModel):
    gaps: list[ComplianceGapItem]


# --- Endpoints ---

@router.get("/summary", response_model=SummaryResponse)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Main KPI summary cards for the dashboard.
    """
    # Risk counts
    total_risks = db.query(Risk).filter(Risk.status != "closed").count()
    critical_risks = db.query(Risk).filter(
        Risk.risk_level == "critical", Risk.status != "closed"
    ).count()
    high_risks = db.query(Risk).filter(
        Risk.risk_level == "high", Risk.status != "closed"
    ).count()

    # Open findings
    open_findings = db.query(Finding).filter(
        Finding.status.in_(["open", "in_progress"])
    ).count()

    # Overdue actions
    today = date.today()
    overdue_actions = db.query(MitigationAction).filter(
        MitigationAction.status.in_(["open", "in_progress"]),
        MitigationAction.due_date < today,
    ).count()

    # Overall compliance
    total_regulations = db.query(Regulation).count()
    compliant_regulations = db.query(Regulation).filter(
        Regulation.compliance_status == "compliant"
    ).count()
    compliance_pct = (
        round((compliant_regulations / total_regulations) * 100, 1)
        if total_regulations > 0 else 0.0
    )

    return SummaryResponse(
        total_risks=total_risks,
        critical_risks=critical_risks,
        high_risks=high_risks,
        open_findings=open_findings,
        overdue_actions=overdue_actions,
        overall_compliance_percentage=compliance_pct,
    )


@router.get("/risk-heatmap", response_model=HeatmapResponse)
def get_risk_heatmap(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    5×5 Risk Heatmap data.
    Returns count of risks per impact-likelihood combination.
    """
    # Get counts for each impact/likelihood combination
    results = db.query(
        Risk.impact,
        Risk.likelihood,
        Risk.risk_level,
        func.count(Risk.id).label("count"),
    ).filter(
        Risk.status != "closed"
    ).group_by(
        Risk.impact, Risk.likelihood, Risk.risk_level
    ).all()

    cells = []
    total = 0
    for row in results:
        cells.append(HeatmapCell(
            impact=row.impact,
            likelihood=row.likelihood,
            count=row.count,
            risk_level=row.risk_level,
        ))
        total += row.count

    return HeatmapResponse(cells=cells, total_risks=total)


@router.get("/compliance", response_model=ComplianceChartResponse)
def get_compliance_chart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Compliance percentage per framework for the dashboard chart.
    """
    results = db.query(
        Regulation.framework_name,
        Regulation.compliance_status,
        func.count(Regulation.id).label("count"),
    ).group_by(
        Regulation.framework_name, Regulation.compliance_status
    ).all()

    framework_data: dict[str, dict] = {}
    for row in results:
        fw = row.framework_name
        if fw not in framework_data:
            framework_data[fw] = {"total": 0, "compliant": 0}
        framework_data[fw]["total"] += row.count
        if row.compliance_status == "compliant":
            framework_data[fw]["compliant"] += row.count

    frameworks = [
        FrameworkComplianceItem(
            framework_name=fw,
            compliance_percentage=round((d["compliant"] / d["total"]) * 100, 1) if d["total"] > 0 else 0.0,
            compliant=d["compliant"],
            total=d["total"],
        )
        for fw, d in framework_data.items()
    ]

    return ComplianceChartResponse(frameworks=frameworks)


@router.get("/open-actions", response_model=ActionSummaryResponse)
def get_open_actions_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Open mitigation actions summary for dashboard widget.
    """
    from datetime import timedelta
    today = date.today()
    week_end = today + timedelta(days=7)

    total_open = db.query(MitigationAction).filter(
        MitigationAction.status.in_(["open", "in_progress"])
    ).count()

    overdue = db.query(MitigationAction).filter(
        MitigationAction.status.in_(["open", "in_progress"]),
        MitigationAction.due_date < today,
    ).count()

    due_this_week = db.query(MitigationAction).filter(
        MitigationAction.status.in_(["open", "in_progress"]),
        MitigationAction.due_date >= today,
        MitigationAction.due_date <= week_end,
    ).count()

    first_of_month = today.replace(day=1)
    completed_this_month = db.query(MitigationAction).filter(
        MitigationAction.status == "completed",
        MitigationAction.completion_date >= first_of_month,
    ).count()

    return ActionSummaryResponse(
        total_open=total_open,
        overdue=overdue,
        due_this_week=due_this_week,
        completed_this_month=completed_this_month,
    )


@router.get("/top-risks", response_model=TopRisksResponse)
def get_top_critical_risks(
    limit: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Top critical risks sorted by risk score (descending).
    """
    risks = db.query(Risk).filter(
        Risk.status != "closed"
    ).order_by(
        Risk.risk_score.desc()
    ).limit(limit).all()

    items = [
        TopRiskItem(
            id=r.id,
            title=r.title,
            risk_score=r.risk_score,
            risk_level=r.risk_level,
            status=r.status,
            owner_name=r.owner.full_name if r.owner else None,
        )
        for r in risks
    ]

    return TopRisksResponse(risks=items)


@router.get("/compliance-gaps", response_model=ComplianceGapsResponse)
def get_compliance_gaps(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Non-compliant regulations (compliance gaps) for the dashboard.
    """
    regulations = db.query(Regulation).filter(
        Regulation.compliance_status == "non_compliant"
    ).order_by(Regulation.framework_name, Regulation.article_number).all()

    gaps = [
        ComplianceGapItem(
            framework_name=r.framework_name,
            article_number=r.article_number,
            title=r.title,
            gap_description=r.description,
            mitigation_action=None,
        )
        for r in regulations
    ]

    return ComplianceGapsResponse(gaps=gaps)


# ---------------------------------------------------------------------------
# NIST Security Baseline Özeti
# ---------------------------------------------------------------------------

class NistFamilyItem(BaseModel):
    family: str
    count: int


class NistSummaryResponse(BaseModel):
    total_policies: int
    nist_mapped_policies: int
    compliance_score: float          # yüzde (0–100)
    family_breakdown: list[NistFamilyItem]


# NIST SP 800-53 kontrol ailesi önekleri → okunabilir ad
_NIST_FAMILY_MAP: dict[str, str] = {
    "AC": "Access Control",
    "AT": "Awareness & Training",
    "AU": "Audit & Accountability",
    "CA": "Assessment & Authorization",
    "CM": "Configuration Management",
    "CP": "Contingency Planning",
    "IA": "Identification & Authentication",
    "IR": "Incident Response",
    "MA": "Maintenance",
    "MP": "Media Protection",
    "PE": "Physical Protection",
    "PL": "Planning",
    "PM": "Program Management",
    "PS": "Personnel Security",
    "PT": "PII Processing",
    "RA": "Risk Assessment",
    "SA": "System Acquisition",
    "SC": "Communications Protection",
    "SI": "System Integrity",
    "SR": "Supply Chain",
}


def _nist_family(article_number: str) -> str:
    """'AC-1' → 'Access Control', bilinmeyen → 'Other'"""
    prefix = article_number.split("-")[0].upper().strip() if article_number else ""
    return _NIST_FAMILY_MAP.get(prefix, "Other")


@router.get("/nist-summary", response_model=NistSummaryResponse, summary="NIST Security Baseline Özeti")
def get_nist_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Dashboard için NIST Security Baseline uyumluluk özeti.

    Hesaplama mantığı:
      - Toplam politika sayısı
      - En az bir NIST CSF/SP düzenlemesiyle eşleştirilmiş politika sayısı
      - Uyumluluk skoru = (eşleşmiş / toplam) * 100
      - NIST kontrol ailesi başına eşleşmiş politika sayısı
    """
    # ── Toplam politika ──────────────────────────────────────────────────
    total_policies = db.query(Policy).count()

    # ── NIST regulation id'leri ──────────────────────────────────────────
    nist_regulation_ids = [
        r.id for r in db.query(Regulation.id).filter(
            Regulation.framework_name.ilike("%NIST%")
        ).all()
    ]

    # ── NIST eşleştirmesi olan politikalar (distinct) ────────────────────
    if nist_regulation_ids:
        nist_mapped_policies = (
            db.query(func.count(func.distinct(PolicyRegulationMapping.policy_id)))
            .filter(PolicyRegulationMapping.regulation_id.in_(nist_regulation_ids))
            .scalar() or 0
        )
    else:
        nist_mapped_policies = 0

    score = round((nist_mapped_policies / total_policies) * 100, 1) if total_policies > 0 else 0.0

    # ── Aile bazında dağılım ─────────────────────────────────────────────
    if nist_regulation_ids:
        rows = (
            db.query(
                Regulation.article_number,
                func.count(func.distinct(PolicyRegulationMapping.policy_id)).label("cnt"),
            )
            .join(PolicyRegulationMapping, PolicyRegulationMapping.regulation_id == Regulation.id)
            .filter(Regulation.id.in_(nist_regulation_ids))
            .group_by(Regulation.article_number)
            .all()
        )
        family_counts: dict[str, int] = {}
        for article_number, cnt in rows:
            family = _nist_family(article_number)
            family_counts[family] = family_counts.get(family, 0) + cnt
    else:
        family_counts = {}

    family_breakdown = [
        NistFamilyItem(family=k, count=v)
        for k, v in sorted(family_counts.items(), key=lambda x: -x[1])
    ]

    return NistSummaryResponse(
        total_policies=total_policies,
        nist_mapped_policies=nist_mapped_policies,
        compliance_score=score,
        family_breakdown=family_breakdown,
    )
