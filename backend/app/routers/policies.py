from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.policy import Policy
from app.models.user import User
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission

router = APIRouter()


POLICY_FIELDS = [
    "title", "description", "version", "status",
    "policy_owner_id", "effective_date", "review_date",
    # Yeni QDMS alanları
    "no", "unit", "document_type", "qdms_code", "document_name",
    "qdms_owner", "qdms_document", "publish_rev_date", "distribution",
]


@router.get("/")
def list_policies(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    status_filter: str | None = Query(None, alias="status"),
    search: str | None = Query(None),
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
def get_policy(
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific policy."""
    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    return policy


@router.put("/{policy_id}")
def update_policy(
    policy_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    for key, value in payload.items():
        if key in POLICY_FIELDS:
            setattr(policy, key, value if value != "" else None)
    policy.updated_by = current_user.id
    db.commit()
    db.refresh(policy)
    return policy


@router.delete("/{policy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_policy(
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Delete a policy. Requires manager or admin role."""
    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    db.delete(policy)
    db.commit()
