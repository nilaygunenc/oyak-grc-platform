"""
Olay Yönetimi (Incident Management) Router
===========================================
GET    /api/v1/incidents/summary  - Özet istatistikler
GET    /api/v1/incidents          - Listele
GET    /api/v1/incidents/{id}     - Tek olay
POST   /api/v1/incidents          - Yeni olay bildir
PUT    /api/v1/incidents/{id}     - Güncelle / durum değiştir
DELETE /api/v1/incidents/{id}     - Sil (yönetici)
"""

from __future__ import annotations

import logging
from collections import Counter
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.dependencies import get_current_user, require_manager_or_admin, require_write_permission
from app.models.incident import Incident
from app.models.user import User
from app.schemas.incident import (
    IncidentCreate,
    IncidentListResponse,
    IncidentResponse,
    IncidentSummary,
    IncidentUpdate,
)

logger = logging.getLogger(__name__)
router = APIRouter()


def _get_or_404(incident_id: int, db: Session) -> Incident:
    obj = db.query(Incident).filter(Incident.id == incident_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Olay bulunamadı.")
    return obj


# ---------------------------------------------------------------------------
# GET /summary
# ---------------------------------------------------------------------------

@router.get("/summary", response_model=IncidentSummary, summary="Olay Özeti")
def get_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    incidents = db.query(Incident).all()
    by_type = Counter(i.incident_type for i in incidents)
    return IncidentSummary(
        total=len(incidents),
        new_count=sum(1 for i in incidents if i.status == "new"),
        investigating=sum(1 for i in incidents if i.status == "investigating"),
        resolved_count=sum(1 for i in incidents if i.status in ("resolved", "closed")),
        critical_count=sum(1 for i in incidents if i.severity == "critical"),
        high_count=sum(1 for i in incidents if i.severity == "high"),
        by_type=dict(by_type),
    )


# ---------------------------------------------------------------------------
# GET /
# ---------------------------------------------------------------------------

@router.get("", response_model=IncidentListResponse, summary="Olayları Listele")
def list_incidents(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    severity:      Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    incident_type: Optional[str] = Query(None),
    search:        Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Incident).options(
        joinedload(Incident.reporter),
        joinedload(Incident.assignee),
    )

    if severity:
        query = query.filter(Incident.severity == severity)
    if status_filter:
        query = query.filter(Incident.status == status_filter)
    if incident_type:
        query = query.filter(Incident.incident_type == incident_type)
    if search:
        query = query.filter(Incident.title.ilike(f"%{search}%"))

    total = query.count()
    items = query.order_by(Incident.created_at.desc()).offset(skip).limit(limit).all()
    return IncidentListResponse(total=total, items=items)


# ---------------------------------------------------------------------------
# GET /{id}
# ---------------------------------------------------------------------------

@router.get("/{incident_id}", response_model=IncidentResponse, summary="Tek Olay")
def get_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _get_or_404(incident_id, db)


# ---------------------------------------------------------------------------
# POST /
# ---------------------------------------------------------------------------

@router.post("", response_model=IncidentResponse, status_code=status.HTTP_201_CREATED, summary="Olay Bildir")
def create_incident(
    payload: IncidentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    incident = Incident(
        incident_type=payload.incident_type.value,
        title=payload.title,
        description=payload.description,
        severity=payload.severity.value,
        status=payload.status.value,
        reported_by=current_user.id,
        assigned_to=payload.assigned_to,
        response_team=payload.response_team,
        resolution_notes=payload.resolution_notes,
        created_by=current_user.id,
        updated_by=current_user.id,
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)
    return incident


# ---------------------------------------------------------------------------
# PUT /{id}
# ---------------------------------------------------------------------------

@router.put("/{incident_id}", response_model=IncidentResponse, summary="Olay Güncelle")
def update_incident(
    incident_id: int,
    payload: IncidentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    incident = _get_or_404(incident_id, db)

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(incident, key, value.value if hasattr(value, "value") else value)

    # Çözüldü olarak işaretlenince resolved_at otomatik ayarla
    if payload.status and payload.status.value in ("resolved", "closed") and not incident.resolved_at:
        incident.resolved_at = datetime.now(tz=timezone.utc)

    incident.updated_by = current_user.id
    db.commit()
    db.refresh(incident)
    return incident


# ---------------------------------------------------------------------------
# DELETE /{id}
# ---------------------------------------------------------------------------

@router.delete("/{incident_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Olay Sil")
def delete_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    incident = _get_or_404(incident_id, db)
    db.delete(incident)
    db.commit()
    return None
