# GRC Platform - Kurumsal Yönetişim, Risk ve Uyum Platformu

OYAK Çimento için geliştirilmiş Full-Stack GRC (Governance, Risk, Compliance) ve Siber Güvenlik Yönetim Platformu.

## 🎯 Proje Amacı

Bu platform, Excel dosyalarında dağınık halde duran GRC süreçlerini entegre ederek:
- Siber risklerin hangi yasal mevzuatı tehdit ettiğini
- Bu riski kapatmak için hangi politikanın yürürlükte olduğunu
- Riskin çözümü için hangi aksiyonun kime atandığını

ilişkisel bir harita üzerinde görselleştirir ve yönetir.

## 🛠️ Teknoloji Stack

### Backend
- **Framework:** FastAPI 0.104+
- **Database:** PostgreSQL 15+
- **ORM:** SQLAlchemy 2.0
- **Authentication:** JWT (python-jose)
- **Task Queue:** Celery + Redis

### Frontend
- **Framework:** Next.js 14 + React 18
- **UI Library:** Material-UI (MUI)
- **State Management:** React Query (TanStack Query)
- **Charts:** Recharts
- **Forms:** React Hook Form + Zod

### DevOps
- **Containerization:** Docker + Docker Compose
- **Database Migrations:** Alembic

## 🚀 Hızlı Başlangıç

### Gereksinimler
- Docker Desktop (Windows/Mac) veya Docker Engine + Docker Compose (Linux)
- Git

### 1. Projeyi Klonlayın
```bash
git clone <repo-url>
cd GRC
```

### 2. Environment Dosyasını Oluşturun
```bash
cp .env.example .env
```

`.env` dosyasını düzenleyin ve güvenlik ayarlarını yapılandırın:
- `JWT_SECRET`: Güçlü bir secret key oluşturun
- `POSTGRES_PASSWORD`: Güvenli bir database password belirleyin

### 3. Docker Container'ları Başlatın
```bash
docker-compose up -d
```

Bu komut şu servisleri başlatır:
- PostgreSQL (port 5432)
- Redis (port 6379)
- Backend API (port 8000)
- Frontend (port 3000)
- Celery Worker
- Celery Beat (scheduled tasks)

### 4. Database Migration'ları Çalıştırın
```bash
docker-compose exec backend alembic upgrade head
```

### 5. Uygulamaya Erişin

- **Frontend:** http://localhost:3000
- **Backend API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health

## 📁 Proje Yapısı

```
GRC/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── core/           # Config, database, security
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic schemas
│   │   ├── routers/        # API endpoints
│   │   ├── services/       # Business logic
│   │   └── main.py         # FastAPI app
│   ├── alembic/            # Database migrations
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/               # Next.js frontend
│   ├── src/
│   │   ├── app/           # Next.js App Router pages
│   │   ├── components/    # React components
│   │   ├── lib/           # Utilities (API client)
│   │   └── types/         # TypeScript types
│   ├── package.json
│   └── Dockerfile
├── .kiro/specs/           # Specification documents
│   └── grc-platform/
│       ├── requirements.md
│       ├── design.md
│       └── tasks.md
├── docker-compose.yml
├── .env.example
└── README.md
```

## 📋 Geliştirme Fazları

### ✅ Phase 1: Core Foundation (MVP) - 6-8 hafta
- IAM (Authentication & Authorization)
- Risk Yönetimi
- Uyum Yönetimi (Compliance)
- Politika Yönetimi
- Dashboard

### Phase 2: Operational Modules - 4-6 hafta
- Audit & Findings
- Asset Management
- Incident Management
- Internal Controls
- Mitigation Actions

### Phase 3: Advanced Modules - 6-8 hafta
- Governance (RACI, KPIs)
- Vendor Risk
- BCP/DR
- Training & Awareness
- Phishing Simulation

### Phase 4: Production Hardening - 3-4 hafta
- Performance Optimization
- Advanced Audit Trail
- MinIO/S3 Storage
- Kubernetes Deployment
- Monitoring & Logging

## 🔧 Geliştirme Komutları

### Backend Development
```bash
# Backend container'a bağlan
docker-compose exec backend bash

# Migration oluştur
alembic revision --autogenerate -m "Description"

# Migration uygula
alembic upgrade head

# Celery worker loglarını gör
docker-compose logs -f celery_worker
```

### Frontend Development
```bash
# Frontend container'a bağlan
docker-compose exec frontend sh

# Dependencies yükle
npm install

# Build
npm run build
```

### Database Yönetimi
```bash
# PostgreSQL'e bağlan
docker-compose exec db psql -U grc_user -d grc_platform

# Database backup
docker-compose exec db pg_dump -U grc_user grc_platform > backup.sql

# Database restore
docker-compose exec -T db psql -U grc_user grc_platform < backup.sql
```

## 📚 API Dokümantasyonu

FastAPI otomatik olarak OpenAPI (Swagger) dokümantasyonu oluşturur:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

## 🧪 Testing

```bash
# Backend testleri çalıştır
docker-compose exec backend pytest

# Frontend testleri çalıştır
docker-compose exec frontend npm test
```

## 👥 Kullanıcı Rolleri

1. **admin** - Tam yetki
2. **grc_manager** - GRC yöneticisi (read, create, update)
3. **auditor** - Denetçi (read, create_finding, update_finding)
4. **risk_owner** - Risk sahibi (read, update_own_risks)
5. **viewer** - Sadece görüntüleme

## 🔒 Güvenlik

- JWT authentication (access + refresh tokens)
- Bcrypt password hashing
- Role-based access control (RBAC)
- HTTPS only (production)
- CORS configuration
- File upload validation
- SQL injection protection (SQLAlchemy ORM)

## 📞 İletişim

**Proje Sahibi:** Nilay (BT GRC Stajyeri)  
**Mentor:** Bora Bey  
**Organizasyon:** OYAK Çimento

## 📄 Lisans

Bu proje OYAK Çimento için geliştirilmiştir ve şirket içi kullanım içindir.

---

**Geliştirme Durumu:** 🚧 Aktif Geliştirme  
**Versiyon:** 1.0.0 (MVP)
