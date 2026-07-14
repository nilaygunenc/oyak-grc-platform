from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.models.regulation import Regulation
from app.models.mappings import PolicyRegulationMapping
from app.models.policy import Policy
from app.models.user import User
from app.schemas.regulation import (
    RegulationCreate, RegulationUpdate, RegulationResponse,
    RegulationListResponse, ComplianceSummaryResponse, ComplianceSummaryItem,
)
from app.dependencies import get_current_user, require_manager_or_admin

router = APIRouter()


@router.get("/", response_model=RegulationListResponse)
def list_regulations(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    framework: str | None = Query(None, description="Filter by framework name"),
    compliance_status: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List all regulation articles with optional filters.
    """
    query = db.query(Regulation)

    if framework:
        query = query.filter(Regulation.framework_name == framework)
    if compliance_status:
        query = query.filter(Regulation.compliance_status == compliance_status)

    total = query.count()
    regulations = query.order_by(
        Regulation.framework_name, Regulation.article_number
    ).offset(skip).limit(limit).all()

    return RegulationListResponse(total=total, items=regulations)


@router.post("/", response_model=RegulationResponse, status_code=status.HTTP_201_CREATED)
def create_regulation(
    payload: RegulationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """
    Create a new regulation article. GRC Manager or Admin only.
    """
    existing = db.query(Regulation).filter(
        Regulation.framework_name == payload.framework_name,
        Regulation.article_number == payload.article_number,
    ).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Article {payload.article_number} already exists for {payload.framework_name}",
        )

    regulation = Regulation(
        framework_name=payload.framework_name,
        article_number=payload.article_number,
        title=payload.title,
        description=payload.description,
        compliance_status=payload.compliance_status.value,
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(regulation)
    db.commit()
    db.refresh(regulation)
    return regulation


@router.get("/summary", response_model=ComplianceSummaryResponse)
def get_compliance_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return compliance percentage per framework and overall.
    Formula: compliant_articles / total_articles × 100
    """
    # Get counts grouped by framework and status
    results = db.query(
        Regulation.framework_name,
        Regulation.compliance_status,
        func.count(Regulation.id).label("count"),
    ).group_by(
        Regulation.framework_name, Regulation.compliance_status
    ).all()

    # Aggregate by framework
    framework_data: dict[str, dict] = {}
    for row in results:
        fw = row.framework_name
        if fw not in framework_data:
            framework_data[fw] = {
                "total": 0, "compliant": 0,
                "partially_compliant": 0, "non_compliant": 0,
            }
        framework_data[fw]["total"] += row.count
        framework_data[fw][row.compliance_status] += row.count

    # Build response items
    framework_items = []
    total_all = 0
    total_compliant = 0

    for fw_name, data in framework_data.items():
        pct = round((data["compliant"] / data["total"]) * 100, 1) if data["total"] > 0 else 0.0
        framework_items.append(ComplianceSummaryItem(
            framework_name=fw_name,
            total=data["total"],
            compliant=data["compliant"],
            partially_compliant=data["partially_compliant"],
            non_compliant=data["non_compliant"],
            compliance_percentage=pct,
        ))
        total_all += data["total"]
        total_compliant += data["compliant"]

    overall_pct = round((total_compliant / total_all) * 100, 1) if total_all > 0 else 0.0

    return ComplianceSummaryResponse(
        frameworks=framework_items,
        overall_percentage=overall_pct,
    )


@router.get("/{regulation_id}", response_model=RegulationResponse)
def get_regulation(
    regulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific regulation article."""
    regulation = db.query(Regulation).filter(Regulation.id == regulation_id).first()
    if not regulation:
        raise HTTPException(status_code=404, detail="Regulation not found")
    return regulation


@router.put("/{regulation_id}", response_model=RegulationResponse)
def update_regulation(
    regulation_id: int,
    payload: RegulationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Update a regulation article's compliance status or details."""
    regulation = db.query(Regulation).filter(Regulation.id == regulation_id).first()
    if not regulation:
        raise HTTPException(status_code=404, detail="Regulation not found")

    if payload.title is not None:
        regulation.title = payload.title
    if payload.description is not None:
        regulation.description = payload.description
    if payload.compliance_status is not None:
        regulation.compliance_status = payload.compliance_status.value

    regulation.updated_by = current_user.id
    db.commit()
    db.refresh(regulation)
    return regulation


@router.delete("/{regulation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_regulation(
    regulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Delete a regulation article."""
    regulation = db.query(Regulation).filter(Regulation.id == regulation_id).first()
    if not regulation:
        raise HTTPException(status_code=404, detail="Regulation not found")
    db.delete(regulation)
    db.commit()


# --- Policy mapping ---

@router.post("/{regulation_id}/policies/{policy_id}", status_code=status.HTTP_201_CREATED)
def map_policy_to_regulation(
    regulation_id: int,
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Map a policy to a regulation article."""
    regulation = db.query(Regulation).filter(Regulation.id == regulation_id).first()
    if not regulation:
        raise HTTPException(status_code=404, detail="Regulation not found")

    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    existing = db.query(PolicyRegulationMapping).filter_by(
        policy_id=policy_id, regulation_id=regulation_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Mapping already exists")

    mapping = PolicyRegulationMapping(
        policy_id=policy_id,
        regulation_id=regulation_id,
        created_by=current_user.id,
    )
    db.add(mapping)
    db.commit()
    return {"message": "Policy mapped to regulation successfully"}
