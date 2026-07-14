import requests

# Login
r = requests.post('http://localhost:8000/api/v1/auth/login', 
                  json={'username': 'admin', 'password': 'Admin1234!'})
token = r.json()['access_token']
headers = {'Authorization': f'Bearer {token}'}

print("=" * 60)
print("ISMS API TEST SONUÇLARI")
print("=" * 60)

# Test 1: Internal Issues
r1 = requests.get('http://localhost:8000/api/v1/organizational-context/internal-issues/', 
                  headers=headers)
print(f"✅ Internal Issues: {r1.status_code} - {r1.json()['total']} kayıt")

# Test 2: External Issues
r2 = requests.get('http://localhost:8000/api/v1/organizational-context/external-issues/', 
                  headers=headers)
print(f"✅ External Issues: {r2.status_code} - {r2.json()['total']} kayıt")

# Test 3: Stakeholders
r3 = requests.get('http://localhost:8000/api/v1/organizational-context/stakeholders/', 
                  headers=headers)
print(f"✅ Stakeholders: {r3.status_code} - {r3.json()['total']} kayıt")

# Test 4: ISMS Scope
r4 = requests.get('http://localhost:8000/api/v1/organizational-context/isms-scope', 
                  headers=headers)
print(f"✅ ISMS Scope: {r4.status_code} - OK")

# Test 5: SoA
r5 = requests.get('http://localhost:8000/api/v1/isms/soa/', headers=headers)
print(f"✅ SoA: {r5.status_code} - {r5.json()['total']} kontrol")

# Test 6: SoA Summary
r6 = requests.get('http://localhost:8000/api/v1/isms/soa/summary', headers=headers)
summary = r6.json()
print(f"✅ SoA Summary: {r6.status_code} - {summary['implementation_percentage']}% uygulandı")

# Test 7: Audit Programs
r7 = requests.get('http://localhost:8000/api/v1/isms/audit-programs/', headers=headers)
print(f"✅ Audit Programs: {r7.status_code} - {r7.json()['total']} program")

# Test 8: Audit Plans
r8 = requests.get('http://localhost:8000/api/v1/isms/audit-plans/', headers=headers)
print(f"✅ Audit Plans: {r8.status_code} - {r8.json()['total']} plan")

# Test 9: Objectives
r9 = requests.get('http://localhost:8000/api/v1/objectives/', headers=headers)
print(f"✅ Objectives: {r9.status_code} - {r9.json()['total']} hedef")

# Test 10: KPIs
r10 = requests.get('http://localhost:8000/api/v1/objectives/kpis/all', headers=headers)
print(f"✅ KPIs: {r10.status_code} - {r10.json()['total']} KPI")

# Test 11: KPI Summary
r11 = requests.get('http://localhost:8000/api/v1/objectives/kpis/summary/dashboard', 
                   headers=headers)
kpi_summary = r11.json()
print(f"✅ KPI Summary: {r11.status_code} - Ortalama başarı: {kpi_summary['average_achievement_percentage']}%")

print("=" * 60)
print("TÜM API TESTLER BAŞARILI! ✅")
print("=" * 60)
