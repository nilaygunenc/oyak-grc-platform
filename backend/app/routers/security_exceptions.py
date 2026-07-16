"""
Güvenlik İstisnaları (Security Exceptions) Router
==================================================
GET    /api/v1/security-exceptions           - Listele
GET    /api/v1/security-exceptions/summary   - Özet istatistikler
GET    /api/v1/security-exceptions/{id}      - Tek kayıt
POST   /api/v1/security-exceptions           - Yeni istisna oluştur
PUT    /api/v1/security-exceptions/{id}      - Güncelle / durum değiştir
POST   /api/v1/security-exceptions/{id}/approve  - Onayla
POST   /api/v1/security-exceptions/{id}/reject   - Reddet
DELETE /api/v1/security-exceptions/{id}      - Sil (yönetici)
"""
from __future__ import annotations

import logging
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission
from app.models.security_exception import SecurityException
from app.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter()

FIELDS = [
    "title", "description", "exception_type", "affected_asset", "affected_control",
    "status", "owner_id", "approver_id", "approved_by_name",
    "risk_level", "residual_risk", "compensating_controls",
    "request_date", "approval_date", "expiry_date", "review_date", "closure_date",
    "approval_notes", "review_notes",
]

TYPE_LABELS = {
    "policy_deviation":    "Politika Sapması",
    "control_waiver":      "Kontrol Muafiyeti",
    "temporary_workaround":"Geçici Geçici Çözüm",
    "risk_acceptance":     "Risk Kabulü",
}


def _get_or_404(exc_id: int, db: Session) -> SecurityException:
    obj = db.query(SecurityException).filter(SecurityException.id == exc_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Güvenlik istisnası bulunamadı.")
    return obj


# ---------------------------------------------------------------------------
# GET /summary
# ---------------------------------------------------------------------------
@router.get("/summary", summary="Güvenlik İstisnası Özeti")
def get_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    all_exc = db.query(SecurityException).all()
    today   = date.today()
    return {
        "total":             len(all_exc),
        "pending_approval":  sum(1 for e in all_exc if e.status == "pending_approval"),
        "approved":          sum(1 for e in all_exc if e.status == "approved"),
        "expired":           sum(1 for e in all_exc if e.expiry_date and e.expiry_date < today and e.status == "approved"),
        "due_review":        sum(1 for e in all_exc if e.review_date and e.review_date <= today and e.status == "approved"),
        "by_risk_level": {
            "critical": sum(1 for e in all_exc if e.risk_level == "critical"),
            "high":     sum(1 for e in all_exc if e.risk_level == "high"),
            "medium":   sum(1 for e in all_exc if e.risk_level == "medium"),
            "low":      sum(1 for e in all_exc if e.risk_level == "low"),
        },
    }


# ---------------------------------------------------------------------------
# GET /
# ---------------------------------------------------------------------------
@router.get("", summary="Güvenlik İstisnalarını Listele")
def list_exceptions(
    skip:          int           = Query(0, ge=0),
    limit:         int           = Query(100, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    risk_level:    Optional[str] = Query(None),
    search:        Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(SecurityException).options(
        joinedload(SecurityException.owner),
        joinedload(SecurityException.approver),
    )
    if status_filter:
        query = query.filter(SecurityException.status == status_filter)
    if risk_level:
        query = query.filter(SecurityException.risk_level == risk_level)
    if search:
        query = query.filter(SecurityException.title.ilike(f"%{search}%"))

    total = query.count()
    items = query.order_by(SecurityException.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


# ---------------------------------------------------------------------------
# GET /{id}
# ---------------------------------------------------------------------------
@router.get("/{exc_id}", summary="Tek Güvenlik İstisnası")
def get_exception(exc_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(SecurityException).options(
        joinedload(SecurityException.owner),
        joinedload(SecurityException.approver),
    ).filter(SecurityException.id == exc_id).first() or (_ for _ in ()).throw(
        HTTPException(status_code=404, detail="Bulunamadı.")
    )


# ---------------------------------------------------------------------------
# POST /
# ---------------------------------------------------------------------------
@router.post("", status_code=status.HTTP_201_CREATED, summary="Yeni Güvenlik İstisnası")
def create_exception(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    data = {k: v for k, v in payload.items() if k in FIELDS and v not in (None, "")}
    data.setdefault("status", "draft")
    if "request_date" not in data:
        data["request_date"] = date.today().isoformat()
    exc = SecurityException(**data, created_by=current_user.id, updated_by=current_user.id)
    db.add(exc)
    db.commit()
    db.refresh(exc)
    return exc


# ---------------------------------------------------------------------------
# PUT /{id}
# ---------------------------------------------------------------------------
@router.put("/{exc_id}", summary="Güvenlik İstisnasını Güncelle")
def update_exception(
    exc_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    exc = _get_or_404(exc_id, db)
    for k, v in payload.items():
        if k in FIELDS:
            setattr(exc, k, v if v != "" else None)
    exc.updated_by = current_user.id
    db.commit()
    db.refresh(exc)
    return exc


# ---------------------------------------------------------------------------
# POST /{id}/approve
# ---------------------------------------------------------------------------
@router.post("/{exc_id}/approve", summary="İstisnayı Onayla")
def approve_exception(
    exc_id: int,
    payload: dict = {},
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    exc = _get_or_404(exc_id, db)
    if exc.status not in ("draft", "pending_approval"):
        raise HTTPException(status_code=400, detail="Sadece taslak veya onay bekleyen istisnalar onaylanabilir.")
    exc.status         = "approved"
    exc.approver_id    = current_user.id
    exc.approved_by_name = current_user.full_name or current_user.username
    exc.approval_date  = date.today()
    exc.approval_notes = payload.get("notes")
    exc.updated_by     = current_user.id
    db.commit()
    db.refresh(exc)
    return exc


# ---------------------------------------------------------------------------
# POST /{id}/reject
# ---------------------------------------------------------------------------
@router.post("/{exc_id}/reject", summary="İstisnayı Reddet")
def reject_exception(
    exc_id: int,
    payload: dict = {},
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    exc = _get_or_404(exc_id, db)
    exc.status         = "rejected"
    exc.approver_id    = current_user.id
    exc.approved_by_name = current_user.full_name or current_user.username
    exc.approval_date  = date.today()
    exc.approval_notes = payload.get("notes", "Reddedildi.")
    exc.updated_by     = current_user.id
    db.commit()
    db.refresh(exc)
    return exc


# ---------------------------------------------------------------------------
# DELETE /{id}
# ---------------------------------------------------------------------------
@router.delete("/{exc_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Güvenlik İstisnasını Sil")
def delete_exception(
    exc_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    exc = _get_or_404(exc_id, db)
    db.delete(exc)
    db.commit()
    return None
