"""
Varlık Yönetimi (Asset Management) Router
==========================================
Endpoint'ler:
  GET    /api/v1/assets          - Listele
  GET    /api/v1/assets/summary  - Özet istatistikler
  GET    /api/v1/assets/{id}     - Tek varlık (riskler dahil)
  POST   /api/v1/assets          - Yeni varlık
  PUT    /api/v1/assets/{id}     - Güncelle
  DELETE /api/v1/assets/{id}     - Sil (yönetici)
"""

from __future__ import annotations

import logging
from collections import Counter
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission
from app.models.asset import Asset
from app.models.mappings import RiskAssetMapping
from app.models.user import User
from app.schemas.asset import (
    AssetCreate,
    AssetDetailResponse,
    AssetListResponse,
    AssetResponse,
    AssetSummary,
    AssetUpdate,
    RiskBrief,
)

logger = logging.getLogger(__name__)
router = APIRouter()


# ---------------------------------------------------------------------------
# Yardımcı
# ---------------------------------------------------------------------------

def _get_asset_or_404(asset_id: int, db: Session) -> Asset:
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Varlık bulunamadı.")
    return asset


# ---------------------------------------------------------------------------
# GET /summary
# ---------------------------------------------------------------------------

@router.get("/summary", response_model=AssetSummary, summary="Varlık Özeti")
def get_asset_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Dashboard ve kart görünümü için özet istatistikler."""
    assets = db.query(Asset).all()
    by_type = Counter(a.asset_type for a in assets)
    return AssetSummary(
        total=len(assets),
        critical_count=sum(1 for a in assets if a.criticality == "critical"),
        high_count=sum(1 for a in assets if a.criticality == "high"),
        medium_count=sum(1 for a in assets if a.criticality == "medium"),
        low_count=sum(1 for a in assets if a.criticality == "low"),
        by_type=dict(by_type),
    )


# ---------------------------------------------------------------------------
# GET /
# ---------------------------------------------------------------------------

@router.get("", response_model=AssetListResponse, summary="Varlıkları Listele")
def list_assets(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    asset_type: Optional[str]  = Query(None, description="server, scada, software …"),
    criticality: Optional[str] = Query(None, description="critical, high, medium, low"),
    search: Optional[str]      = Query(None, description="Ad veya konum ara"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Asset).options(joinedload(Asset.owner))

    if asset_type:
        query = query.filter(Asset.asset_type == asset_type)
    if criticality:
        query = query.filter(Asset.criticality == criticality)
    if search:
        like = f"%{search}%"
        query = query.filter(
            Asset.name.ilike(like) | Asset.location.ilike(like)
        )

    total = query.count()
    items = query.order_by(Asset.criticality, Asset.name).offset(skip).limit(limit).all()
    return AssetListResponse(total=total, items=items)


# ---------------------------------------------------------------------------
# GET /{id}
# ---------------------------------------------------------------------------

@router.get("/{asset_id}", response_model=AssetDetailResponse, summary="Tek Varlık")
def get_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    asset = db.query(Asset).options(joinedload(Asset.owner)).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Varlık bulunamadı.")

    risks = [
        RiskBrief.model_validate(m.risk)
        for m in asset.risk_mappings
        if m.risk is not None
    ]
    result = AssetDetailResponse.model_validate(asset)
    result.risks = risks
    return result


# ---------------------------------------------------------------------------
# POST /
# ---------------------------------------------------------------------------

@router.post("", response_model=AssetResponse, status_code=status.HTTP_201_CREATED, summary="Yeni Varlık")
def create_asset(
    payload: AssetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    asset = Asset(
        asset_type=payload.asset_type.value,
        name=payload.name,
        description=payload.description,
        location=payload.location,
        criticality=payload.criticality.value,
        owner_id=payload.owner_id,
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


# ---------------------------------------------------------------------------
# PUT /{id}
# ---------------------------------------------------------------------------

@router.put("/{asset_id}", response_model=AssetResponse, summary="Varlık Güncelle")
def update_asset(
    asset_id: int,
    payload: AssetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    asset = _get_asset_or_404(asset_id, db)

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(asset, key, value.value if hasattr(value, "value") else value)

    asset.updated_by = current_user.id
    db.commit()
    db.refresh(asset)
    return asset


# ---------------------------------------------------------------------------
# DELETE /{id}
# ---------------------------------------------------------------------------

@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Varlık Sil")
def delete_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    """Varlığı siler. Sadece admin ve grc_manager."""
    asset = _get_asset_or_404(asset_id, db)
    db.delete(asset)
    db.commit()
    return None
