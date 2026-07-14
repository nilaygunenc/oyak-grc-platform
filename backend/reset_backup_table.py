"""
Backups tablosunu siler ve yeniden oluşturur
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from app.core.database import SessionLocal, engine
from app.models.backup import Backup
from app.models.base import Base

def reset_backup_table():
    print("🔧 Backups tablosunu güncelliyorum...")
    
    try:
        # Backups tablosunu sil
        Backup.__table__.drop(engine, checkfirst=True)
        print("✅ Eski backups tablosu silindi")
        
        # Yeni şema ile oluştur
        Backup.__table__.create(engine)
        print("✅ Yeni backups tablosu oluşturuldu")
        
        print("\n✅ İşlem tamamlandı! Şimdi seed.py çalıştırabilirsiniz.")
        
    except Exception as e:
        print(f"❌ Hata: {e}")
        raise

if __name__ == "__main__":
    reset_backup_table()
