from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.models.objective import ISMSObjective, KPI, KPIMeasurement
from app.models.user import User
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission

router = APIRouter()


# --- ISMS Objectives ---
@router.get("/")
def list_objectives(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    category: str | None = None,
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List ISMS objectives (Madde 6.2)"""
    query = db.query(ISMSObjective)
    if category:
        query = query.filter(ISMSObjective.category == category)
    if status_filter:
        query = query.filter(ISMSObjective.status == status_filter)
    
    total = query.count()
    items = query.order_by(ISMSObjective.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_objective(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Create ISMS objective"""
    objective = ISMSObjective(
        title=payload["title"],
        description=payload.get("description"),
        category=payload["category"],
        target_value=payload.get("target_value"),
        current_value=payload.get("current_value"),
        unit=payload.get("unit"),
        target_date=payload.get("target_date"),
        owner_id=payload.get("owner_id"),
        status=payload.get("status", "in_progress"),
        progress_percentage=payload.get("progress_percentage", 0.0),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(objective)
    db.commit()
    db.refresh(objective)
    return objective


@router.get("/{objective_id}")
def get_objective(
    objective_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get objective with KPIs"""
    objective = db.query(ISMSObjective).filter(ISMSObjective.id == objective_id).first()
    if not objective:
        raise HTTPException(status_code=404, detail="Objective not found")
    return objective


@router.put("/{objective_id}")
def update_objective(
    objective_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Update objective"""
    objective = db.query(ISMSObjective).filter(ISMSObjective.id == objective_id).first()
    if not objective:
        raise HTTPException(status_code=404, detail="Objective not found")
    
    for key, value in payload.items():
        if hasattr(objective, key) and key not in ["id", "created_at", "created_by"]:
            setattr(objective, key, value)
    
    objective.updated_by = current_user.id
    db.commit()
    db.refresh(objective)
    return objective


# --- KPIs ---
@router.get("/kpis/all")
def list_all_kpis(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    category: str | None = None,
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all KPIs (Madde 9.1)"""
    query = db.query(KPI)
    if category:
        query = query.filter(KPI.category == category)
    if status_filter:
        query = query.filter(KPI.status == status_filter)
    
    total = query.count()
    items = query.order_by(KPI.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.post("/kpis", status_code=status.HTTP_201_CREATED)
def create_kpi(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Create KPI"""
    kpi = KPI(
        objective_id=payload.get("objective_id"),
        name=payload["name"],
        description=payload.get("description"),
        category=payload["category"],
        measurement_unit=payload["measurement_unit"],
        measurement_frequency=payload.get("measurement_frequency", "monthly"),
        target_value=payload["target_value"],
        current_value=payload.get("current_value"),
        threshold_min=payload.get("threshold_min"),
        threshold_max=payload.get("threshold_max"),
        data_source=payload.get("data_source"),
        responsible_person_id=payload.get("responsible_person_id"),
        status=payload.get("status", "active"),
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(kpi)
    db.commit()
    db.refresh(kpi)
    return kpi


@router.get("/kpis/{kpi_id}")
def get_kpi(
    kpi_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get KPI with measurements"""
    kpi = db.query(KPI).filter(KPI.id == kpi_id).first()
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    return kpi


@router.put("/kpis/{kpi_id}")
def update_kpi(
    kpi_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Update KPI"""
    kpi = db.query(KPI).filter(KPI.id == kpi_id).first()
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    
    for key, value in payload.items():
        if hasattr(kpi, key) and key not in ["id", "created_at", "created_by"]:
            setattr(kpi, key, value)
    
    kpi.updated_by = current_user.id
    db.commit()
    db.refresh(kpi)
    return kpi


# --- KPI Measurements ---
@router.post("/kpis/{kpi_id}/measurements", status_code=status.HTTP_201_CREATED)
def create_kpi_measurement(
    kpi_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """Add KPI measurement"""
    kpi = db.query(KPI).filter(KPI.id == kpi_id).first()
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    
    measurement = KPIMeasurement(
        kpi_id=kpi_id,
        measurement_date=payload["measurement_date"],
        value=payload["value"],
        notes=payload.get("notes"),
        measured_by_id=current_user.id,
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(measurement)
    
    # Update KPI current value
    kpi.current_value = payload["value"]
    kpi.updated_by = current_user.id
    
    db.commit()
    db.refresh(measurement)
    return measurement


@router.get("/kpis/{kpi_id}/measurements")
def get_kpi_measurements(
    kpi_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get KPI measurement history"""
    query = db.query(KPIMeasurement).filter(KPIMeasurement.kpi_id == kpi_id)
    total = query.count()
    items = query.order_by(KPIMeasurement.measurement_date.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": items}


@router.get("/kpis/summary/dashboard")
def get_kpi_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get KPI summary for dashboard"""
    total_kpis = db.query(KPI).filter(KPI.status == "active").count()
    at_risk = db.query(KPI).filter(KPI.status == "at_risk").count()
    achieved = db.query(KPI).filter(KPI.status == "achieved").count()
    
    # Average achievement percentage
    kpis = db.query(KPI).filter(KPI.status.in_(["active", "at_risk"])).all()
    achievement_rates = []
    for kpi in kpis:
        if kpi.target_value and kpi.current_value:
            rate = (kpi.current_value / kpi.target_value) * 100
            achievement_rates.append(min(rate, 100))  # Cap at 100%
    
    avg_achievement = round(sum(achievement_rates) / len(achievement_rates), 1) if achievement_rates else 0.0
    
    return {
        "total_kpis": total_kpis,
        "at_risk_count": at_risk,
        "achieved_count": achieved,
        "average_achievement_percentage": avg_achievement,
    }
