from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.isms import AuditProgram, AuditPlan, StatementOfApplicability
from app.models.user import User
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission

router = APIRouter()


# --- Audit Programs ---
@router.get("/audit-programs")
def list_audit_programs(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    audit_year: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List audit programs"""
    query = db.query(AuditProgram)
    if audit_year:
        query = query.filter(AuditProgram.audit_year == audit_year)
    
    total = query.count()
    items = query.order_by(AuditProgram.audit_year.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/audit-programs", status_code=status.HTTP_201_CREATED)
def create_audit_program(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Create audit program"""
    program = AuditProgram(
        title=payload["title"],
        description=payload.get("description"),
        audit_year=payload["audit_year"],
        frequency=payload.get("frequency", "annual"),
        scope=payload.get("scope"),
        status=payload.get("status", "planned"),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(program)
    db.commit()
    db.refresh(program)
    return program


# --- Audit Plans ---
@router.get("/audit-plans")
def list_audit_plans(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    program_id: int | None = None,
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List audit plans"""
    query = db.query(AuditPlan)
    if program_id:
        query = query.filter(AuditPlan.program_id == program_id)
    if status_filter:
        query = query.filter(AuditPlan.status == status_filter)
    
    total = query.count()
    items = query.order_by(AuditPlan.planned_date).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/audit-plans", status_code=status.HTTP_201_CREATED)
def create_audit_plan(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Create audit plan"""
    plan = AuditPlan(
        program_id=payload["program_id"],
        audit_area=payload["audit_area"],
        audit_type=payload.get("audit_type", "internal"),
        planned_date=payload.get("planned_date"),
        lead_auditor_id=payload.get("lead_auditor_id"),
        team_members=payload.get("team_members"),
        status=payload.get("status", "planned"),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@router.put("/audit-plans/{plan_id}")
def update_audit_plan(
    plan_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Update audit plan"""
    plan = db.query(AuditPlan).filter(AuditPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Audit plan not found")
    
    for key, value in payload.items():
        if hasattr(plan, key) and key not in ["id", "created_at", "created_by"]:
            setattr(plan, key, value)
    
    plan.updated_by = current_user.id
    db.commit()
    db.refresh(plan)
    return plan


# --- Statement of Applicability (SoA) ---
@router.get("/soa")
def list_soa_controls(
    skip: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=500),
    category: str | None = None,
    implementation_status: str | None = None,
    is_applicable: bool | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List Statement of Applicability controls"""
    query = db.query(StatementOfApplicability)
    if category:
        query = query.filter(StatementOfApplicability.category == category)
    if implementation_status:
        query = query.filter(StatementOfApplicability.implementation_status == implementation_status)
    if is_applicable is not None:
        query = query.filter(StatementOfApplicability.is_applicable == is_applicable)
    
    total = query.count()
    items = query.order_by(StatementOfApplicability.control_id).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.get("/soa/summary")
def get_soa_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get SoA summary statistics"""
    total = db.query(StatementOfApplicability).count()
    applicable = db.query(StatementOfApplicability).filter(StatementOfApplicability.is_applicable == True).count()
    fully_implemented = db.query(StatementOfApplicability).filter(
        StatementOfApplicability.is_applicable == True,
        StatementOfApplicability.implementation_status == "fully_implemented"
    ).count()
    partially_implemented = db.query(StatementOfApplicability).filter(
        StatementOfApplicability.is_applicable == True,
        StatementOfApplicability.implementation_status == "partially_implemented"
    ).count()
    not_implemented = db.query(StatementOfApplicability).filter(
        StatementOfApplicability.is_applicable == True,
        StatementOfApplicability.implementation_status == "not_implemented"
    ).count()
    
    implementation_percentage = round((fully_implemented / applicable * 100), 1) if applicable > 0 else 0.0
    
    return {
        "total_controls": total,
        "applicable_controls": applicable,
        "not_applicable_controls": total - applicable,
        "fully_implemented": fully_implemented,
        "partially_implemented": partially_implemented,
        "not_implemented": not_implemented,
        "implementation_percentage": implementation_percentage,
    }


@router.post("/soa", status_code=status.HTTP_201_CREATED)
def create_soa_control(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Create SoA control"""
    control = StatementOfApplicability(
        control_id=payload["control_id"],
        control_title=payload["control_title"],
        control_description=payload.get("control_description"),
        category=payload["category"],
        is_applicable=payload.get("is_applicable", True),
        implementation_status=payload.get("implementation_status", "not_implemented"),
        justification=payload.get("justification"),
        implementation_details=payload.get("implementation_details"),
        responsible_person_id=payload.get("responsible_person_id"),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(control)
    db.commit()
    db.refresh(control)
    return control


@router.put("/soa/{control_id}")
def update_soa_control(
    control_id: str,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Update SoA control"""
    control = db.query(StatementOfApplicability).filter(StatementOfApplicability.control_id == control_id).first()
    if not control:
        raise HTTPException(status_code=404, detail="Control not found")
    
    for key, value in payload.items():
        if hasattr(control, key) and key not in ["id", "control_id", "created_at", "created_by"]:
            setattr(control, key, value)
    
    control.updated_by = current_user.id
    db.commit()
    db.refresh(control)
    return control
