from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.core.config import settings
from app.routers import auth, users, risks, compliance, dashboard, backups, vms, policies, findings, organizational_context, isms, objectives, assets, incidents, security_exceptions


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Uvicorn başladığında scheduler'ı başlat, kapandığında durdur."""
    from app.services.scheduler import start_scheduler, stop_scheduler
    start_scheduler()
    yield
    stop_scheduler()


app = FastAPI(
    title="GRC Platform API",
    description="Kurumsal GRC ve Siber Güvenlik Yönetim Platformu — OYAK Çimento",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:3003"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check
@app.get("/")
async def root():
    return {"message": "GRC Platform API", "version": "1.0.0", "docs": "/docs"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

# API Routers
app.include_router(auth.router,       prefix="/api/v1/auth",        tags=["Authentication"])
app.include_router(users.router,      prefix="/api/v1/users",       tags=["Users & IAM"])
app.include_router(risks.router,      prefix="/api/v1/risks",       tags=["Risk Management"])
app.include_router(compliance.router, prefix="/api/v1/regulations", tags=["Compliance Management"])
app.include_router(dashboard.router,  prefix="/api/v1/dashboard",   tags=["Dashboard"])
app.include_router(backups.router,    prefix="/api/v1/backups",     tags=["Backup Management"])
app.include_router(vms.router,        prefix="/api/v1/vms",         tags=["VM Management"])
app.include_router(policies.router,   prefix="/api/v1/policies",    tags=["Policy Management"])
app.include_router(findings.router,   prefix="/api/v1/findings",    tags=["Audit & Findings"])
app.include_router(organizational_context.router, prefix="/api/v1/organizational-context", tags=["Organizational Context"])
app.include_router(isms.router,       prefix="/api/v1/isms",        tags=["ISMS Program"])
app.include_router(objectives.router, prefix="/api/v1/objectives",  tags=["Objectives & KPIs"])
app.include_router(assets.router,    prefix="/api/v1/assets",       tags=["Asset Management"])
app.include_router(incidents.router, prefix="/api/v1/incidents",    tags=["Incident Management"])
app.include_router(security_exceptions.router, prefix="/api/v1/security-exceptions", tags=["Security Exceptions"])
