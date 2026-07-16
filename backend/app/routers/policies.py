from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from datetime import date
from typing import Optional

from app.core.database import get_db
from app.models.policy import Policy
from app.models.user import User
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission

router = APIRouter()

POLICY_FIELDS = [
    "title", "description", "version", "status",
    "policy_owner_id", "effective_date", "review_date",
    "no", "unit", "document_type", "qdms_code", "document_name",
    "qdms_owner", "qdms_document", "publish_rev_date", "distribution",
]


def _get_policy_or_404(policy_id: int, db: Session) -> Policy:
    p = db.query(Policy).filter(Policy.id == policy_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Politika bulunamadı")
    return p


@router.get("/")
def list_policies(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Policy)
    if status_filter:
        query = query.filter(Policy.status == status_filter)
    if search:
        query = query.filter(
            Policy.title.ilike(f"%{search}%") |
            Policy.document_name.ilike(f"%{search}%") |
            Policy.qdms_code.ilike(f"%{search}%")
        )
    total = query.count()
    items = query.order_by(Policy.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_policy(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    data = {k: v for k, v in payload.items() if k in POLICY_FIELDS and v not in (None, "")}
    policy = Policy(**data, created_by=current_user.id, updated_by=current_user.id)
    db.add(policy)
    db.commit()
    db.refresh(policy)
    return policy


@router.get("/{policy_id}")
def get_policy(policy_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return _get_policy_or_404(policy_id, db)


@router.put("/{policy_id}")
def update_policy(
    policy_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    policy = _get_policy_or_404(policy_id, db)
    for key, value in payload.items():
        if key in POLICY_FIELDS:
            setattr(policy, key, value if value != "" else None)
    policy.updated_by = current_user.id
    db.commit()
    db.refresh(policy)
    return policy


# ---------------------------------------------------------------------------
# Onay İş Akışı Endpoint'leri
# ---------------------------------------------------------------------------

@router.post("/{policy_id}/submit", summary="Onaya Gönder")
def submit_for_approval(
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Taslak politikayı onay sürecine gönderir."""
    policy = _get_policy_or_404(policy_id, db)
    if policy.status != "draft":
        raise HTTPException(status_code=400, detail="Sadece taslak politikalar onaya gönderilebilir.")
    policy.status     = "pending_approval"
    policy.updated_by = current_user.id
    db.commit()
    db.refresh(policy)
    return {"message": "Politika onaya gönderildi.", "status": policy.status}


@router.post("/{policy_id}/approve", summary="Politikayı Onayla")
def approve_policy(
    policy_id: int,
    payload: dict = {},
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """
    Politikayı onaylar.
    Onaylayan kişi, onay tarihi ve isteğe bağlı not kaydedilir.
    """
    policy = _get_policy_or_404(policy_id, db)
    if policy.status not in ("draft", "pending_approval"):
        raise HTTPException(status_code=400, detail="Sadece taslak veya onay bekleyen politikalar onaylanabilir.")

    policy.status           = "approved"
    policy.approved_by_id   = current_user.id
    policy.approved_by_name = current_user.full_name or current_user.username
    policy.approval_date    = date.today()
    policy.approval_notes   = payload.get("notes")
    policy.rejected_reason  = None
    policy.updated_by       = current_user.id
    db.commit()
    db.refresh(policy)
    return {
        "message":       f"Politika onaylandı.",
        "approved_by":   policy.approved_by_name,
        "approval_date": str(policy.approval_date),
        "status":        policy.status,
    }


@router.post("/{policy_id}/reject", summary="Politikayı Reddet")
def reject_policy(
    policy_id: int,
    payload: dict = {},
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """
    Politikayı reddeder, taslağa döndürür.
    Red gerekçesi ve reddeden kişi kaydedilir.
    """
    policy = _get_policy_or_404(policy_id, db)
    if policy.status != "pending_approval":
        raise HTTPException(status_code=400, detail="Sadece onay bekleyen politikalar reddedilebilir.")

    policy.status           = "draft"
    policy.approved_by_id   = current_user.id
    policy.approved_by_name = current_user.full_name or current_user.username
    policy.approval_date    = date.today()
    policy.rejected_reason  = payload.get("reason", "Gerekçe belirtilmedi.")
    policy.approval_notes   = payload.get("notes")
    policy.updated_by       = current_user.id
    db.commit()
    db.refresh(policy)
    return {
        "message":         "Politika reddedildi, taslağa döndürüldü.",
        "rejected_by":     policy.approved_by_name,
        "rejected_reason": policy.rejected_reason,
        "status":          policy.status,
    }


@router.post("/{policy_id}/archive", summary="Politikayı Arşivle")
def archive_policy(
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Onaylanmış politikayı arşive taşır."""
    policy = _get_policy_or_404(policy_id, db)
    if policy.status != "approved":
        raise HTTPException(status_code=400, detail="Sadece onaylanmış politikalar arşivlenebilir.")
    policy.status     = "archived"
    policy.updated_by = current_user.id
    db.commit()
    return {"message": "Politika arşivlendi.", "status": policy.status}


@router.delete("/{policy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_policy(
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    policy = _get_policy_or_404(policy_id, db)
    db.delete(policy)
    db.commit()
