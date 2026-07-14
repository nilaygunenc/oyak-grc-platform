from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional
from app.core.database import get_db
from app.models.finding import Finding
from app.models.user import User
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission

router = APIRouter()

# ---------------------------------------------------------------------------
# İzin verilen sütun isimleri — injection koruması için whitelist
# ---------------------------------------------------------------------------
FINDING_FIELDS = [
    "pgadmin_no", "audit", "code", "record_key", "audit_type",
    "it_category", "finding_category", "finding_risk", "recommendation", "action",
    "severity", "risk_level", "deadline_group", "last_audit_period", "closure_deadline",
    "risk_action_owner", "record_app_status", "status", "completion_status",
    "completion_rate", "completion_date", "related_jira", "other_stakeholders",
    "it_team_comments", "meeting_notes", "previous_notes", "business_unit_comments",
    "related_unit", "deadline_day_perf",
    "title", "description", "closure_date", "closure_evidence",
    "responsible_user_id",
]

# Dinamik sütun seçimi için kullanıcıya açık kolonlar (id ve audit alanları hariç)
SELECTABLE_COLUMNS: list[str] = [
    "audit", "code", "record_key", "it_category", "finding_category",
    "finding_risk", "recommendation", "action", "risk_level", "deadline_group",
    "last_audit_period", "closure_deadline", "risk_action_owner", "record_app_status",
    "completion_status", "completion_rate", "completion_date", "related_jira",
    "other_stakeholders", "it_team_comments", "meeting_notes", "previous_notes",
    "business_unit_comments", "related_unit", "deadline_day_perf",
]


def _parse_columns(columns_param: Optional[str]) -> list[str] | None:
    """
    '?columns=finding_category,risk_level,related_jira' → ['finding_category', 'risk_level', 'related_jira']
    Geçersiz/izinsiz kolon isimlerini filtreler.
    None döndürürse tüm kolonlar seçilir.
    """
    if not columns_param or not columns_param.strip():
        return None

    requested = [c.strip() for c in columns_param.split(",") if c.strip()]

    # Whitelist kontrolü — SQL injection koruması
    valid = [c for c in requested if c in SELECTABLE_COLUMNS]

    if not valid:
        return None  # Hiç geçerli kolon yoksa tümünü döndür

    return valid


# ---------------------------------------------------------------------------
# GET /  — Dinamik sütun seçimi destekli listeleme
# ---------------------------------------------------------------------------

@router.get(
    "/",
    summary="Bulguları Listele",
    description="""
Dinamik sütun seçimi destekler.

**Örnek:**
```
GET /api/v1/findings?columns=finding_category,risk_level,related_jira
```
`columns` boş bırakılırsa tüm sütunlar döner.

**Seçilebilecek sütunlar:**
`audit, code, record_key, it_category, finding_category, finding_risk,
recommendation, action, risk_level, deadline_group, last_audit_period,
closure_deadline, risk_action_owner, record_app_status, completion_status,
completion_rate, completion_date, related_jira, other_stakeholders,
it_team_comments, meeting_notes, previous_notes, business_unit_comments,
related_unit, deadline_day_perf`
""",
)
def list_findings(
    skip:              int            = Query(0,    ge=0),
    limit:             int            = Query(100,  ge=1, le=500),
    severity:          Optional[str]  = Query(None, description="critical / high / medium / low"),
    status_filter:     Optional[str]  = Query(None, alias="status", description="open / in_progress / closed"),
    risk_level:        Optional[str]  = Query(None, description="Risk Seviyesine göre filtrele"),
    completion_status: Optional[str]  = Query(None, description="Tamamlanma Durumuna göre filtrele"),
    search:            Optional[str]  = Query(None, description="Kod, Denetim veya Bulgu/Risk içinde ara"),
    columns:           Optional[str]  = Query(
        None,
        description="Virgülle ayrılmış sütun isimleri. Boş = tüm sütunlar. Örn: finding_category,risk_level"
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    selected_cols = _parse_columns(columns)

    # ── Dinamik SELECT ────────────────────────────────────────────────────
    if selected_cols:
        # Sadece istenen kolonnları + zorunlu id'yi çek → SELECT id, a, b, c FROM findings
        col_attrs = [getattr(Finding, col) for col in selected_cols]
        query = db.query(Finding.id, *col_attrs)
    else:
        # Tüm kolonları çek (ORM nesnesi döner)
        query = db.query(Finding)

    # ── Filtreler ─────────────────────────────────────────────────────────
    if severity:
        query = query.filter(Finding.severity == severity)
    if status_filter:
        query = query.filter(Finding.status == status_filter)
    if risk_level:
        query = query.filter(Finding.risk_level == risk_level)
    if completion_status:
        query = query.filter(Finding.completion_status == completion_status)
    if search:
        query = query.filter(
            or_(
                Finding.audit.ilike(f"%{search}%"),
                Finding.code.ilike(f"%{search}%"),
                Finding.finding_risk.ilike(f"%{search}%"),
                Finding.title.ilike(f"%{search}%"),
            )
        )

    total = query.count()
    rows  = query.order_by(Finding.created_at.desc()).offset(skip).limit(limit).all()

    # ── Sonucu JSON-uyumlu dict listesine çevir ───────────────────────────
    if selected_cols:
        # with_entities() çıktısı NamedTuple — key-value dict'e dönüştür
        items = [
            {"id": row[0], **{col: row[i + 1] for i, col in enumerate(selected_cols)}}
            for row in rows
        ]
    else:
        # ORM nesnelerini dict'e çevir
        items = [
            {
                col: getattr(f, col, None)
                for col in ["id", "created_at", "updated_at"] + FINDING_FIELDS
                if hasattr(f, col)
            }
            for f in rows
        ]

    return {"total": total, "columns": selected_cols or FINDING_FIELDS, "items": items}


# ---------------------------------------------------------------------------
# GET /columns  — Seçilebilecek kolon listesini döndür (frontend için)
# ---------------------------------------------------------------------------

@router.get("/columns", summary="Seçilebilir Sütun Listesi")
def get_selectable_columns(current_user: User = Depends(get_current_user)):
    """Frontend'e hangi sütunların seçilebileceğini bildirir."""
    return {
        "columns": [
            {"field": col, "label": col.replace("_", " ").title()}
            for col in SELECTABLE_COLUMNS
        ]
    }


# ---------------------------------------------------------------------------
# POST /
# ---------------------------------------------------------------------------

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_finding(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    data = {k: v for k, v in payload.items() if k in FINDING_FIELDS and v is not None and v != ""}
    finding = Finding(**data, created_by=current_user.id, updated_by=current_user.id)
    db.add(finding)
    db.commit()
    db.refresh(finding)
    return finding


# ---------------------------------------------------------------------------
# GET /{id}
# ---------------------------------------------------------------------------

@router.get("/{finding_id}")
def get_finding(
    finding_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Bulgu bulunamadı")
    return finding


# ---------------------------------------------------------------------------
# PUT /{id}
# ---------------------------------------------------------------------------

@router.put("/{finding_id}")
def update_finding(
    finding_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Bulgu bulunamadı")
    for key, value in payload.items():
        if key in FINDING_FIELDS:
            setattr(finding, key, value if value != "" else None)
    finding.updated_by = current_user.id
    db.commit()
    db.refresh(finding)
    return finding


# ---------------------------------------------------------------------------
# DELETE /{id}
# ---------------------------------------------------------------------------

@router.delete("/{finding_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_finding(
    finding_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Bulgu bulunamadı")
    db.delete(finding)
    db.commit()
