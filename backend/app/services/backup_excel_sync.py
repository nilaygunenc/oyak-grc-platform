"""
Yedekleme Excel Otomatik Senkronizasyon Servisi
================================================
Belirtilen klasördeki .xlsx dosyasını okur, veritabanıyla
Upsert (güncelle/ekle) mantığıyla senkronize eder.

Upsert mantığı:
  - server_name + ip_address kombinasyonu aynıysa → mevcut Backup kaydını güncelle
  - Yoksa → yeni Backup kaydı oluştur
  - Her iki durumda da BackupLog satırına "Başarılı" logu ekle
  - Değişiklik olmayan satırlara log eklenmez (idempotent)

Dosya değişmemişse (mtime aynıysa) işlem yapılmaz → gereksiz DB yazısı önlenir.
"""

from __future__ import annotations

import hashlib
import io
import logging
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import pandas as pd
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.backup import Backup, BackupLog, BackupFrequency, BackupLogStatus
from app.core.config import settings

logger = logging.getLogger(__name__)

# Sistem kullanıcısı — otomatik oluşturulan log kayıtlarında görünür
SYNC_TECHNICIAN = "Sistem (Otomatik Excel Sync)"

# Değişiklik tespiti için son işlenen dosyanın hash'i (process bazlı cache)
_last_file_hash: str | None = None

# ---------------------------------------------------------------------------
# Türkçe başlık → DB kolon eşleştirmesi (import endpoint'teki ile aynı)
# ---------------------------------------------------------------------------
EXCEL_TO_DB: dict[str, str] = {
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

FREQUENCY_MAP: dict[str, str] = {
    "günlük":"Günlük", "gunluk":"Günlük", "daily":"Günlük",
    "haftalık":"Haftalık", "haftalik":"Haftalık", "weekly":"Haftalık",
    "aylık":"Aylık", "aylik":"Aylık", "monthly":"Aylık",
    "saatlik":"Saatlik", "hourly":"Saatlik",
    "gerçek zamanlı":"Gerçek Zamanlı", "gercek zamanli":"Gerçek Zamanlı",
}

BACKUP_TYPE_MAP: dict[str, str] = {
    "azure backup":"Azure Backup", "veeam backup":"Veeam Backup",
    "veeam":"Veeam Backup", "acronis backup":"Acronis Backup",
    "acronis":"Acronis Backup", "commvault":"Commvault",
    "veritas netbackup":"Veritas NetBackup", "veritas":"Veritas NetBackup",
    "tam yedekleme":"Veeam Backup", "artımlı":"Veeam Backup",
    "diferansiyel":"Veeam Backup", "snapshot":"Azure Backup",
    "diğer":"Diğer", "diger":"Diğer", "other":"Diğer",
}

CLASSIFICATION_NAME_MAP: dict[str, str] = {
    "düşük":"Düşük", "dusuk":"Düşük", "low":"Düşük",
    "orta":"Orta", "medium":"Orta",
    "yüksek":"Yüksek", "yuksek":"Yüksek", "high":"Yüksek",
    "çok yüksek":"Çok Yüksek", "cok yuksek":"Çok Yüksek",
    "very high":"Çok Yüksek", "kritik":"Çok Yüksek",
}


def _file_md5(path: str) -> str:
    """Dosyanın MD5 hash'ini döndürür — değişiklik tespiti için."""
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            h.update(chunk)
    return h.hexdigest()


def _normalize_code(raw) -> int:
    if raw is None: return 3
    nums = re.findall(r'\d+', str(raw).strip())
    return max(1, min(10, int(nums[-1]))) if nums else 3


def _normalize_str(mapping: dict, raw, default: str = "") -> str:
    if raw is None: return default
    return mapping.get(str(raw).strip().lower(), str(raw).strip() or default)


def _normalize_int(raw) -> Optional[int]:
    if raw is None: return None
    nums = re.findall(r'\d+', str(raw))
    return int(nums[0]) if nums else None


def _row_to_dict(row: dict) -> dict:
    """Ham Excel satırını normalize edilmiş DB dict'ine çevirir."""
    return {
        "classification_code": _normalize_code(row.get("classification_code")),
        "classification_name": _normalize_str(
            CLASSIFICATION_NAME_MAP, row.get("classification_name"), "Orta"
        ),
        "server_name":         str(row.get("server_name", "")).strip(),
        "ip_address":          str(row.get("ip_address", "")).strip() or None,
        "backup_type":         _normalize_str(BACKUP_TYPE_MAP, row.get("backup_type"), "Diğer"),
        "backup_target_server":str(row.get("backup_target_server", "")).strip() or None,
        "retention_period_days":_normalize_int(row.get("retention_period_days")),
        "frequency":           _normalize_str(FREQUENCY_MAP, row.get("frequency"), "Günlük"),
        "location":            str(row.get("location", "")).strip() or None,
        "responsible_person":  str(row.get("responsible_person", "")).strip() or None,
        "description":         str(row.get("description", "")).strip() or None,
    }


def sync_backup_excel(
    file_path: Optional[str] = None,
    system_user_id: int = 1,
    db: Optional[Session] = None,
    force: bool = False,
) -> dict:
    """
    Excel dosyasını okur, Backup + BackupLog tablolarını günceller.

    Args:
        file_path:       .xlsx yolu. None ise settings'ten alır.
        system_user_id:  Otomatik oluşturulan kayıtlarda created_by değeri.
        db:              Dışarıdan verilirse kullanılır, yoksa yeni session açılır.
        force:           True ise dosya değişmemiş olsa bile çalıştırır.

    Returns:
        {"inserted": int, "updated": int, "skipped": int, "errors": int, "file": str}
    """
    global _last_file_hash

    path = file_path or settings.BACKUP_EXCEL_WATCH_PATH
    path = str(Path(path).resolve())

    # ── Dosya var mı? ──────────────────────────────────────────────────────
    if not os.path.exists(path):
        logger.warning("Excel dosyası bulunamadı: %s", path)
        return {"inserted":0, "updated":0, "skipped":0, "errors":0, "file":path, "status":"file_not_found"}

    # ── Değişiklik kontrolü (MD5) ─────────────────────────────────────────
    current_hash = _file_md5(path)
    if not force and current_hash == _last_file_hash:
        logger.info("Dosya değişmemiş, senkronizasyon atlandı: %s", path)
        return {"inserted":0, "updated":0, "skipped":0, "errors":0, "file":path, "status":"no_change"}

    # ── Excel oku ─────────────────────────────────────────────────────────
    try:
        df = pd.read_excel(path, engine="openpyxl", dtype=str)
    except Exception as exc:
        logger.exception("Excel okunamadı (%s): %s", path, exc)
        return {"inserted":0, "updated":0, "skipped":0, "errors":1, "file":path, "status":"read_error"}

    # Başlık kontrolü
    required = [h for h in EXCEL_TO_DB if h != "Açıklama"]
    missing  = [h for h in required if h not in df.columns]
    if missing:
        logger.error("Eksik başlıklar: %s", missing)
        return {"inserted":0, "updated":0, "skipped":0, "errors":1, "file":path, "status":"missing_headers"}

    if "Açıklama" not in df.columns:
        df["Açıklama"] = None

    df = df.rename(columns=EXCEL_TO_DB)
    df = df.where(df.notna() & (df != ""), other=None)

    # ── DB işlemleri ──────────────────────────────────────────────────────
    close_db = db is None
    if close_db:
        db = SessionLocal()

    stats = {"inserted":0, "updated":0, "skipped":0, "errors":0}
    now   = datetime.now(tz=timezone.utc)

    try:
        for _, row in df.iterrows():
            row_data = row.to_dict()

            try:
                normalized = _row_to_dict(row_data)
            except Exception as exc:
                logger.warning("Satır normalize hatası: %s", exc)
                stats["errors"] += 1
                continue

            server_name = normalized.get("server_name", "").strip()
            ip_address  = normalized.get("ip_address") or ""

            if not server_name:
                stats["skipped"] += 1
                continue

            # ── Upsert: server_name + ip_address eşleşmesine bak ─────────
            existing: Optional[Backup] = (
                db.query(Backup)
                .filter(Backup.server_name == server_name)
                .filter(
                    (Backup.ip_address == ip_address) |
                    (ip_address == "") |
                    (Backup.ip_address == None)
                )
                .first()
            )

            if existing:
                # ── UPDATE: statik alanları güncelle ─────────────────────
                changed = False
                for field, value in normalized.items():
                    if getattr(existing, field, None) != value:
                        setattr(existing, field, value)
                        changed = True

                if changed:
                    existing.updated_at = now
                    stats["updated"] += 1
                    action_label = "Güncellendi"
                else:
                    stats["skipped"] += 1
                    continue  # Değişiklik yok → log da ekleme

                backup_id = existing.id

            else:
                # ── INSERT: yeni Backup kaydı ────────────────────────────
                new_backup = Backup(
                    **normalized,
                    created_by=system_user_id,
                )
                db.add(new_backup)
                db.flush()          # id'yi almak için flush yeterli
                backup_id = new_backup.id
                stats["inserted"] += 1
                action_label = "Eklendi"

            # ── BackupLog: otomatik senkronizasyon notu ───────────────────
            log = BackupLog(
                backup_id=backup_id,
                operation_date=now,
                status=BackupLogStatus.success.value,
                technician_name=SYNC_TECHNICIAN,
                notes=f"Otomatik Excel senkronizasyonu ({action_label}). Kaynak: {os.path.basename(path)}",
            )
            db.add(log)

        db.commit()
        _last_file_hash = current_hash   # başarılı → hash'i güncelle

        logger.info(
            "Excel sync tamamlandı [%s] → Eklendi:%d Güncellendi:%d Atlandı:%d Hata:%d",
            os.path.basename(path),
            stats["inserted"], stats["updated"], stats["skipped"], stats["errors"],
        )
        return {**stats, "file": path, "status": "ok"}

    except Exception as exc:
        db.rollback()
        logger.exception("Excel sync DB hatası: %s", exc)
        return {**stats, "errors": stats["errors"]+1, "file": path, "status":"db_error"}

    finally:
        if close_db:
            db.close()
