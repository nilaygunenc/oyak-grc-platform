"""
APScheduler — Gömülü Arka Plan Görev Zamanlayıcı
=================================================
Redis veya Celery gerektirmez. Uvicorn başladığında otomatik devreye girer.

Kayıtlı görevler:
  - ingest_backup_excel  : Her N dakikada bir Excel dosyasını kontrol eder
  - check_backup_skips   : Her gece 02:00'de atlanmış yedeklemeleri işaretler
"""

import logging
import os
import re
from datetime import datetime, timezone
from typing import Optional

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger

from app.core.config import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Tek scheduler örneği — uygulama genelinde paylaşılır
# ---------------------------------------------------------------------------
scheduler = BackgroundScheduler(timezone="Europe/Istanbul")

# Basit bellek-içi mtime cache (process ömrü boyunca geçerli)
_last_mtime: Optional[float] = None

# ---------------------------------------------------------------------------
# Normalize yardımcıları
# ---------------------------------------------------------------------------
_FREQ_MAP = {
    "günlük":"Günlük", "gunluk":"Günlük", "daily":"Günlük",
    "haftalık":"Haftalık", "haftalik":"Haftalık", "weekly":"Haftalık",
    "aylık":"Aylık", "aylik":"Aylık", "monthly":"Aylık",
    "saatlik":"Saatlik", "hourly":"Saatlik",
    "gerçek zamanlı":"Gerçek Zamanlı",
}
_TYPE_MAP = {
    "azure backup":"Azure Backup", "veeam backup":"Veeam Backup",
    "veeam":"Veeam Backup", "acronis":"Acronis Backup",
    "commvault":"Commvault", "veritas":"Veritas NetBackup",
    "tam yedekleme":"Veeam Backup", "artımlı":"Veeam Backup",
    "diferansiyel":"Veeam Backup", "snapshot":"Azure Backup",
    "diğer":"Diğer", "other":"Diğer",
}
_CLS_MAP = {
    "düşük":"Düşük", "low":"Düşük",
    "orta":"Orta", "medium":"Orta",
    "yüksek":"Yüksek", "high":"Yüksek",
    "çok yüksek":"Çok Yüksek", "very high":"Çok Yüksek", "kritik":"Çok Yüksek",
}
_EXCEL_TO_DB = {
    "Sınıflandırma Kodu":"classification_code",
    "Sınıflandırma Adı":"classification_name",
    "Sunucu Adı":"server_name",
    "IP":"ip_address",
    "Yedekleme Tipi":"backup_type",
    "Yedeklendiği Sunucu":"backup_target_server",
    "Saklama Süresi":"retention_period_days",
    "Yedekleme Sıklığı":"frequency",
    "Lokasyon":"location",
    "Sorumlu":"responsible_person",
    "Açıklama":"description",
}


def _n(mapping, raw, default=""):
    if raw is None: return default
    return mapping.get(str(raw).strip().lower(), str(raw).strip() or default)


def _ni(raw):
    if raw is None: return None
    nums = re.findall(r'\d+', str(raw))
    return int(nums[0]) if nums else None


def _nc(raw):
    if raw is None: return 3
    nums = re.findall(r'\d+', str(raw).strip())
    return max(1, min(10, int(nums[-1]))) if nums else 3


def _parse(row: dict) -> dict:
    return {
        "classification_code":  _nc(row.get("classification_code")),
        "classification_name":  _n(_CLS_MAP, row.get("classification_name"), "Orta"),
        "server_name":          str(row.get("server_name", "")).strip(),
        "ip_address":           str(row.get("ip_address", "")).strip() or None,
        "backup_type":          _n(_TYPE_MAP, row.get("backup_type"), "Diğer"),
        "backup_target_server": str(row.get("backup_target_server","")).strip() or None,
        "retention_period_days":_ni(row.get("retention_period_days")),
        "frequency":            _n(_FREQ_MAP, row.get("frequency"), "Günlük"),
        "location":             str(row.get("location","")).strip() or None,
        "responsible_person":   str(row.get("responsible_person","")).strip() or None,
        "description":          str(row.get("description","")).strip() or None,
    }


# ---------------------------------------------------------------------------
# Görev 1 — Excel İçe Aktarma
# ---------------------------------------------------------------------------
def ingest_backup_excel(force: bool = False) -> dict:
    """
    mtime kontrolüyle Excel dosyasını okur, Backup + BackupLog tablolarını
    Upsert mantığıyla günceller.
    """
    global _last_mtime

    path = settings.BACKUP_EXCEL_WATCH_PATH

    if not os.path.exists(path):
        logger.warning("[Scheduler] Excel bulunamadı: %s", path)
        return {"status": "file_not_found"}

    current_mtime = os.path.getmtime(path)
    if not force and _last_mtime is not None and current_mtime == _last_mtime:
        logger.debug("[Scheduler] Dosya değişmemiş, atlanıyor.")
        return {"status": "no_change"}

    logger.info("[Scheduler] Excel değişti, içe aktarma başlıyor: %s", path)

    import pandas as pd
    try:
        df = pd.read_excel(path, engine="openpyxl", dtype=str)
    except Exception as exc:
        logger.exception("[Scheduler] Excel okunamadı: %s", exc)
        return {"status": "read_error", "error": str(exc)}

    required = [h for h in _EXCEL_TO_DB if h != "Açıklama"]
    missing  = [h for h in required if h not in df.columns]
    if missing:
        logger.error("[Scheduler] Eksik başlıklar: %s", missing)
        return {"status": "missing_headers", "missing": missing}

    if "Açıklama" not in df.columns:
        df["Açıklama"] = None

    df = df.rename(columns=_EXCEL_TO_DB)
    df = df.where(df.notna() & (df != ""), other=None)

    from app.core.database import SessionLocal
    from app.models.backup import Backup, BackupLog, BackupLogStatus

    db = SessionLocal()
    stats = {"inserted": 0, "updated": 0, "skipped": 0, "errors": 0}
    now   = datetime.now(tz=timezone.utc)

    try:
        for _, row in df.iterrows():
            try:
                data = _parse(row.to_dict())
            except Exception as exc:
                logger.warning("[Scheduler] Satır hatası: %s", exc)
                stats["errors"] += 1
                continue

            server_name = data.get("server_name", "").strip()
            ip          = data.get("ip_address") or ""
            if not server_name:
                stats["skipped"] += 1
                continue

            existing = (
                db.query(Backup)
                .filter(Backup.server_name == server_name)
                .filter(
                    (Backup.ip_address == ip) |
                    (ip == "") |
                    (Backup.ip_address == None)  # noqa: E711
                )
                .first()
            )

            if existing:
                changed = any(getattr(existing, k, None) != v for k, v in data.items())
                if not changed:
                    stats["skipped"] += 1
                    continue
                for k, v in data.items():
                    setattr(existing, k, v)
                bid    = existing.id
                action = "Güncellendi"
                stats["updated"] += 1
            else:
                new = Backup(**data, created_by=1)
                db.add(new)
                db.flush()
                bid    = new.id
                action = "Eklendi"
                stats["inserted"] += 1

            db.add(BackupLog(
                backup_id=bid,
                operation_date=now,
                status=BackupLogStatus.success.value,
                technician_name="Sistem (APScheduler)",
                notes=(
                    f"Otomatik Excel sync ({action}). "
                    f"Kaynak: {os.path.basename(path)}"
                ),
            ))

        db.commit()
        _last_mtime = current_mtime

        logger.info(
            "[Scheduler] Tamamlandı → Eklendi:%d Güncellendi:%d Atlandı:%d Hata:%d",
            stats["inserted"], stats["updated"], stats["skipped"], stats["errors"],
        )
        return {**stats, "status": "ok"}

    except Exception as exc:
        db.rollback()
        logger.exception("[Scheduler] DB hatası: %s", exc)
        return {"status": "db_error", "error": str(exc)}
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Görev 2 — Atlanmış Yedekleme Tespiti
# ---------------------------------------------------------------------------
def check_backup_skips() -> None:
    """Her gece 02:00 — süresi geçmiş yedeklemeleri 'Atlandı' olarak işaretler."""
    try:
        from app.services.backup_scheduler import run_backup_skip_check
        stats = run_backup_skip_check()
        logger.info("[Scheduler] Skip check: %s", stats)
    except Exception as exc:
        logger.exception("[Scheduler] Skip check hatası: %s", exc)


# ---------------------------------------------------------------------------
# Scheduler başlatma / durdurma
# ---------------------------------------------------------------------------
def start_scheduler() -> None:
    """FastAPI startup'ta çağrılır."""
    interval = settings.BACKUP_EXCEL_SYNC_INTERVAL_MINUTES

    scheduler.add_job(
        ingest_backup_excel,
        trigger=IntervalTrigger(minutes=interval),
        id="excel_ingest",
        replace_existing=True,
        misfire_grace_time=60,
    )
    scheduler.add_job(
        check_backup_skips,
        trigger=CronTrigger(hour=2, minute=0),
        id="backup_skip_check",
        replace_existing=True,
        misfire_grace_time=300,
    )

    scheduler.start()
    logger.info(
        "[Scheduler] Başlatıldı. Excel sync: her %d dakika | Skip check: 02:00",
        interval,
    )


def stop_scheduler() -> None:
    """FastAPI shutdown'da çağrılır."""
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("[Scheduler] Durduruldu.")
