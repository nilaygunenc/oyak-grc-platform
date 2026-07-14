"""
Yedekleme Yönetimi (Backup Management) Router
==============================================
Endpoint'ler:
  GET    /api/v1/backups                        - Tüm kayıtları listele
  GET    /api/v1/backups/stats                  - Başarı oranı istatistikleri (grafik için)
  GET    /api/v1/backups/export                 - Excel olarak dışa aktar (.xlsx)
  GET    /api/v1/backups/{id}                   - Tek kayıt getir
  POST   /api/v1/backups                        - Yeni kayıt oluştur
  POST   /api/v1/backups/import                 - Excel dosyasından toplu içe aktar
  PUT    /api/v1/backups/{id}                   - Kayıt güncelle
  DELETE /api/v1/backups/{id}                   - Kayıt sil
  --- Yedekleme Geçmişi (BackupLog) ---
  GET    /api/v1/backups/{id}/logs              - Bir sunucunun tüm log geçmişi
  POST   /api/v1/backups/{id}/logs              - Yeni log kaydı ekle
  PUT    /api/v1/backups/{id}/logs/{log_id}     - Log güncelle
  DELETE /api/v1/backups/{id}/logs/{log_id}     - Log sil
"""

from __future__ import annotations

import io
import logging
import re
from typing import Optional

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from fastapi.responses import StreamingResponse
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import (
    get_current_user,
    require_manager_or_admin,
    require_write_permission,
)
from app.models.backup import Backup, BackupLog
from app.models.user import User
from app.schemas.backup import (
    BackupCreate,
    BackupImportResponse,
    BackupImportRow,
    BackupListResponse,
    BackupLogCreate,
    BackupLogListResponse,
    BackupLogResponse,
    BackupLogUpdate,
    BackupResponse,
    BackupUpdate,
    ImportRowError,
)

logger = logging.getLogger(__name__)

router = APIRouter()

# ---------------------------------------------------------------------------
# Eşleştirme Sözlüğü — Excel Türkçe Başlık ↔ DB Kolon Adı
# ---------------------------------------------------------------------------

EXCEL_TO_DB: dict[str, str] = {
    "Sınıflandırma Kodu": "classification_code",
    "Sınıflandırma Adı": "classification_name",
    "Sunucu Adı": "server_name",
    "IP": "ip_address",
    "Yedekleme Tipi": "backup_type",
    "Yedeklendiği Sunucu": "backup_target_server",
    "Saklama Süresi": "retention_period_days",
    "Yedekleme Sıklığı": "frequency",
    "Lokasyon": "location",
    "Sorumlu": "responsible_person",
    "Açıklama": "description",
}

DB_TO_EXCEL: dict[str, str] = {v: k for k, v in EXCEL_TO_DB.items()}
EXPORT_COLUMNS: list[str] = list(EXCEL_TO_DB.keys())

# ---------------------------------------------------------------------------
# Normalize Fonksiyonları
# ---------------------------------------------------------------------------

def _normalize_classification_code(raw) -> int:
    if raw is None:
        return 3
    nums = re.findall(r'\d+', str(raw).strip())
    if nums:
        n = int(nums[-1])
        return max(1, min(10, n))
    return 3


BACKUP_TYPE_MAP: dict[str, str] = {
    "azure backup": "Azure Backup",
    "veeam backup": "Veeam Backup",
    "veeam": "Veeam Backup",
    "acronis backup": "Acronis Backup",
    "acronis": "Acronis Backup",
    "commvault": "Commvault",
    "veritas netbackup": "Veritas NetBackup",
    "veritas": "Veritas NetBackup",
    "netbackup": "Veritas NetBackup",
    "tam yedekleme": "Veeam Backup",
    "tam": "Veeam Backup",
    "artımlı": "Veeam Backup",
    "artimlı": "Veeam Backup",
    "artimli": "Veeam Backup",
    "incremental": "Veeam Backup",
    "diferansiyel": "Veeam Backup",
    "differential": "Veeam Backup",
    "snapshot": "Azure Backup",
    "bulut": "Azure Backup",
    "cloud": "Azure Backup",
    "diğer": "Diğer",
    "diger": "Diğer",
    "other": "Diğer",
}

def _normalize_backup_type(raw) -> str:
    if raw is None:
        return "Diğer"
    return BACKUP_TYPE_MAP.get(str(raw).strip().lower(), str(raw).strip() if raw else "Diğer")


FREQUENCY_MAP: dict[str, str] = {
    "günlük": "Günlük", "gunluk": "Günlük", "daily": "Günlük",
    "haftalık": "Haftalık", "haftalik": "Haftalık", "weekly": "Haftalık",
    "aylık": "Aylık", "aylik": "Aylık", "monthly": "Aylık",
    "saatlik": "Saatlik", "hourly": "Saatlik",
    "gerçek zamanlı": "Gerçek Zamanlı", "gercek zamanli": "Gerçek Zamanlı",
    "real time": "Gerçek Zamanlı", "realtime": "Gerçek Zamanlı",
}

def _normalize_frequency(raw) -> str:
    if raw is None:
        return "Günlük"
    return FREQUENCY_MAP.get(str(raw).strip().lower(), str(raw).strip() if raw else "Günlük")


CLASSIFICATION_NAME_MAP: dict[str, str] = {
    "düşük": "Düşük", "dusuk": "Düşük", "low": "Düşük",
    "orta": "Orta", "medium": "Orta",
    "yüksek": "Yüksek", "yuksek": "Yüksek", "high": "Yüksek",
    "çok yüksek": "Çok Yüksek", "cok yuksek": "Çok Yüksek",
    "very high": "Çok Yüksek", "kritik": "Çok Yüksek", "critical": "Çok Yüksek",
    "kritik sistemler": "Çok Yüksek", "web sistemleri": "Orta",
    "erp sistemleri": "Yüksek", "dosya sunucuları": "Orta",
    "test ortamları": "Düşük", "e-posta sistemleri": "Yüksek",
    "uygulama sunucuları": "Yüksek", "crm sistemleri": "Yüksek",
}

def _normalize_classification_name(raw) -> str:
    if raw is None:
        return "Orta"
    return CLASSIFICATION_NAME_MAP.get(str(raw).strip().lower(), "Orta")


def _normalize_retention_days(raw) -> Optional[int]:
    if raw is None:
        return None
    nums = re.findall(r'\d+', str(raw))
    return int(nums[0]) if nums else None


# ===========================================================================
# BACKUP CRUD
# ===========================================================================

@router.post(
    "/sync-excel",
    summary="Excel Dosyasından Manuel Senkronizasyon",
    description="""
Belirtilen (veya varsayılan) yoldaki `.xlsx` dosyasını okuyarak
Backup + BackupLog tablolarını **Upsert** mantığıyla günceller.

- `file_path` boş bırakılırsa `settings.BACKUP_EXCEL_WATCH_PATH` kullanılır
- `force=true` gönderilirse dosya değişmemiş olsa bile çalıştırır
- Celery yoksa **senkron** olarak doğrudan çalışır
- Celery varsa arka planda asenkron başlatır
""",
)
def trigger_excel_sync(
    file_path: Optional[str] = None,
    force: bool = False,
    background: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    from app.services.backup_excel_sync import sync_backup_excel

    if background:
        # Celery varsa asenkron başlat
        try:
            from app.worker import sync_backup_excel_task
            task = sync_backup_excel_task.delay(file_path=file_path, force=force)
            return {
                "status": "queued",
                "task_id": task.id,
                "message": "Senkronizasyon arka planda başlatıldı.",
                "file_path": file_path or "default (settings)",
            }
        except Exception:
            logger.warning("Celery bağlantısı yok, senkron çalıştırılıyor.")

    # Celery yoksa veya background=False ise doğrudan çalıştır
    result = sync_backup_excel(
        file_path=file_path,
        system_user_id=current_user.id,
        db=db,
        force=force,
    )
    return result


# ===========================================================================
# BACKUP STATS
# ===========================================================================

@router.get(
    "/stats",
    summary="Yedekleme Başarı Oranı İstatistikleri",
)
def get_backup_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Algoritma (2 SQL sorgusu):

    1. Subquery → her backup_id için MAX(operation_date)
    2. JOIN → o tarihe ait BackupLog.status'larını çek
    3. Python'da GROUP BY status → count → yüzde hesapla
    """
    from sqlalchemy import func

    # ── Adım 1: Her backup için en son log tarihini bul ──────────────────
    latest_subq = (
        db.query(
            BackupLog.backup_id,
            func.max(BackupLog.operation_date).label("max_date"),
        )
        .group_by(BackupLog.backup_id)
        .subquery()
    )

    # ── Adım 2: En son tarihe ait status değerlerini getir ───────────────
    latest_statuses = (
        db.query(BackupLog.status)
        .join(
            latest_subq,
            (BackupLog.backup_id      == latest_subq.c.backup_id) &
            (BackupLog.operation_date == latest_subq.c.max_date),
        )
        .all()
    )

    # Log kaydı olmayan backup sayısını da hesaba kat
    total_backups     = db.query(Backup).count()
    backups_with_logs = len(latest_statuses)
    no_log_count      = total_backups - backups_with_logs

    # ── Adım 3: Status bazında say ───────────────────────────────────────
    STATUS_DISPLAY = {
        "Başarılı":     "Başarılı",
        "Başarısız":    "Başarısız",
        "Atlandı":      "Atlandı",
        "Devam Ediyor": "Devam Ediyor",
    }

    counts: dict[str, int] = {label: 0 for label in STATUS_DISPLAY.values()}
    counts["Bilinmiyor"] = no_log_count  # log girişi olmayan sunucular

    for (raw_status,) in latest_statuses:
        display = STATUS_DISPLAY.get(raw_status, "Bilinmiyor")
        counts[display] = counts.get(display, 0) + 1

    # Sıfır olan durumları çıkar (temiz görünüm için)
    counts = {k: v for k, v in counts.items() if v > 0}

    total = total_backups or 1  # sıfıra bölme koruması

    # ── Adım 4: Yüzde hesapla ────────────────────────────────────────────
    percentages = {
        label: round((count / total) * 100, 1)
        for label, count in counts.items()
    }

    return {
        "labels":     list(counts.keys()),
        "data":       list(percentages.values()),   # yüzdesel
        "raw_counts": counts,                        # adet
        "total":      total_backups,
        "with_logs":  backups_with_logs,
        "no_log":     no_log_count,
    }


@router.get("", response_model=BackupListResponse, summary="Yedek Kayıtlarını Listele")
def list_backups(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    server_name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Backup)
    if server_name:
        query = query.filter(Backup.server_name.ilike(f"%{server_name}%"))
    total = query.count()
    items = query.order_by(Backup.created_at.desc()).offset(skip).limit(limit).all()
    return BackupListResponse(total=total, items=items)


@router.get(
    "/export",
    summary="Yedek Kayıtlarını Excel Olarak Dışa Aktar",
    response_class=StreamingResponse,
)
def export_backups(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Her Backup kaydı için SADECE EN SON log kaydını (subquery ile) çeker.
    Excel'de her sunucu tek satır — güncel Durum + Son Güncelleme ile birlikte.
    """
    try:
        from sqlalchemy import func

        # ── Subquery: her backup_id için en son operation_date ──────────────
        latest_log_subq = (
            db.query(
                BackupLog.backup_id,
                func.max(BackupLog.operation_date).label("max_date"),
            )
            .group_by(BackupLog.backup_id)
            .subquery()
        )

        # ── En son log kaydını join ile tek sorguda çek ──────────────────────
        latest_logs_q = (
            db.query(BackupLog)
            .join(
                latest_log_subq,
                (BackupLog.backup_id   == latest_log_subq.c.backup_id) &
                (BackupLog.operation_date == latest_log_subq.c.max_date),
            )
        )
        # backup_id → son BackupLog dict'i
        last_log_map: dict[int, BackupLog] = {
            log.backup_id: log for log in latest_logs_q.all()
        }

        # ── Ana kayıtları sunucu adına göre sıralı çek ──────────────────────
        records = db.query(Backup).order_by(Backup.server_name).all()

        # ── Satır verilerini oluştur ─────────────────────────────────────────
        rows = []
        for record in records:
            row = {
                DB_TO_EXCEL.get(col, col): getattr(record, col, None)
                for col in EXCEL_TO_DB.values()
            }
            last_log = last_log_map.get(record.id)
            row["Durum"]          = last_log.status if last_log else "—"
            row["Son Güncelleme"] = (
                last_log.operation_date.strftime("%d.%m.%Y %H:%M")
                if last_log else "—"
            )
            rows.append(row)

        # ── DataFrame oluştur — kolon sırası sabit ──────────────────────────
        export_cols = list(EXPORT_COLUMNS) + ["Durum", "Son Güncelleme"]
        df = pd.DataFrame(rows, columns=export_cols)

        # Enum değerlerini string'e çevir
        for col in df.columns:
            df[col] = df[col].apply(lambda x: x.value if hasattr(x, "value") else x)

        # ── openpyxl ile Excel üret ──────────────────────────────────────────
        from openpyxl.styles import Font, PatternFill, Alignment
        from openpyxl.utils import get_column_letter

        output = io.BytesIO()
        with pd.ExcelWriter(output, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Yedekleme Yönetimi")
            ws = writer.sheets["Yedekleme Yönetimi"]

            # Başlık satırı stilini ayarla
            header_fill = PatternFill("solid", fgColor="1E3A5F")
            for cell in ws[1]:
                cell.font      = Font(bold=True, color="FFFFFF", size=10)
                cell.fill      = header_fill
                cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

            # Durum sütununa renk uygula
            durum_col_idx = export_cols.index("Durum") + 1
            status_colors = {
                "Başarılı":     "C6EFCE",   # yeşil
                "Başarısız":    "FFC7CE",   # kırmızı
                "Atlandı":      "FFEB9C",   # sarı
                "Devam Ediyor": "BDD7EE",   # mavi
            }
            for row_num in range(2, ws.max_row + 1):
                cell = ws.cell(row=row_num, column=durum_col_idx)
                color = status_colors.get(str(cell.value), None)
                if color:
                    cell.fill = PatternFill("solid", fgColor=color)

            # Kolon genişliklerini otomatik ayarla
            for idx, col in enumerate(df.columns, start=1):
                max_len = max(
                    len(str(col)),
                    df[col].astype(str).str.len().max() if not df.empty else 0,
                )
                ws.column_dimensions[get_column_letter(idx)].width = min(max_len + 4, 50)

            # Satır yüksekliğini ayarla
            ws.row_dimensions[1].height = 30

        output.seek(0)
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": 'attachment; filename="oyak_grc_backups.xlsx"'},
        )

    except Exception as exc:
        logger.exception("Excel export hatası: %s", exc)
        raise HTTPException(status_code=500, detail="Excel oluşturulamadı.") from exc


@router.get("/{backup_id}", response_model=BackupResponse, summary="Tek Yedek Kaydını Getir")
def get_backup(backup_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    backup = db.query(Backup).filter(Backup.id == backup_id).first()
    if not backup:
        raise HTTPException(status_code=404, detail="Yedekleme kaydı bulunamadı.")
    return backup


@router.post("", response_model=BackupResponse, status_code=status.HTTP_201_CREATED, summary="Yeni Yedekleme Kaydı Oluştur")
def create_backup(payload: BackupCreate, db: Session = Depends(get_db), current_user: User = Depends(require_write_permission)):
    backup = Backup(**payload.model_dump(), created_by=current_user.id)
    db.add(backup)
    db.commit()
    db.refresh(backup)
    return backup


@router.post(
    "/import",
    response_model=BackupImportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Excel Dosyasından Toplu İçe Aktarma",
)
async def import_backups(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    if not file.filename or not file.filename.endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Sadece .xlsx dosyası kabul edilir.")

    try:
        df = pd.read_excel(io.BytesIO(await file.read()), engine="openpyxl", dtype=str)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Excel okunamadı: {exc}") from exc

    required_headers = [h for h in EXCEL_TO_DB if h != "Açıklama"]
    missing = [h for h in required_headers if h not in df.columns]
    if missing:
        raise HTTPException(status_code=422, detail=f"Eksik başlıklar: {', '.join(missing)}")

    if "Açıklama" not in df.columns:
        df["Açıklama"] = None

    df = df.rename(columns=EXCEL_TO_DB)
    df = df.where(df.notna() & (df != ""), other=None)

    success_count, row_errors, bulk_records = 0, [], []

    for row_idx, row in df.iterrows():
        row_number = int(row_idx) + 2
        row_data = row.to_dict()

        row_data["classification_code"] = _normalize_classification_code(row_data.get("classification_code"))
        row_data["classification_name"] = _normalize_classification_name(row_data.get("classification_name"))
        row_data["backup_type"]         = _normalize_backup_type(row_data.get("backup_type"))
        row_data["frequency"]           = _normalize_frequency(row_data.get("frequency"))
        row_data["retention_period_days"] = _normalize_retention_days(row_data.get("retention_period_days"))

        try:
            validated = BackupImportRow(**row_data)
            bulk_records.append(Backup(**validated.model_dump(), created_by=current_user.id))
            success_count += 1
        except ValidationError as ve:
            row_errors.append(ImportRowError(
                row=row_number,
                errors=[f"{'.'.join(str(l) for l in e['loc'])}: {e['msg']}" for e in ve.errors()],
            ))

    if bulk_records:
        try:
            db.bulk_save_objects(bulk_records)
            db.commit()
        except Exception as exc:
            db.rollback()
            raise HTTPException(status_code=500, detail=f"DB kayıt hatası: {exc}") from exc

    return BackupImportResponse(success_count=success_count, error_count=len(row_errors), errors=row_errors)


@router.put("/{backup_id}", response_model=BackupResponse, summary="Yedekleme Kaydını Güncelle")
def update_backup(backup_id: int, payload: BackupUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_write_permission)):
    backup = db.query(Backup).filter(Backup.id == backup_id).first()
    if not backup:
        raise HTTPException(status_code=404, detail="Yedekleme kaydı bulunamadı.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(backup, key, value)
    db.commit()
    db.refresh(backup)
    return backup


@router.delete("/{backup_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Yedekleme Kaydını Sil")
def delete_backup(backup_id: int, db: Session = Depends(get_db), current_user: User = Depends(require_manager_or_admin)):
    backup = db.query(Backup).filter(Backup.id == backup_id).first()
    if not backup:
        raise HTTPException(status_code=404, detail="Yedekleme kaydı bulunamadı.")
    db.delete(backup)
    db.commit()
    return None


# ===========================================================================
# BACKUP LOG — Yedekleme Geçmişi  (backups/{id}/logs)
# ===========================================================================

def _get_backup_or_404(backup_id: int, db: Session) -> Backup:
    backup = db.query(Backup).filter(Backup.id == backup_id).first()
    if not backup:
        raise HTTPException(status_code=404, detail="Yedekleme kaydı bulunamadı.")
    return backup


@router.get(
    "/{backup_id}/logs",
    response_model=BackupLogListResponse,
    summary="Yedekleme Geçmişini Listele",
)
def list_backup_logs(
    backup_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Belirtilen backup kaydına ait tüm log geçmişini döner.
    En yeni log en üstte gelir.
    """
    _get_backup_or_404(backup_id, db)

    query = db.query(BackupLog).filter(BackupLog.backup_id == backup_id)
    if status_filter:
        query = query.filter(BackupLog.status == status_filter)

    total = query.count()
    items = query.order_by(BackupLog.operation_date.desc()).offset(skip).limit(limit).all()
    return BackupLogListResponse(total=total, items=items)


@router.post(
    "/{backup_id}/logs",
    response_model=BackupLogResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Yedekleme Log Kaydı Ekle",
)
def create_backup_log(
    backup_id: int,
    payload: BackupLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    """
    Bir yedekleme tanımına yeni bir geçmiş kaydı (log) ekler.
    technician_name JWT token'daki kullanıcıdan otomatik alınır.
    """
    _get_backup_or_404(backup_id, db)

    log = BackupLog(
        backup_id=backup_id,
        operation_date=payload.operation_date,
        status=payload.status,
        notes=payload.notes,
        # Kullanıcı adını JWT'den otomatik al — payload'dan gelen değeri yok say
        technician_name=current_user.full_name or current_user.username,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.put(
    "/{backup_id}/logs/{log_id}",
    response_model=BackupLogResponse,
    summary="Yedekleme Log Kaydını Güncelle",
)
def update_backup_log(
    backup_id: int,
    log_id: int,
    payload: BackupLogUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_write_permission),
):
    _get_backup_or_404(backup_id, db)

    log = db.query(BackupLog).filter(
        BackupLog.id == log_id,
        BackupLog.backup_id == backup_id,
    ).first()
    if not log:
        raise HTTPException(status_code=404, detail="Log kaydı bulunamadı.")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(log, key, value)
    db.commit()
    db.refresh(log)
    return log


@router.delete(
    "/{backup_id}/logs/{log_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Yedekleme Log Kaydını Sil",
)
def delete_backup_log(
    backup_id: int,
    log_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager_or_admin),
):
    _get_backup_or_404(backup_id, db)

    log = db.query(BackupLog).filter(
        BackupLog.id == log_id,
        BackupLog.backup_id == backup_id,
    ).first()
    if not log:
        raise HTTPException(status_code=404, detail="Log kaydı bulunamadı.")

    db.delete(log)
    db.commit()
    return None
