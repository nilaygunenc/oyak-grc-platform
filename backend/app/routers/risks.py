from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.risk import Risk
from app.models.regulation import Regulation
from app.models.policy import Policy
from app.models.asset import Asset
from app.models.mappings import RiskRegulationMapping, RiskPolicyMapping, RiskAssetMapping
from app.models.user import User
from app.schemas.risk import (
    RiskCreate, RiskUpdate, RiskResponse, RiskDetailResponse, RiskListResponse,
    RegulationBrief, PolicyBrief, AssetBrief,
)
from app.dependencies import get_current_user, require_manager_or_admin

router = APIRouter()


@router.get("/", response_model=RiskListResponse)
def list_risks(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    risk_level: str | None = Query(None),
    status: str | None = Query(None),
    owner_id: int | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List all risks with optional filters.
    """
    query = db.query(Risk)

    if risk_level:
        query = query.filter(Risk.risk_level == risk_level)
    if status:
        query = query.filter(Risk.status == status)
    if owner_id:
        query = query.filter(Risk.owner_id == owner_id)

    # Risk owners can only see their own risks
    if current_user.role == "risk_owner":
        query = query.filter(Risk.owner_id == current_user.id)

    total = query.count()
    risks = query.order_by(Risk.risk_score.desc()).offset(skip).limit(limit).all()
    return RiskListResponse(total=total, items=risks)


@router.post("/", response_model=RiskResponse, status_code=status.HTTP_201_CREATED)
def create_risk(
    payload: RiskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """
    Create a new risk. GRC Manager or Admin only.
    """
    risk = Risk(
        title=payload.title,
        description=payload.description,
        threat=payload.threat,
        vulnerability=payload.vulnerability,
        impact=payload.impact,
        likelihood=payload.likelihood,
        status=payload.status.value,
        owner_id=payload.owner_id or current_user.id,
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(risk)
    db.commit()
    db.refresh(risk)
    return risk


@router.get("/{risk_id}", response_model=RiskDetailResponse)
def get_risk(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get a specific risk with all mapped entities.
    """
    risk = db.query(Risk).options(joinedload(Risk.owner)).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    # Build detail response with mappings
    regulations = [
        RegulationBrief.model_validate(m.regulation)
        for m in risk.regulation_mappings
    ]
    policies = [
        PolicyBrief.model_validate(m.policy)
        for m in risk.policy_mappings
    ]
    assets = [
        AssetBrief.model_validate(m.asset)
        for m in risk.asset_mappings
    ]

    result = RiskDetailResponse.model_validate(risk)
    result.regulations = regulations
    result.policies = policies
    result.assets = assets
    return result


@router.put("/{risk_id}", response_model=RiskResponse)
def update_risk(
    risk_id: int,
    payload: RiskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Update a risk. Risk owners can update their own risks;
    GRC managers and admins can update any risk.
    """
    risk = db.query(Risk).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    # Authorization check
    if current_user.role == "risk_owner" and risk.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update your own risks")
    if current_user.role == "viewer":
        raise HTTPException(status_code=403, detail="Viewers cannot update risks")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(risk, field, value.value if hasattr(value, 'value') else value)

    risk.updated_by = current_user.id
    db.commit()
    db.refresh(risk)
    return risk


@router.delete("/{risk_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_risk(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """
    Archive (soft delete) a risk. GRC Manager or Admin only.
    """
    risk = db.query(Risk).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    risk.status = "closed"
    risk.updated_by = current_user.id
    db.commit()


# --- Mapping Endpoints ---

@router.post("/{risk_id}/regulations/{regulation_id}", status_code=status.HTTP_201_CREATED)
def add_regulation_mapping(
    risk_id: int,
    regulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Map a regulation to a risk."""
    risk = db.query(Risk).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    regulation = db.query(Regulation).filter(Regulation.id == regulation_id).first()
    if not regulation:
        raise HTTPException(status_code=404, detail="Regulation not found")

    existing = db.query(RiskRegulationMapping).filter_by(
        risk_id=risk_id, regulation_id=regulation_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Mapping already exists")

    mapping = RiskRegulationMapping(
        risk_id=risk_id,
        regulation_id=regulation_id,
        created_by=current_user.id,
    )
    db.add(mapping)
    db.commit()
    return {"message": "Regulation mapped to risk successfully"}


@router.delete("/{risk_id}/regulations/{regulation_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_regulation_mapping(
    risk_id: int,
    regulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Remove a regulation mapping from a risk."""
    mapping = db.query(RiskRegulationMapping).filter_by(
        risk_id=risk_id, regulation_id=regulation_id
    ).first()
    if not mapping:
        raise HTTPException(status_code=404, detail="Mapping not found")
    db.delete(mapping)
    db.commit()


@router.post("/{risk_id}/policies/{policy_id}", status_code=status.HTTP_201_CREATED)
def add_policy_mapping(
    risk_id: int,
    policy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Map a policy to a risk."""
    risk = db.query(Risk).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    existing = db.query(RiskPolicyMapping).filter_by(
        risk_id=risk_id, policy_id=policy_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Mapping already exists")

    mapping = RiskPolicyMapping(
        risk_id=risk_id,
        policy_id=policy_id,
        created_by=current_user.id,
    )
    db.add(mapping)
    db.commit()
    return {"message": "Policy mapped to risk successfully"}


@router.post("/{risk_id}/assets/{asset_id}", status_code=status.HTTP_201_CREATED)
def add_asset_mapping(
    risk_id: int,
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Map an asset to a risk."""
    risk = db.query(Risk).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    existing = db.query(RiskAssetMapping).filter_by(
        risk_id=risk_id, asset_id=asset_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Mapping already exists")

    mapping = RiskAssetMapping(
        risk_id=risk_id,
        asset_id=asset_id,
        created_by=current_user.id,
    )
    db.add(mapping)
    db.commit()
    return {"message": "Asset mapped to risk successfully"}
