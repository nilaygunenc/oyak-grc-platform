from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.dependencies import get_current_user, require_write_permission, require_manager_or_admin
from app.models.user import User
from app.models.vm import VirtualMachine
from app.schemas.vm import VMCreate, VMUpdate, VMResponse, VMListResponse

router = APIRouter()


class VMSummaryResponse(BaseModel):
    total_vms: int
    running_vms: int
    stopped_vms: int
    maintenance_vms: int
    critical_risk_vms: int
    high_risk_vms: int


@router.get("/summary", response_model=VMSummaryResponse)
def get_vm_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),  # All authenticated users
):
    """
    Get summary statistics for VMs.
    Permission: All authenticated users
    """
    total = db.query(VirtualMachine).count()
    running = db.query(VirtualMachine).filter(VirtualMachine.status == "Çalışıyor").count()
    stopped = db.query(VirtualMachine).filter(VirtualMachine.status == "Kapalı").count()
    maintenance = db.query(VirtualMachine).filter(VirtualMachine.status == "Bakımda").count()
    critical_risk = db.query(VirtualMachine).filter(VirtualMachine.risk_level == "Kritik").count()
    high_risk = db.query(VirtualMachine).filter(VirtualMachine.risk_level == "Yüksek").count()
    
    return VMSummaryResponse(
        total_vms=total,
        running_vms=running,
        stopped_vms=stopped,
        maintenance_vms=maintenance,
        critical_risk_vms=critical_risk,
        high_risk_vms=high_risk,
    )


@router.get("", response_model=VMListResponse)
def list_vms(
    status_filter: Optional[str] = Query(None, alias="status"),
    risk_filter: Optional[str] = Query(None, alias="risk_level"),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),  # All authenticated users
):
    """
    List all VMs with optional filters.
    Permission: All authenticated users
    """
    query = db.query(VirtualMachine)
    
    if status_filter:
        query = query.filter(VirtualMachine.status == status_filter)
    if risk_filter:
        query = query.filter(VirtualMachine.risk_level == risk_filter)
    
    total = query.count()
    items = query.order_by(VirtualMachine.created_at.desc()).offset(skip).limit(limit).all()
    
    return VMListResponse(total=total, items=items)


@router.get("/{vm_id}", response_model=VMResponse)
def get_vm(
    vm_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),  # All authenticated users
):
    """
    Get a single VM by ID.
    Permission: All authenticated users
    """
    vm = db.query(VirtualMachine).filter(VirtualMachine.id == vm_id).first()
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    return vm


@router.post("", response_model=VMResponse, status_code=status.HTTP_201_CREATED)
def create_vm(
    payload: VMCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),  # Requires write permission
):
    """
    Create a new VM record.
    Permission: admin, grc_manager, auditor, risk_owner (not viewer)
    """
    # Check if VM name already exists
    existing = db.query(VirtualMachine).filter(VirtualMachine.vm_name == payload.vm_name).first()
    if existing:
        raise HTTPException(status_code=400, detail="VM name already exists")
    
    vm = VirtualMachine(
        **payload.model_dump(),
        created_by=current_user.id,
    )
    db.add(vm)
    db.commit()
    db.refresh(vm)
    return vm


@router.put("/{vm_id}", response_model=VMResponse)
def update_vm(
    vm_id: int,
    payload: VMUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),  # Requires write permission
):
    """
    Update an existing VM.
    Permission: admin, grc_manager, auditor, risk_owner (not viewer)
    """
    vm = db.query(VirtualMachine).filter(VirtualMachine.id == vm_id).first()
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(vm, key, value)
    
    db.commit()
    db.refresh(vm)
    return vm


@router.delete("/{vm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vm(
    vm_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),  # Only managers and admins
):
    """
    Delete a VM record.
    Permission: admin, grc_manager only
    """
    vm = db.query(VirtualMachine).filter(VirtualMachine.id == vm_id).first()
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    
    db.delete(vm)
    db.commit()
    return None
