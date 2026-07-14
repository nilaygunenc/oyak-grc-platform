"""
Veritabanını oluşturma scripti
"""
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# PostgreSQL admin bağlantısı (postgres superuser ile)
# Not: postgres kullanıcısının şifresini girin
import getpass

print("PostgreSQL postgres kullanıcısının şifresini girin:")
postgres_password = getpass.getpass("Şifre: ")

conn = psycopg2.connect(
    dbname='postgres',
    user='postgres',
    password=postgres_password,
    host='localhost',
    port='5432'
)
conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
cursor = conn.cursor()

# grc_platform veritabanını kontrol et
cursor.execute("SELECT 1 FROM pg_database WHERE datname='grc_platform'")
exists = cursor.fetchone()

if exists:
    print("⚠️  grc_platform veritabanı zaten mevcut. Silip yeniden oluşturuluyor...")
    # Aktif bağlantıları kes
    cursor.execute("""
        SELECT pg_terminate_backend(pg_stat_activity.pid)
        FROM pg_stat_activity
        WHERE pg_stat_activity.datname = 'grc_platform'
        AND pid <> pg_backend_pid()
    """)
    # Veritabanını sil
    cursor.execute("DROP DATABASE grc_platform")
    print("✅ Eski veritabanı silindi")

# Yeni veritabanı oluştur
cursor.execute("CREATE DATABASE grc_platform OWNER grc_user")
print("✅ grc_platform veritabanı oluşturuldu")

cursor.close()
conn.close()

print("\n✅ Veritabanı hazır! Şimdi seed.py çalıştırabilirsiniz.")
