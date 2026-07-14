import requests
import json

# Login
r = requests.post('http://localhost:8000/api/v1/auth/login', 
                  json={'username': 'admin', 'password': 'Admin1234!'})
token = r.json()['access_token']
headers = {'Authorization': f'Bearer {token}'}

print("=" * 80)
print("ISMS SEED DATA DETAYLARI")
print("=" * 80)

# Internal Issues
print("\n📋 İÇ KONULAR (Internal Issues):")
r1 = requests.get('http://localhost:8000/api/v1/organizational-context/internal-issues/', 
                  headers=headers)
for item in r1.json()['items']:
    print(f"  • {item['title']} [{item['category']}] - {item['impact_level'].upper()}")

# External Issues
print("\n🌍 DIŞ KONULAR (External Issues):")
r2 = requests.get('http://localhost:8000/api/v1/organizational-context/external-issues/', 
                  headers=headers)
for item in r2.json()['items']:
    print(f"  • {item['title']} [{item['category']}] - {item['impact_level'].upper()}")

# Stakeholders
print("\n👥 İLGİLİ TARAFLAR (Stakeholders):")
r3 = requests.get('http://localhost:8000/api/v1/organizational-context/stakeholders/', 
                  headers=headers)
for item in r3.json()['items']:
    print(f"  • {item['name']} [{item['category']}] - Etki: {item['influence_level'].upper()}")

# SoA Summary
print("\n✅ UYGULAMA BİLDİRİSİ ÖZET (SoA Summary):")
r4 = requests.get('http://localhost:8000/api/v1/isms/soa/summary', headers=headers)
summary = r4.json()
print(f"  • Toplam Kontrol: {summary['total_controls']}")
print(f"  • Uygulanabilir: {summary['applicable_controls']}")
print(f"  • Tam Uygulandı: {summary['fully_implemented']}")
print(f"  • Kısmen Uygulandı: {summary['partially_implemented']}")
print(f"  • Uygulanmadı: {summary['not_implemented']}")
print(f"  • Uygulama %: {summary['implementation_percentage']}%")

# Audit Programs
print("\n🔍 DENETİM PROGRAMLARI (Audit Programs):")
r5 = requests.get('http://localhost:8000/api/v1/isms/audit-programs/', headers=headers)
for item in r5.json()['items']:
    print(f"  • {item['title']} - Yıl: {item['audit_year']} - Durum: {item['status']}")

# Audit Plans
print("\n📅 DENETİM PLANLARI (Audit Plans):")
r6 = requests.get('http://localhost:8000/api/v1/isms/audit-plans/', headers=headers)
for item in r6.json()['items'][:3]:  # İlk 3
    print(f"  • {item['audit_area']} [{item['audit_type']}] - Bulgu: {item['findings_count']}")

# Objectives
print("\n🎯 BGYS HEDEFLERİ (ISMS Objectives):")
r7 = requests.get('http://localhost:8000/api/v1/objectives/', headers=headers)
for item in r7.json()['items']:
    print(f"  • {item['title']}")
    print(f"    Hedef: {item['target_value']}{item['unit']} | Mevcut: {item['current_value']}{item['unit']} | İlerleme: {item['progress_percentage']}%")

# KPIs
print("\n📊 KPI'LAR (Key Performance Indicators):")
r8 = requests.get('http://localhost:8000/api/v1/objectives/kpis/all', headers=headers)
for item in r8.json()['items']:
    achievement = (item['current_value'] / item['target_value'] * 100) if item['current_value'] and item['target_value'] else 0
    print(f"  • {item['name']} [{item['category']}]")
    print(f"    Hedef: {item['target_value']} {item['measurement_unit']} | Mevcut: {item['current_value'] or 'N/A'} | Başarı: {achievement:.1f}%")

print("\n" + "=" * 80)
print("✅ TÜM SEED DATA BAŞARIYLA YÜKLENDİ VE API'LERDEN ERİŞİLEBİLİR!")
print("=" * 80)
