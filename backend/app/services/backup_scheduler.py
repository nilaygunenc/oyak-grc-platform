"""
Yedekleme Atlandı Tespiti — Celery Zamanlanmış Görev
=====================================================
Her gün gece 02:00'de çalışır (Europe/Istanbul).

Mantık:
  - Tüm Backup kayıtlarını tara
  - Sıklığa göre eşik süreyi hesapla
  - Son log bu eşiği aştıysa (veya hiç log yoksa) → 'Atlandı' kaydı at
  - Aynı gün içinde zaten 'Atlandı' kaydı varsa tekrar atma (idempotent)
"""

import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.backup import Backup, BackupLog, BackupFrequency, BackupLogStatus

logger = logging.getLogger(__name__)

# Sistem kullanıcısı — log kayıtlarında görünecek isim
SYSTEM_TECHNICIAN = "Sistem (Otomatik Kontrol)"

# Sıklık → Eşik gün sayısı
FREQUENCY_THRESHOLD: dict[str, float] = {
    BackupFrequency.hourly.value:    0.1,   # 2.4 saat
    BackupFrequency.daily.value:     1.0,   # 24 saat
    BackupFrequency.weekly.value:    7.0,
    BackupFrequency.monthly.value:   31.0,
    BackupFrequency.real_time.value: 0.04,  # ~1 saat
}


def run_backup_skip_check(db: Session | None = None) -> dict:
    """
    Tüm yedekleme kayıtlarını tarar.
    Atlanmış gibi görünenlere otomatik 'Atlandı' logu atar.

    Returns:
        {"checked": int, "skipped_logged": int, "already_flagged": int, "errors": int}
    """
    close_db = db is None
    if db is None:
        db = SessionLocal()

    stats = {"checked": 0, "skipped_logged": 0, "already_flagged": 0, "errors": 0}
    now = datetime.now(tz=timezone.utc)

    try:
        backups = db.query(Backup).all()
        logger.info("Yedekleme taraması başladı — toplam %d kayıt", len(backups))

        for backup in backups:
            stats["checked"] += 1
            try:
                threshold_days = FREQUENCY_THRESHOLD.get(backup.frequency)
                if threshold_days is None:
                    # Bilinmeyen sıklık — atla
                    continue

                cutoff_time = now - timedelta(days=threshold_days)

                # Son log kaydını çek (en yeni)
                last_log: BackupLog | None = (
                    db.query(BackupLog)
                    .filter(BackupLog.backup_id == backup.id)
                    .order_by(BackupLog.operation_date.desc())
                    .first()
                )

                # Eşik aşılmadıysa → geç
                if last_log is not None:
                    last_date = last_log.operation_date
                    # DB'de timezone bilgisi yoksa UTC kabul et
                    if last_date.tzinfo is None:
                        last_date = last_date.replace(tzinfo=timezone.utc)
                    if last_date >= cutoff_time:
                        continue  # Yedekleme zamanında yapılmış

                # Bu gün içinde zaten 'Atlandı' kaydı var mı? (idempotent kontrol)
                today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
                already_flagged = (
                    db.query(BackupLog)
                    .filter(
                        BackupLog.backup_id == backup.id,
                        BackupLog.status == BackupLogStatus.skipped.value,
                        BackupLog.technician_name == SYSTEM_TECHNICIAN,
                        BackupLog.operation_date >= today_start,
                    )
                    .first()
                )

                if already_flagged:
                    stats["already_flagged"] += 1
                    logger.debug(
                        "Sunucu %s (%d) bugün zaten işaretlenmiş, atlanıyor.",
                        backup.server_name, backup.id
                    )
                    continue

                # 'Atlandı' logu oluştur
                reason = (
                    f"Son yedekleme eşik süresini aştı. "
                    f"Beklenen sıklık: {backup.frequency}, "
                    f"Eşik: {threshold_days} gün. "
                    f"Son log: {last_log.operation_date.strftime('%d.%m.%Y %H:%M') if last_log else 'Hiç yok'}."
                )

                skip_log = BackupLog(
                    backup_id=backup.id,
                    operation_date=now,
                    status=BackupLogStatus.skipped.value,
                    technician_name=SYSTEM_TECHNICIAN,
                    notes=reason,
                )
                db.add(skip_log)
                stats["skipped_logged"] += 1

                logger.warning(
                    "ATLANDI → %s (ID: %d) | Sıklık: %s | %s",
                    backup.server_name, backup.id, backup.frequency, reason
                )

            except Exception as exc:
                stats["errors"] += 1
                logger.exception(
                    "Sunucu %s (ID: %d) işlenirken hata: %s",
                    backup.server_name, backup.id, exc
                )

        db.commit()
        logger.info(
            "Tarama tamamlandı — Kontrol: %d | Atlandı: %d | Zaten İşaretli: %d | Hata: %d",
            stats["checked"], stats["skipped_logged"], stats["already_flagged"], stats["errors"]
        )

    except Exception as exc:
        db.rollback()
        logger.exception("Tarama sırasında kritik hata: %s", exc)
        raise

    finally:
        if close_db:
            db.close()

    return stats
