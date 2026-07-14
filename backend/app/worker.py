"""
Celery Worker & Beat Scheduler
===============================
Başlatma:
  Worker:      celery -A app.worker worker --loglevel=info
  Beat:        celery -A app.worker beat   --loglevel=info
  Dev (ikisi): celery -A app.worker worker --beat --loglevel=info
"""

import logging
import os
import re
from datetime import datetime, timezone
from typing import Optional

import pandas as pd
from celery import Celery
from celery.schedules import crontab

from app.core.config import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Celery uygulaması
# ---------------------------------------------------------------------------
celery_app = Celery(
    "grc_tasks",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Europe/Istanbul",
    enable_utc=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
)

# ---------------------------------------------------------------------------
# Beat Zamanlama Tablosu
# ---------------------------------------------------------------------------
celery_app.conf.beat_schedule = {
    # Her gece 02:00 — yedekleme atlandı tespiti
    "backup-skip-check-daily": {
        "task": "app.worker.check_backup_skips",
        "schedule": crontab(hour=2, minute=0),
        "options": {"expires": 3600},
    },
    # Her 10 dakikada bir — Excel dosyasından otomatik içe aktarma
    "backup-excel-ingest-periodic": {
        "task": "app.worker.ingest_backup_excel",
        "schedule": 600,          # 600 saniye = 10 dakika
        "options": {"expires": 570},
    },
}

# ---------------------------------------------------------------------------
# Redis'te saklanan mtime cache anahtarı
# ---------------------------------------------------------------------------
_MTIME_CACHE_KEY = "backup_excel_last_mtime"


def _get_cached_mtime() -> Optional[float]:
    """Redis'ten son işlenen dosyanın mtime değerini çeker."""
    try:
        import redis
        r = redis.from_url(settings.REDIS_URL)
        val = r.get(_MTIME_CACHE_KEY)
        return float(val) if val else None
    except Exception:
        return None


def _set_cached_mtime(mtime: float) -> None:
    """Başarılı işlem sonrası mtime değerini Redis'e yazar."""
    try:
        import redis
        r = redis.from_url(settings.REDIS_URL)
        r.set(_MTIME_CACHE_KEY, str(mtime))
    except Exception as exc:
        logger.warning("mtime cache yazılamadı: %s", exc)


# ---------------------------------------------------------------------------
# Normalize yardımcıları
# ---------------------------------------------------------------------------
_FREQ_MAP = {
    "günlük": "Günlük", "gunluk": "Günlük", "daily": "Günlük",
    "haftalık": "Haftalık", "haftalik": "Haftalık", "weekly": "Haftalık",
    "aylık": "Aylık", "aylik": "Aylık", "monthly": "Aylık",
    "saatlik": "Saatlik", "hourly": "Saatlik",
    "gerçek zamanlı": "Gerçek Zamanlı",
}
_TYPE_MAP = {
    "azure backup": "Azure Backup", "veeam backup": "Veeam Backup",
    "veeam": "Veeam Backup", "acronis": "Acronis Backup",
    "commvault": "Commvault", "veritas": "Veritas NetBackup",
    "tam yedekleme": "Veeam Backup", "artımlı": "Veeam Backup",
    "diferansiyel": "Veeam Backup", "snapshot": "Azure Backup",
    "diğer": "Diğer", "other": "Diğer",
}
_CLS_MAP = {
    "düşük": "Düşük", "low": "Düşük",
    "orta": "Orta", "medium": "Orta",
    "yüksek": "Yüksek", "high": "Yüksek",
    "çok yüksek": "Çok Yüksek", "very high": "Çok Yüksek", "kritik": "Çok Yüksek",
}
_EXCEL_TO_DB = {
    "Sınıflandırma Kodu": "classification_code",
    "Sınıflandırma Adı":  "classification_name",
    "Sunucu Adı":         "server_name",
    "IP":                 "ip_address",
    "Yedekleme Tipi":     "backup_type",
    "Yedeklendiği Sunucu":"backup_target_server",
    "Saklama Süresi":     "retention_period_days",
    "Yedekleme Sıklığı":  "frequency",
    "Lokasyon":           "location",
    "Sorumlu":            "responsible_person",
    "Açıklama":           "description",
}


def _norm(mapping, raw, default=""):
    if raw is None: return default
    return mapping.get(str(raw).strip().lower(), str(raw).strip() or default)


def _norm_int(raw):
    if raw is None: return None
    nums = re.findall(r'\d+', str(raw))
    return int(nums[0]) if nums else None


def _norm_code(raw):
    if raw is None: return 3
    nums = re.findall(r'\d+', str(raw).strip())
    return max(1, min(10, int(nums[-1]))) if nums else 3


def _parse_row(row: dict) -> dict:
    return {
        "classification_code":  _norm_code(row.get("classification_code")),
        "classification_name":  _norm(_CLS_MAP, row.get("classification_name"), "Orta"),
        "server_name":          str(row.get("server_name", "")).strip(),
        "ip_address":           str(row.get("ip_address", "")).strip() or None,
        "backup_type":          _norm(_TYPE_MAP, row.get("backup_type"), "Diğer"),
        "backup_target_server": str(row.get("backup_target_server", "")).strip() or None,
        "retention_period_days":_norm_int(row.get("retention_period_days")),
        "frequency":            _norm(_FREQ_MAP, row.get("frequency"), "Günlük"),
        "location":             str(row.get("location", "")).strip() or None,
        "responsible_person":   str(row.get("responsible_person", "")).strip() or None,
        "description":          str(row.get("description", "")).strip() or None,
    }


# ---------------------------------------------------------------------------
# Task 1 — Excel Otomatik İçe Aktarma (mtime tabanlı)
# ---------------------------------------------------------------------------
@celery_app.task(
    bind=True,
    name="app.worker.ingest_backup_excel",
    max_retries=2,
    default_retry_delay=60,
)
def ingest_backup_excel(self, file_path: Optional[str] = None, force: bool = False):
    """
    Belirtilen Excel dosyasını mtime ile kontrol eder; değişmişse upsert yapar.

    Algoritma:
      1. os.path.getmtime → dosya değişti mi?
      2. Değişmediyse → çık (gereksiz DB yükü yok)
      3. Değiştiyse  → pandas oku → Backup upsert → BackupLog yaz
      4. Redis'e yeni mtime'ı kaydet

    Manuel tetikleme:
        from app.worker import ingest_backup_excel
        ingest_backup_excel.delay()              # varsayılan yol
        ingest_backup_excel.delay(force=True)    # değişmese de çalıştır
    """
    path = file_path or settings.BACKUP_EXCEL_WATCH_PATH

    # ── 1. Dosya var mı? ────────────────────────────────────────────────
    if not os.path.exists(path):
        logger.warning("[Excel Ingest] Dosya bulunamadı: %s", path)
        return {"status": "file_not_found", "path": path}

    current_mtime = os.path.getmtime(path)
    cached_mtime  = _get_cached_mtime()

    # ── 2. Değişiklik kontrolü ───────────────────────────────────────────
    if not force and cached_mtime is not None and current_mtime == cached_mtime:
        logger.info("[Excel Ingest] Dosya değişmemiş, atlanıyor. mtime=%.0f", current_mtime)
        return {"status": "no_change", "mtime": current_mtime}

    logger.info("[Excel Ingest] Değişiklik tespit edildi. Okuma başlıyor: %s", path)

    # ── 3. Excel oku ────────────────────────────────────────────────────
    try:
        df = pd.read_excel(path, engine="openpyxl", dtype=str)
    except Exception as exc:
        logger.exception("[Excel Ingest] Okuma hatası: %s", exc)
        raise self.retry(exc=exc)

    # Başlık kontrolü
    required = [h for h in _EXCEL_TO_DB if h != "Açıklama"]
    missing  = [h for h in required if h not in df.columns]
    if missing:
        msg = f"Eksik başlıklar: {missing}"
        logger.error("[Excel Ingest] %s", msg)
        return {"status": "missing_headers", "missing": missing}

    if "Açıklama" not in df.columns:
        df["Açıklama"] = None

    df = df.rename(columns=_EXCEL_TO_DB)
    df = df.where(df.notna() & (df != ""), other=None)

    # ── 4. Upsert + BackupLog ────────────────────────────────────────────
    from app.core.database import SessionLocal
    from app.models.backup import Backup, BackupLog, BackupLogStatus

    db = SessionLocal()
    stats = {"inserted": 0, "updated": 0, "skipped": 0, "errors": 0}
    now   = datetime.now(tz=timezone.utc)
    SYNC_USER = "Sistem (Excel Ingest)"

    try:
        for _, row in df.iterrows():
            try:
                data = _parse_row(row.to_dict())
            except Exception as exc:
                logger.warning("[Excel Ingest] Satır parse hatası: %s", exc)
                stats["errors"] += 1
                continue

            server_name = data.get("server_name", "").strip()
            ip          = data.get("ip_address") or ""

            if not server_name:
                stats["skipped"] += 1
                continue

            # Upsert: server_name + ip ile eşleştir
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
                backup_id = existing.id
                stats["updated"] += 1
                action = "Güncellendi"
            else:
                new = Backup(**data, created_by=1)
                db.add(new)
                db.flush()
                backup_id = new.id
                stats["inserted"] += 1
                action = "Eklendi"

            # BackupLog — senkronizasyon notu
            db.add(BackupLog(
                backup_id=backup_id,
                operation_date=now,
                status=BackupLogStatus.success.value,
                technician_name=SYNC_USER,
                notes=(
                    f"Otomatik Excel senkronizasyonu ({action}). "
                    f"Kaynak: {os.path.basename(path)} "
                    f"mtime: {datetime.fromtimestamp(current_mtime).strftime('%d.%m.%Y %H:%M')}"
                ),
            ))

        db.commit()

        # ── 5. mtime cache'i güncelle ─────────────────────────────────
        _set_cached_mtime(current_mtime)

        logger.info(
            "[Excel Ingest] Tamamlandı → Eklendi:%d Güncellendi:%d Atlandı:%d Hata:%d",
            stats["inserted"], stats["updated"], stats["skipped"], stats["errors"],
        )
        return {**stats, "status": "ok", "mtime": current_mtime, "file": os.path.basename(path)}

    except Exception as exc:
        db.rollback()
        logger.exception("[Excel Ingest] DB hatası: %s", exc)
        raise self.retry(exc=exc)
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Task 2 — Yedekleme Atlandı Tespiti
# ---------------------------------------------------------------------------
@celery_app.task(
    bind=True, max_retries=3, default_retry_delay=30,
    name="app.worker.check_backup_skips",
)
def check_backup_skips(self):
    """Her gece 02:00 — atlanmış yedeklemeleri tespit edip log yazar."""
    try:
        from app.services.backup_scheduler import run_backup_skip_check
        stats = run_backup_skip_check()
        logger.info("[Skip Check] %s", stats)
        return stats
    except Exception as exc:
        logger.exception("[Skip Check] Hata: %s", exc)
        raise self.retry(exc=exc)


# ---------------------------------------------------------------------------
# Task 3 — Eski MD5 tabanlı sync (geriye dönük uyumluluk)
# ---------------------------------------------------------------------------
@celery_app.task(
    bind=True, max_retries=2, default_retry_delay=60,
    name="app.worker.sync_backup_excel_task",
)
def sync_backup_excel_task(self, file_path: Optional[str] = None, force: bool = False):
    """MD5 tabanlı sync — mevcut /sync-excel endpoint'i kullanır."""
    try:
        from app.services.backup_excel_sync import sync_backup_excel
        result = sync_backup_excel(file_path=file_path, force=force)
        return result
    except Exception as exc:
        logger.exception("[Sync Task] Hata: %s", exc)
        raise self.retry(exc=exc)


@celery_app.task
def test_task():
    return "Celery is working!"
