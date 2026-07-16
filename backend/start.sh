#!/bin/bash
# Docker container başladığında çalışır
# Tabloları oluşturur, seed varsa uygular, sonra uvicorn başlatır

echo "=== GRC Platform Backend Başlatılıyor ==="

# Veritabanı tablolarını oluştur
echo "[1/3] Tablolar oluşturuluyor..."
python -c "
from app.core.database import engine, Base
from app.models import *  # tüm modelleri import et
Base.metadata.create_all(bind=engine)
print('Tablolar hazır.')
"

# Seed: users tablosu boşsa demo veri ekle
echo "[2/3] Seed verisi kontrol ediliyor..."
python -c "
from app.core.database import SessionLocal
from app.models.user import User
db = SessionLocal()
count = db.query(User).count()
db.close()
if count == 0:
    print('Kullanıcı yok, seed çalıştırılıyor...')
    import subprocess
    subprocess.run(['python', 'seed.py'], check=True)
else:
    print(f'{count} kullanıcı mevcut, seed atlanıyor.')
"

# Uvicorn başlat
echo "[3/3] Uvicorn başlatılıyor..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --reload-dir app
