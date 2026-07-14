from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.organizational_context import InternalIssue, ExternalIssue, Stakeholder, ISMSScope
from app.models.user import User
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission

router = APIRouter()


# --- Internal Issues ---
@router.get("/internal-issues")
def list_internal_issues(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    category: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List internal issues (Madde 4.1)"""
    query = db.query(InternalIssue)
    if category:
        query = query.filter(InternalIssue.category == category)
    
    total = query.count()
    items = query.order_by(InternalIssue.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/internal-issues", status_code=status.HTTP_201_CREATED)
def create_internal_issue(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Create internal issue"""
    issue = InternalIssue(
        title=payload["title"],
        description=payload.get("description"),
        category=payload["category"],
        impact_level=payload.get("impact_level", "medium"),
        status=payload.get("status", "active"),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    return issue


# --- External Issues ---
@router.get("/external-issues")
def list_external_issues(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    category: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List external issues (Madde 4.1)"""
    query = db.query(ExternalIssue)
    if category:
        query = query.filter(ExternalIssue.category == category)
    
    total = query.count()
    items = query.order_by(ExternalIssue.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/external-issues", status_code=status.HTTP_201_CREATED)
def create_external_issue(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Create external issue"""
    issue = ExternalIssue(
        title=payload["title"],
        description=payload.get("description"),
        category=payload["category"],
        impact_level=payload.get("impact_level", "medium"),
        status=payload.get("status", "active"),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    return issue


# --- Stakeholders ---
@router.get("/stakeholders")
def list_stakeholders(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    category: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List stakeholders (Madde 4.2)"""
    query = db.query(Stakeholder)
    if category:
        query = query.filter(Stakeholder.category == category)
    
    total = query.count()
    items = query.order_by(Stakeholder.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/stakeholders", status_code=status.HTTP_201_CREATED)
def create_stakeholder(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Create stakeholder"""
    stakeholder = Stakeholder(
        name=payload["name"],
        category=payload["category"],
        requirements=payload.get("requirements"),
        expectations=payload.get("expectations"),
        influence_level=payload.get("influence_level", "medium"),
        contact_info=payload.get("contact_info"),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(stakeholder)
    db.commit()
    db.refresh(stakeholder)
    return stakeholder


# --- ISMS Scope ---
@router.get("/isms-scope")
def get_isms_scope(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get active ISMS scope (Madde 4.3)"""
    scope = db.query(ISMSScope).filter(ISMSScope.is_active == True).first()
    if not scope:
        raise HTTPException(status_code=404, detail="ISMS scope not defined")
    return scope


@router.post("/isms-scope", status_code=status.HTTP_201_CREATED)
def create_isms_scope(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Create or update ISMS scope"""
    # Deactivate previous scope
    db.query(ISMSScope).update({"is_active": False})
    
    scope = ISMSScope(
        scope_statement=payload["scope_statement"],
        included_locations=payload.get("included_locations"),
        included_departments=payload.get("included_departments"),
        included_processes=payload.get("included_processes"),
        excluded_areas=payload.get("excluded_areas"),
        exclusion_justification=payload.get("exclusion_justification"),
        boundaries=payload.get("boundaries"),
        effective_date=payload.get("effective_date"),
        is_active=True,
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(scope)
    db.commit()
    db.refresh(scope)
    return scope
