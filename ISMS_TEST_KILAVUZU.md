# 🎯 ISMS Sayfaları Test Kılavuzu

## 🚀 Hızlı Başlangıç

### 1. Servislerin Çalıştığından Emin Ol
```bash
# Backend kontrolü
curl http://localhost:8000/health
# Yanıt: {"status":"healthy"}

# Frontend kontrolü
# Tarayıcıda: http://localhost:3000
```

---

## 🔐 Test 1: Login & Admin Erişimi

### Adımlar:
1. Tarayıcıda aç: **http://localhost:3000/login**
2. Bilgileri gir:
   - **Kullanıcı Adı:** `admin`
   - **Şifre:** `Admin1234!`
3. **Giriş Yap** butonuna tıkla
4. Dashboard'a yönlendirildiğini doğrula

### Beklenen Sonuç:
✅ Başarılı giriş yapıldı  
✅ Sol menüde ISMS linkleri görünüyor:
- 🌲 BGYS Organizasyon Bağlamı
- ✅ İç Denetim Programı
- ✓ Uygulama Bildirisi (SoA)
- 📊 Hedefler & KPI'lar

---

## 🌲 Test 2: Organizasyonun Bağlamı

### URL: http://localhost:3000/isms/organizational-context

### Tab 1: İç Konular
**Kontrol:**
- [ ] 3 kayıt görünüyor mu?
- [ ] Başlıklar: "Siber güvenlik farkındalık seviyesi", "Kaynak kıtlığı", "Eski teknoloji altyapısı"
- [ ] Etki seviyesi chip'leri: Yüksek (turuncu), Kritik (kırmızı)
- [ ] Durum chip'leri: Aktif (turuncu), Çözüldü (yeşil)

**Arama Testi:**
1. Arama kutusuna "siber" yaz
2. Sadece 1 kayıt görünmeli (farkındalık)
3. Arama kutusunu temizle, 3 kayıt geri gelmeli

### Tab 2: Dış Konular
**Kontrol:**
- [ ] 3 kayıt görünüyor mu?
- [ ] Başlıklar: "KVKK ve GDPR", "Siber saldırı tehditleri", "Tedarik zinciri riskleri"
- [ ] Etki seviyesi: 2 Kritik (kırmızı), 1 Yüksek (turuncu)

### Tab 3: İlgili Taraflar
**Kontrol:**
- [ ] 5 kayıt görünüyor mu?
- [ ] Kategoriler: Hissedarlar, Çalışanlar, Müşteriler, Düzenleyiciler, Tedarikçiler
- [ ] Etki seviyeleri doğru chip renkleriyle gösteriliyor mu?

### Tab 4: BGYS Kapsamı
**Kontrol:**
- [ ] Kapsam beyanı metni görünüyor mu?
- [ ] Alt başlıklar var mı? (Dahil Edilen Lokasyonlar, Departmanlar, vs.)
- [ ] Yürürlük tarihi gösteriliyor mu?

**✅ Test Başarılı ise:** Tüm tab'lar çalışıyor, veriler doğru gösteriliyor

---

## ✅ Test 3: Uygulama Bildirisi (SoA)

### URL: http://localhost:3000/isms/soa

### Özet Kartları
**Kontrol:**
- [ ] **Toplam Kontrol:** 19
- [ ] **Uygulanabilir:** 19
- [ ] **Tam Uygulandı:** 10
- [ ] **Uygulama %:** 52.6%
- [ ] Progress bar %52.6 gösteriyor mu?

### Tablo
**Kontrol:**
- [ ] 19 kontrol görünüyor mu?
- [ ] Kontrol ID'ler: A.5.1, A.5.2, A.5.3... (mavi renkte)
- [ ] Durum ikonları görünüyor mu?
  - ✓ Yeşil (Tam Uygulandı)
  - ⚠ Turuncu (Kısmen Uygulandı)
  - ✗ Kırmızı (Uygulanmadı)

### Filtre Testi
**Kategori Filtresi:**
1. Kategori dropdown'unu aç
2. "Organizasyonel" seç
3. Sadece organizasyonel kontroller görünmeli
4. "Tümü" seç, 19 kontrol geri gelmeli

**Uygulama Durumu Filtresi:**
1. "Tam Uygulandı" seç
2. 10 kontrol görünmeli
3. "Kısmen Uygulandı" seç
4. 8 kontrol görünmeli

### Arama Testi
1. "A.5.1" ara
2. Sadece 1 kontrol görünmeli
3. Temizle

**✅ Test Başarılı ise:** Özet kartları doğru, filtreler çalışıyor, durum ikonları görünüyor

---

## 📋 Test 4: İç Denetim Programı

### URL: http://localhost:3000/isms/audit-program

### Denetim Programları Tablosu
**Kontrol:**
- [ ] 1 program görünüyor mu?
- [ ] Başlık: "2026 Yılı İç Denetim Programı"
- [ ] Yıl: 2026 (mavi chip)
- [ ] Durum: "Devam Ediyor" (mavi chip)
- [ ] Sıklık ve Kapsam bilgileri var mı?

### Denetim Planları Tablosu
**Kontrol:**
- [ ] 5 plan görünüyor mu?
- [ ] İlk plan: "Erişim Kontrolü (A.5, A.8)"
- [ ] Denetim türü chip'leri: İç Denetim, Dış Denetim, Sertifikasyon
- [ ] Bulgu sayısı gösteriliyor mu? (örn: 2, 0, 1)
- [ ] Planlanan tarih ve Gerçek tarih sütunları var mı?
- [ ] Durum chip'leri görünüyor mu? (Planlandı, Devam Ediyor, Tamamlandı)

### Arama Testi
1. Arama kutusuna "Erişim" yaz
2. Sadece Erişim Kontrolü planı görünmeli
3. Temizle

**✅ Test Başarılı ise:** Her iki tablo da çalışıyor, arama fonksiyonu aktif

---

## 📊 Test 5: Hedefler & KPI'lar

### URL: http://localhost:3000/isms/objectives

### Tab 1: BGYS Hedefleri

**Tablo Kontrolü:**
- [ ] 3 hedef görünüyor mu?
- [ ] Hedef 1: "Siber olay müdahale süresini azaltma"
  - Hedef: 8 hours
  - Mevcut: 18 hours
  - İlerleme: 40%
  - Progress bar kırmızı/turuncu
- [ ] Hedef 2: "ISO 27001 uyumluluğu %100'e çıkarma"
  - İlerleme: 75%
- [ ] Hedef 3: "Personel farkındalık seviyesi artırma"
  - İlerleme: 82%

**Görsel Kontrol:**
- [ ] Progress bar'lar farklı renklerde mi? (kırmızı, turuncu, yeşil)
- [ ] Trend ikonları var mı? (↑ yukarı, ↓ aşağı)
- [ ] Kategori chip'leri görünüyor mu?

### Tab 2: KPI'lar

**Özet Kartları:**
- [ ] **Toplam KPI:** 5
- [ ] **Risk Altında:** 2 (turuncu)
- [ ] **Başarılan:** 0 (yeşil)
- [ ] **Ortalama Başarı %:** ~91% (progress bar ile)

**Tablo Kontrolü:**
- [ ] 5 KPI görünüyor mu?
- [ ] KPI 1: "Ortalama Olay Müdahale Süresi"
  - Hedef: 8 hours
  - Mevcut: 18 hours
  - Başarı %: ~225% (kırmızı - hedefin üstünde kötü)
  - Durum: Risk Altında (turuncu chip)
- [ ] KPI 2: "Ek A Kontrol Uygulanma Oranı"
  - Başarı %: 75%
  - Durum: Aktif (yeşil)
- [ ] KPI 3: "Phishing Simülasyon Başarı Oranı"
  - Başarı %: ~82%
  - Durum: Aktif

**Progress Bar Renkleri:**
- [ ] Kırmızı: <50%
- [ ] Turuncu: 50-79%
- [ ] Yeşil: 80-100%

### Filtre Testi
**Hedefler Tab:**
1. Kategori: "Uyumluluk" seç
2. Sadece ISO 27001 hedefi görünmeli

**KPI'lar Tab:**
1. Kategori: "Eğitim" seç
2. Sadece Phishing KPI'ı görünmeli

**✅ Test Başarılı ise:** Özet kartları doğru, progress bar'lar çalışıyor, filtreler aktif

---

## 👁️ Test 6: İzleyici Rolü (Read-Only)

### Adımlar:
1. Sağ üstten **Logout** yap
2. Login sayfasına dön
3. Bilgileri gir:
   - **Kullanıcı Adı:** `izleyici`
   - **Şifre:** `View1234!`
4. Giriş yap

### ISMS Sayfalarını Test Et
Tüm 4 sayfayı ziyaret et:
- Organizasyonun Bağlamı
- Uygulama Bildirisi (SoA)
- İç Denetim Programı
- Hedefler & KPI'lar

### Kontrol:
- [ ] Her sayfanın üstünde **mavi bilgi kutusu** görünüyor mu?
  - Mesaj: "Görüntüleyici rolündesiniz. Kayıtları sadece görüntüleyebilirsiniz."
- [ ] Ekleme butonları yok mu? (+ Yeni, Ekle, vs.)
- [ ] Düzenleme butonları yok mu?
- [ ] Sadece Arama ve Filtre butonları var mı?
- [ ] Veriler normal görünüyor mu?

**✅ Test Başarılı ise:** RBAC çalışıyor, izleyici sadece okuyabiliyor

---

## 🎨 Görsel Kontroller

### Genel Tasarım
- [ ] Dark theme tutarlı mı? (Koyu arka plan #0c1322)
- [ ] Kartlar doğru renkte mi? (#131c2e)
- [ ] Border'lar ince ve görünür mü?
- [ ] Font boyutları okunabilir mi?

### Chip'ler (Etiketler)
- [ ] Durum chip'leri renkli mi? (Yeşil, Turuncu, Kırmızı)
- [ ] Kategori chip'leri border'lı mı?
- [ ] Küçük boyutta (size="small") mi?

### Progress Bar'lar
- [ ] Yuvarlak köşeler var mı?
- [ ] Renk gradyanları çalışıyor mu?
- [ ] Yüzde metni sağda görünüyor mu?

### İkonlar
- [ ] Menü ikonları görünüyor mu?
- [ ] Arama ikonu input'ta var mı?
- [ ] Durum ikonları (✓, ⚠, ✗) çalışıyor mu?
- [ ] Trend ikonları (↑, ↓) görünüyor mu?

---

## 📱 Responsive Test (Opsiyonel)

### Adımlar:
1. Tarayıcıda F12 (Developer Tools) aç
2. Device toolbar'ı aç (Ctrl+Shift+M)
3. Mobil cihaz seç (iPhone, iPad)

### Kontrol:
- [ ] Sidebar katlanıyor mu?
- [ ] Tablolar yatay scroll yapıyor mu?
- [ ] Kartlar alt alta geçiyor mu?
- [ ] Butonlar tıklanabilir boyutta mı?
- [ ] Metin okunabilir mi?

---

## ✅ Test Özeti

### Tamamlanması Gereken Testler

| Test | Durum | Notlar |
|------|-------|--------|
| 1. Login (Admin) | ⬜ | |
| 2. Organizasyonun Bağlamı | ⬜ | 4 tab |
| 3. Uygulama Bildirisi | ⬜ | Özet + Filtreler |
| 4. İç Denetim Programı | ⬜ | 2 tablo |
| 5. Hedefler & KPI'lar | ⬜ | 2 tab + Özet kartları |
| 6. İzleyici Rolü | ⬜ | RBAC kontrolü |
| 7. Görsel Kontrol | ⬜ | Dark theme |
| 8. Responsive | ⬜ | Opsiyonel |

---

## 🐛 Sorun Bulursan

### Konsol Hataları
1. Tarayıcıda F12 aç
2. Console tab'ına bak
3. Kırmızı hataları kopyala
4. Backend terminalini kontrol et

### API Hataları
1. Network tab'ına bak (F12 > Network)
2. Başarısız request'leri bul (kırmızı)
3. Response'u kontrol et
4. Status code'u not al (401, 403, 404, 500)

### Veri Gelmiyor
```bash
# Backend'de manuel test
cd backend
python test_isms_api.py

# Eğer başarısız ise:
python seed.py  # Seed data'yı yeniden yükle
```

---

## 🎉 Başarı Kriterleri

### ✅ Test Başarılı Sayılır Eğer:
- Tüm 4 sayfa yükleniyor
- Veriler doğru gösteriliyor
- Arama ve filtreler çalışıyor
- Tab'lar geçiş yapıyor
- RBAC çalışıyor (izleyici uyarı görüyor)
- Konsol'da kritik hata yok
- Görsel tutarlı (dark theme)

### ❌ Test Başarısız Sayılır Eğer:
- Sayfa 404 hatası veriyor
- Veriler yüklenmiyor (boş tablolar)
- API 500/401 hatası dönüyor
- Filtreler çalışmıyor
- RBAC çalışmıyor
- Konsol'da sürekli hata var

---

**Hazır mısın?** Tarayıcını aç ve testlere başla! 🚀

**Test Süresi:** ~15-20 dakika  
**Zorluk:** Kolay  
**Gerekli:** Sadece tarayıcı
