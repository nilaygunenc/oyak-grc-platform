# Design Document

## 1. System Architecture Overview

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Layer                           │
│              React.js / Next.js + TypeScript                 │
│    (Dashboard, Forms, Charts, Interactive Mapping UI)       │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS/REST API
┌──────────────────────▼──────────────────────────────────────┐
│                     Backend Layer                            │
│              Python FastAPI + Pydantic                       │
│    (Business Logic, Risk Calculation, Authentication)       │
└──────────────────────┬──────────────────────────────────────┘
                       │ SQL/ORM (SQLAlchemy)
┌──────────────────────▼──────────────────────────────────────┐
│                   Database Layer                             │
│                    PostgreSQL 15+                            │
│    (Relational Tables, JSONB, Full-Text Search, Indexes)    │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 Technology Stack

**Frontend:**
- Framework: React 18+ with Next.js 14
- UI Library: Material-UI (MUI) or Ant Design
- Charts: Recharts / Chart.js
- State Management: React Context API + React Query
- Form Handling: React Hook Form + Zod validation

**Backend:**
- Framework: FastAPI 0.104+
- ORM: SQLAlchemy 2.0
- Validation: Pydantic v2
- Authentication: JWT tokens (python-jose)
- Task Queue: Celery + Redis (for notifications, scheduled tasks)

**Database:**
- RDBMS: PostgreSQL 15+
- Connection Pooling: PgBouncer
- Migration Tool: Alembic

**DevOps:**
- Containerization: Docker + Docker Compose
- Web Server: Nginx (reverse proxy)
- File Storage: Local filesystem (MVP) → MinIO/S3 (production)


## 2. Database Schema Design

### 2.1 Core Entity Tables

#### 2.1.1 users (IAM_Module)
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) NOT NULL, -- 'admin', 'grc_manager', 'auditor', 'risk_owner', 'viewer'
    is_active BOOLEAN DEFAULT TRUE,
    mfa_enabled BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);
```

#### 2.1.2 regulations (Compliance_Module)
```sql
CREATE TABLE regulations (
    id SERIAL PRIMARY KEY,
    framework_name VARCHAR(100) NOT NULL, -- 'ISO 27001', 'KVKK', 'SPK', 'EPDK'
    article_number VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    compliance_status VARCHAR(50) DEFAULT 'non_compliant', -- 'compliant', 'partially_compliant', 'non_compliant'
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(framework_name, article_number)
);

CREATE INDEX idx_regulations_framework ON regulations(framework_name);
CREATE INDEX idx_regulations_status ON regulations(compliance_status);
```


#### 2.1.3 policies (Policy_Module)
```sql
CREATE TABLE policies (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    version VARCHAR(20) NOT NULL DEFAULT '1.0',
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'pending_approval', 'approved', 'archived'
    policy_owner_id INT REFERENCES users(id),
    effective_date DATE,
    review_date DATE,
    parent_policy_id INT REFERENCES policies(id), -- for versioning
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_policies_status ON policies(status);
CREATE INDEX idx_policies_owner ON policies(policy_owner_id);
```

#### 2.1.4 assets (Asset_Module)
```sql
CREATE TABLE assets (
    id SERIAL PRIMARY KEY,
    asset_type VARCHAR(100) NOT NULL, -- 'server', 'scada', 'software', 'network_device', 'data'
    name VARCHAR(255) NOT NULL,
    description TEXT,
    location VARCHAR(255),
    criticality VARCHAR(50) DEFAULT 'medium', -- 'critical', 'high', 'medium', 'low'
    owner_id INT REFERENCES users(id),
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_assets_type ON assets(asset_type);
CREATE INDEX idx_assets_criticality ON assets(criticality);
```


#### 2.1.5 risks (Risk_Module)
```sql
CREATE TABLE risks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    threat VARCHAR(500),
    vulnerability VARCHAR(500),
    impact INT CHECK (impact BETWEEN 1 AND 5), -- 1=minimal, 5=catastrophic
    likelihood INT CHECK (likelihood BETWEEN 1 AND 5), -- 1=rare, 5=almost certain
    risk_score INT GENERATED ALWAYS AS (impact * likelihood) STORED,
    risk_level VARCHAR(50) GENERATED ALWAYS AS (
        CASE 
            WHEN (impact * likelihood) >= 20 THEN 'critical'
            WHEN (impact * likelihood) >= 12 THEN 'high'
            WHEN (impact * likelihood) >= 6 THEN 'medium'
            ELSE 'low'
        END
    ) STORED,
    status VARCHAR(50) DEFAULT 'open', -- 'open', 'mitigating', 'accepted', 'closed'
    owner_id INT REFERENCES users(id),
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_risks_score ON risks(risk_score DESC);
CREATE INDEX idx_risks_level ON risks(risk_level);
CREATE INDEX idx_risks_status ON risks(status);
```


#### 2.1.6 mitigation_actions (Risk_Module)
```sql
CREATE TABLE mitigation_actions (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'open', -- 'open', 'in_progress', 'completed', 'cancelled'
    priority VARCHAR(50) DEFAULT 'medium', -- 'critical', 'high', 'medium', 'low'
    assignee_id INT REFERENCES users(id),
    due_date DATE,
    completion_date DATE,
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_actions_status ON mitigation_actions(status);
CREATE INDEX idx_actions_assignee ON mitigation_actions(assignee_id);
CREATE INDEX idx_actions_due_date ON mitigation_actions(due_date);
```

#### 2.1.7 findings (Audit_Module)
```sql
CREATE TABLE findings (
    id SERIAL PRIMARY KEY,
    audit_type VARCHAR(50) NOT NULL, -- 'internal', 'external'
    title VARCHAR(500) NOT NULL,
    description TEXT,
    severity VARCHAR(50) NOT NULL, -- 'critical', 'high', 'medium', 'low'
    status VARCHAR(50) DEFAULT 'open', -- 'open', 'in_progress', 'closed'
    responsible_user_id INT REFERENCES users(id),
    closure_deadline DATE,
    closure_date DATE,
    closure_evidence TEXT,
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_findings_severity ON findings(severity);
CREATE INDEX idx_findings_status ON findings(status);
CREATE INDEX idx_findings_deadline ON findings(closure_deadline);
```


#### 2.1.8 controls (Internal_Control_Module)
```sql
CREATE TABLE controls (
    id SERIAL PRIMARY KEY,
    name VARCHAR(500) NOT NULL,
    description TEXT,
    frequency VARCHAR(50) NOT NULL, -- 'daily', 'weekly', 'monthly', 'quarterly', 'annually'
    owner_id INT REFERENCES users(id),
    last_execution_date DATE,
    next_execution_date DATE,
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE control_executions (
    id SERIAL PRIMARY KEY,
    control_id INT REFERENCES controls(id) ON DELETE CASCADE,
    execution_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL, -- 'pass', 'fail'
    notes TEXT,
    executed_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_control_exec_control ON control_executions(control_id);
CREATE INDEX idx_control_exec_date ON control_executions(execution_date DESC);
```

#### 2.1.9 incidents (Incident_Module)
```sql
CREATE TABLE incidents (
    id SERIAL PRIMARY KEY,
    incident_type VARCHAR(100) NOT NULL, -- 'cyber_attack', 'data_breach', 'service_outage'
    title VARCHAR(500) NOT NULL,
    description TEXT,
    severity VARCHAR(50) NOT NULL, -- 'critical', 'high', 'medium', 'low'
    status VARCHAR(50) DEFAULT 'new', -- 'new', 'investigating', 'contained', 'resolved'
    reported_by INT REFERENCES users(id),
    response_team TEXT, -- JSON array of user IDs
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

CREATE INDEX idx_incidents_severity ON incidents(severity);
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_created ON incidents(created_at DESC);
```


#### 2.1.10 vendors (Vendor_Module)
```sql
CREATE TABLE vendors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    service_type VARCHAR(255),
    contract_start_date DATE,
    contract_end_date DATE,
    risk_score DECIMAL(5,2),
    assessment_status VARCHAR(50) DEFAULT 'not_started', -- 'not_started', 'in_progress', 'completed', 'expired'
    last_assessment_date DATE,
    next_assessment_date DATE,
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vendor_assessments (
    id SERIAL PRIMARY KEY,
    vendor_id INT REFERENCES vendors(id) ON DELETE CASCADE,
    assessment_date DATE NOT NULL,
    questionnaire_data JSONB, -- flexible storage for assessment questions/responses
    risk_score DECIMAL(5,2),
    assessed_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_vendor_assessments_vendor ON vendor_assessments(vendor_id);
CREATE INDEX idx_vendor_assessments_date ON vendor_assessments(assessment_date DESC);
```


#### 2.1.11 bcp_plans (BCP_Module)
```sql
CREATE TABLE bcp_plans (
    id SERIAL PRIMARY KEY,
    name VARCHAR(500) NOT NULL,
    scope TEXT,
    rto_hours INT, -- Recovery Time Objective in hours
    rpo_hours INT, -- Recovery Point Objective in hours
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'active', 'archived'
    version VARCHAR(20) DEFAULT '1.0',
    owner_id INT REFERENCES users(id),
    last_test_date DATE,
    next_test_date DATE,
    parent_plan_id INT REFERENCES bcp_plans(id), -- for versioning
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE critical_processes (
    id SERIAL PRIMARY KEY,
    bcp_plan_id INT REFERENCES bcp_plans(id) ON DELETE CASCADE,
    process_name VARCHAR(500) NOT NULL,
    priority VARCHAR(50) NOT NULL, -- 'critical', 'high', 'medium', 'low'
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_critical_processes_plan ON critical_processes(bcp_plan_id);
```


#### 2.1.12 training_programs (Training_Module)
```sql
CREATE TABLE training_programs (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    training_type VARCHAR(50) NOT NULL, -- 'online', 'classroom', 'certification'
    description TEXT,
    validity_period_days INT, -- NULL for one-time trainings
    pass_threshold INT DEFAULT 70, -- minimum quiz score to pass
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE training_enrollments (
    id SERIAL PRIMARY KEY,
    program_id INT REFERENCES training_programs(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    enrollment_date DATE NOT NULL,
    completion_date DATE,
    status VARCHAR(50) DEFAULT 'enrolled', -- 'enrolled', 'in_progress', 'completed', 'failed'
    quiz_score INT,
    certificate_issued BOOLEAN DEFAULT FALSE,
    expiry_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(program_id, user_id, enrollment_date)
);

CREATE INDEX idx_enrollments_user ON training_enrollments(user_id);
CREATE INDEX idx_enrollments_status ON training_enrollments(status);
```


#### 2.1.13 phishing_campaigns (Phishing_Module)
```sql
CREATE TABLE phishing_campaigns (
    id SERIAL PRIMARY KEY,
    name VARCHAR(500) NOT NULL,
    description TEXT,
    target_group VARCHAR(255), -- department or role filter
    scheduled_send_date TIMESTAMP,
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'scheduled', 'sent', 'completed'
    template_subject VARCHAR(500),
    template_body TEXT,
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE phishing_results (
    id SERIAL PRIMARY KEY,
    campaign_id INT REFERENCES phishing_campaigns(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    email_sent_at TIMESTAMP,
    clicked_link BOOLEAN DEFAULT FALSE,
    clicked_at TIMESTAMP,
    submitted_credentials BOOLEAN DEFAULT FALSE,
    submitted_at TIMESTAMP,
    reported_phishing BOOLEAN DEFAULT FALSE,
    reported_at TIMESTAMP,
    vulnerability_score INT, -- calculated based on actions
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(campaign_id, user_id)
);

CREATE INDEX idx_phishing_results_campaign ON phishing_results(campaign_id);
CREATE INDEX idx_phishing_results_user ON phishing_results(user_id);
```


#### 2.1.14 governance_activities (Governance_Module)
```sql
CREATE TABLE governance_activities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(500) NOT NULL,
    description TEXT,
    kpi_name VARCHAR(255),
    kpi_target DECIMAL(10,2),
    kpi_actual DECIMAL(10,2),
    status VARCHAR(50) DEFAULT 'planned', -- 'planned', 'in_progress', 'completed'
    deadline DATE,
    created_by INT REFERENCES users(id),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE raci_assignments (
    id SERIAL PRIMARY KEY,
    activity_id INT REFERENCES governance_activities(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL, -- 'responsible', 'accountable', 'consulted', 'informed'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(activity_id, user_id, role)
);

CREATE INDEX idx_raci_activity ON raci_assignments(activity_id);
CREATE INDEX idx_raci_user ON raci_assignments(user_id);
```


#### 2.1.15 attachments (Document Management)
```sql
CREATE TABLE attachments (
    id SERIAL PRIMARY KEY,
    file_name VARCHAR(500) NOT NULL,
    file_size BIGINT NOT NULL,
    file_type VARCHAR(100),
    storage_path VARCHAR(1000) NOT NULL, -- physical file path or S3 key
    entity_type VARCHAR(100) NOT NULL, -- 'risk', 'policy', 'finding', 'regulation', etc.
    entity_id INT NOT NULL,
    uploaded_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_attachments_entity ON attachments(entity_type, entity_id);
CREATE INDEX idx_attachments_uploaded_by ON attachments(uploaded_by);
```

### 2.2 Relationship (Mapping) Tables

#### 2.2.1 risk_regulation_mapping
```sql
CREATE TABLE risk_regulation_mapping (
    id SERIAL PRIMARY KEY,
    risk_id INT REFERENCES risks(id) ON DELETE CASCADE,
    regulation_id INT REFERENCES regulations(id) ON DELETE CASCADE,
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(risk_id, regulation_id)
);

CREATE INDEX idx_risk_reg_risk ON risk_regulation_mapping(risk_id);
CREATE INDEX idx_risk_reg_regulation ON risk_regulation_mapping(regulation_id);
```


#### 2.2.2 risk_policy_mapping
```sql
CREATE TABLE risk_policy_mapping (
    id SERIAL PRIMARY KEY,
    risk_id INT REFERENCES risks(id) ON DELETE CASCADE,
    policy_id INT REFERENCES policies(id) ON DELETE CASCADE,
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(risk_id, policy_id)
);

CREATE INDEX idx_risk_pol_risk ON risk_policy_mapping(risk_id);
CREATE INDEX idx_risk_pol_policy ON risk_policy_mapping(policy_id);
```

#### 2.2.3 risk_asset_mapping
```sql
CREATE TABLE risk_asset_mapping (
    id SERIAL PRIMARY KEY,
    risk_id INT REFERENCES risks(id) ON DELETE CASCADE,
    asset_id INT REFERENCES assets(id) ON DELETE CASCADE,
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(risk_id, asset_id)
);

CREATE INDEX idx_risk_asset_risk ON risk_asset_mapping(risk_id);
CREATE INDEX idx_risk_asset_asset ON risk_asset_mapping(asset_id);
```


#### 2.2.4 policy_regulation_mapping
```sql
CREATE TABLE policy_regulation_mapping (
    id SERIAL PRIMARY KEY,
    policy_id INT REFERENCES policies(id) ON DELETE CASCADE,
    regulation_id INT REFERENCES regulations(id) ON DELETE CASCADE,
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(policy_id, regulation_id)
);

CREATE INDEX idx_pol_reg_policy ON policy_regulation_mapping(policy_id);
CREATE INDEX idx_pol_reg_regulation ON policy_regulation_mapping(regulation_id);
```

#### 2.2.5 finding_risk_mapping
```sql
CREATE TABLE finding_risk_mapping (
    id SERIAL PRIMARY KEY,
    finding_id INT REFERENCES findings(id) ON DELETE CASCADE,
    risk_id INT REFERENCES risks(id) ON DELETE CASCADE,
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(finding_id, risk_id)
);

CREATE INDEX idx_find_risk_finding ON finding_risk_mapping(finding_id);
CREATE INDEX idx_find_risk_risk ON finding_risk_mapping(risk_id);
```


#### 2.2.6 action_risk_mapping
```sql
CREATE TABLE action_risk_mapping (
    id SERIAL PRIMARY KEY,
    action_id INT REFERENCES mitigation_actions(id) ON DELETE CASCADE,
    risk_id INT REFERENCES risks(id) ON DELETE CASCADE,
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(action_id, risk_id)
);

CREATE INDEX idx_action_risk_action ON action_risk_mapping(action_id);
CREATE INDEX idx_action_risk_risk ON action_risk_mapping(risk_id);
```

#### 2.2.7 incident_asset_mapping
```sql
CREATE TABLE incident_asset_mapping (
    id SERIAL PRIMARY KEY,
    incident_id INT REFERENCES incidents(id) ON DELETE CASCADE,
    asset_id INT REFERENCES assets(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(incident_id, asset_id)
);

CREATE INDEX idx_incident_asset_incident ON incident_asset_mapping(incident_id);
CREATE INDEX idx_incident_asset_asset ON incident_asset_mapping(asset_id);
```

#### 2.2.8 bcp_asset_mapping
```sql
CREATE TABLE bcp_asset_mapping (
    id SERIAL PRIMARY KEY,
    critical_process_id INT REFERENCES critical_processes(id) ON DELETE CASCADE,
    asset_id INT REFERENCES assets(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(critical_process_id, asset_id)
);

CREATE INDEX idx_bcp_asset_process ON bcp_asset_mapping(critical_process_id);
CREATE INDEX idx_bcp_asset_asset ON bcp_asset_mapping(asset_id);
```


### 2.3 Audit Trail Design

**Approach:** Simplified audit trail using `created_by`, `updated_by`, `created_at`, `updated_at` columns in each table.

**Rationale:** 
- Meets MVP requirements without introducing table duplication
- Easy to query recent changes
- Can be upgraded to full history tracking (via triggers + history tables) in future phases

**Implementation Note:** All core entity tables already include these fields. Backend must populate them on every INSERT/UPDATE operation.

### 2.4 Database Indexes Strategy

**Performance Considerations:**
- Foreign key columns → B-tree indexes for JOIN performance
- Status/enum columns → B-tree indexes for filtering
- Date columns (deadlines, created_at) → B-tree indexes for range queries
- risk_score → Descending index for dashboard queries

**Full-Text Search (Future):**
- PostgreSQL `tsvector` columns for searching risk descriptions, policy text
- GIN indexes for fast text search


## 3. API Design

### 3.1 Authentication & Authorization

```
POST /api/v1/auth/login          → JWT token pair (access + refresh)
POST /api/v1/auth/refresh        → Refresh access token
POST /api/v1/auth/logout         → Invalidate refresh token
```

**JWT Strategy:**
- Access token: 15 minutes expiry
- Refresh token: 7 days expiry
- Role embedded in JWT payload for authorization middleware

### 3.2 API Endpoint Structure

All endpoints follow RESTful conventions. Role guards are noted per endpoint.

```
# RISK MODULE
GET    /api/v1/risks                 → List all risks (with filters: level, status)
POST   /api/v1/risks                 → Create risk [grc_manager, admin]
GET    /api/v1/risks/{id}            → Get risk detail + all mappings
PUT    /api/v1/risks/{id}            → Update risk [risk_owner, grc_manager, admin]
DELETE /api/v1/risks/{id}            → Archive risk [admin]
GET    /api/v1/risks/{id}/mappings   → Get all related: regulations, policies, assets, findings, actions

# COMPLIANCE MODULE
GET    /api/v1/regulations                   → List regulations (filter by framework)
POST   /api/v1/regulations                   → Create regulation article [admin, grc_manager]
PUT    /api/v1/regulations/{id}              → Update compliance status
GET    /api/v1/regulations/summary           → Compliance % per framework

# POLICY MODULE
GET    /api/v1/policies                      → List policies
POST   /api/v1/policies                      → Create policy [grc_manager, admin]
PUT    /api/v1/policies/{id}                 → Update policy (creates new version)
POST   /api/v1/policies/{id}/approve         → Approve policy [approver role]
GET    /api/v1/policies/{id}/versions        → List all versions

# RISK MAPPING ENDPOINTS
POST   /api/v1/risks/{id}/regulations/{reg_id}   → Add regulation mapping
DELETE /api/v1/risks/{id}/regulations/{reg_id}   → Remove regulation mapping
POST   /api/v1/risks/{id}/policies/{pol_id}      → Add policy mapping
POST   /api/v1/risks/{id}/assets/{asset_id}      → Add asset mapping
POST   /api/v1/risks/{id}/actions                → Create mitigation action for risk

# AUDIT MODULE
GET    /api/v1/findings                → List findings
POST   /api/v1/findings                → Create finding [auditor, admin]
PUT    /api/v1/findings/{id}/close     → Close finding with evidence

# ASSET MODULE
GET    /api/v1/assets                  → List assets
POST   /api/v1/assets                  → Create asset
POST   /api/v1/assets/import/csv       → Bulk CSV import

# INCIDENT MODULE
GET    /api/v1/incidents               → List incidents
POST   /api/v1/incidents               → Report incident
PUT    /api/v1/incidents/{id}/status   → Update incident status

# DASHBOARD
GET    /api/v1/dashboard/summary       → KPI summary cards
GET    /api/v1/dashboard/risk-heatmap  → Risk matrix data
GET    /api/v1/dashboard/compliance    → Compliance % per framework
GET    /api/v1/dashboard/open-actions  → Open action summary

# IAM MODULE
GET    /api/v1/users                   → List users [admin]
POST   /api/v1/users                   → Create user [admin]
PUT    /api/v1/users/{id}/role         → Update user role [admin]
GET    /api/v1/users/{id}/access-logs  → Get access logs [admin]
```


## 4. Frontend Architecture

### 4.1 Project Structure

```
/frontend
├── app/                        (Next.js App Router)
│   ├── (auth)/
│   │   └── login/
│   ├── dashboard/
│   ├── risks/
│   ├── compliance/
│   ├── policies/
│   ├── findings/
│   ├── assets/
│   ├── incidents/
│   ├── iam/
│   └── layout.tsx
├── components/
│   ├── ui/                     (Reusable: Button, Table, Modal, Card)
│   ├── charts/                 (RiskHeatmap, ComplianceChart, TrendChart)
│   ├── forms/                  (RiskForm, PolicyForm, FindingForm)
│   └── layout/                 (Navbar, Sidebar, Breadcrumb)
├── lib/
│   ├── api.ts                  (Axios instance + interceptors)
│   ├── auth.ts                 (JWT storage, refresh logic)
│   └── utils.ts
├── types/
│   └── index.ts                (All TypeScript interfaces)
└── hooks/
    ├── useRisks.ts
    ├── useCompliance.ts
    └── useDashboard.ts
```

### 4.2 Key Components

**RiskHeatmap (Dashboard):**
- 5×5 matrix grid rendered as colored cells
- X-axis: Likelihood (1-5), Y-axis: Impact (1-5)
- Color coding: Low (green) → Medium (yellow) → High (orange) → Critical (red)
- Clickable cells drill down to risk list with that score

**RelationshipMap:**
- Interactive tree/graph visualization
- Node types: Risk, Regulation, Policy, Asset, Finding
- Edge colors by relationship type
- Library candidate: React Flow / Vis.js

### 4.3 State Management

- **Server State:** React Query (TanStack Query) for all API calls
- **Client State:** React Context for auth session, theme
- **Forms:** React Hook Form + Zod schema validation


## 5. Backend Architecture

### 5.1 Project Structure

```
/backend
├── app/
│   ├── main.py                 (FastAPI app init, middleware, CORS)
│   ├── core/
│   │   ├── config.py           (Environment settings via Pydantic BaseSettings)
│   │   ├── security.py         (JWT, password hashing)
│   │   └── database.py         (SQLAlchemy engine + session)
│   ├── models/                 (SQLAlchemy ORM models)
│   │   ├── user.py
│   │   ├── risk.py
│   │   ├── regulation.py
│   │   ├── policy.py
│   │   ├── finding.py
│   │   ├── asset.py
│   │   ├── incident.py
│   │   └── ... (all modules)
│   ├── schemas/                (Pydantic request/response schemas)
│   │   ├── risk.py
│   │   ├── regulation.py
│   │   └── ...
│   ├── routers/                (FastAPI route handlers)
│   │   ├── auth.py
│   │   ├── risks.py
│   │   ├── compliance.py
│   │   ├── policies.py
│   │   ├── dashboard.py
│   │   └── ...
│   ├── services/               (Business logic layer)
│   │   ├── risk_service.py
│   │   ├── notification_service.py
│   │   └── report_service.py
│   └── dependencies.py         (get_db, get_current_user, role_checker)
├── alembic/                    (Database migrations)
│   └── versions/
├── requirements.txt
└── Dockerfile
```

### 5.2 Role-Based Access Control (RBAC)

Implemented as FastAPI dependency injection:

```python
# Roles
ROLES = {
    'admin':       ['*'],                                           # Full access
    'grc_manager': ['read', 'create', 'update'],                   # No delete
    'auditor':     ['read', 'create_finding', 'update_finding'],   # Read + audit
    'risk_owner':  ['read', 'update_own_risks'],                   # Own risks only
    'viewer':      ['read'],                                        # Read only
}
```

**FastAPI Dependency Example:**
```python
def require_role(allowed_roles: list[str]):
    def role_checker(current_user = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return role_checker
```


### 5.3 Risk Score Calculation Logic

PostgreSQL calculated column handles automatic risk_score updates:

```sql
risk_score INT GENERATED ALWAYS AS (impact * likelihood) STORED
```

**Backend Responsibility:**
- Validate impact/likelihood are 1-5
- Set risk_level based on score ranges
- Risk level ranges defined in service layer for consistency

### 5.4 Notification System

**MVP Approach (Phase 1):** Email notifications via SMTP

**Trigger Events:**
- Finding deadline approaching (7 days)
- Control execution reminder (1 day before)
- Critical incident created
- Training certification expiring (30 days)
- Vendor assessment due (30 days)

**Implementation:**
- Background task queue: Celery + Redis
- Scheduled tasks: Celery Beat
- Email template engine: Jinja2

**Notification Table (for tracking):**
```sql
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id),
    notification_type VARCHAR(100),
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```


## 6. Deployment Architecture

### 6.1 Docker Compose Setup (MVP)

```yaml
version: '3.8'
services:
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: grc_platform
      POSTGRES_USER: grc_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://grc_user:${DB_PASSWORD}@db:5432/grc_platform
      SECRET_KEY: ${JWT_SECRET}
    depends_on:
      - db
      - redis
    ports:
      - "8000:8000"

  frontend:
    build: ./frontend
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:8000/api/v1
    ports:
      - "3000:3000"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  celery_worker:
    build: ./backend
    command: celery -A app.worker worker --loglevel=info
    depends_on:
      - redis
      - db

  celery_beat:
    build: ./backend
    command: celery -A app.worker beat --loglevel=info
    depends_on:
      - redis

volumes:
  pgdata:
```


### 6.2 Environment Variables

```bash
# Database
DATABASE_URL=postgresql://grc_user:secure_password@localhost:5432/grc_platform

# Security
JWT_SECRET=your-256-bit-secret-key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# SMTP
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=notifications@oyakcement.com
SMTP_PASSWORD=smtp_password

# File Storage
UPLOAD_DIR=/var/grc/uploads
MAX_FILE_SIZE_MB=50

# Redis
REDIS_URL=redis://localhost:6379/0

# Celery
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0
```

### 6.3 Production Considerations (Future)

- **Web Server:** Nginx reverse proxy (SSL termination, rate limiting)
- **Database:** PostgreSQL with replication (primary + read replica)
- **File Storage:** MinIO or AWS S3
- **Container Orchestration:** Kubernetes (horizontal scaling)
- **Monitoring:** Prometheus + Grafana
- **Logging:** ELK Stack (Elasticsearch, Logstash, Kibana)
- **Backup:** Automated daily PostgreSQL backups to external storage


## 7. Security Considerations

### 7.1 Authentication Security

- **Password Hashing:** bcrypt with salt rounds >= 12
- **JWT Storage:** HttpOnly cookies for refresh token (XSS protection)
- **Access Token:** Short-lived (15 min) stored in memory
- **MFA (Future):** TOTP-based 2FA for admin accounts

### 7.2 Input Validation

- **Backend:** Pydantic schemas validate all input
- **Frontend:** Zod schemas + client-side validation
- **SQL Injection:** SQLAlchemy ORM + parameterized queries
- **XSS Prevention:** React auto-escaping + Content-Security-Policy headers

### 7.3 File Upload Security

- **File Type Validation:** Whitelist (PDF, DOCX, XLSX, PNG, JPG)
- **Size Limit:** 50 MB per file
- **Virus Scanning (Future):** ClamAV integration
- **Storage Isolation:** Files stored outside web root

### 7.4 API Security

- **CORS:** Configured for frontend origin only
- **Rate Limiting:** 100 requests/minute per IP (nginx or FastAPI middleware)
- **HTTPS Only:** Force SSL in production
- **Audit Logging:** All sensitive operations logged with user ID

### 7.5 Data Privacy

- **KVKK Compliance:** Personal data minimization
- **Phishing Test Data:** Individual test results restricted to admin-only access
- **Data Retention:** Audit logs retained 365 days minimum
- **Right to Deletion:** User data can be anonymized (not deleted due to audit trail)


## 8. Phased Implementation Plan

### Phase 1: Core Foundation (MVP)
**Timeline:** 6-8 weeks  
**Modules:**
1. IAM (Authentication, basic RBAC)
2. Risk Management (CRUD + risk score calculation)
3. Compliance Management (Regulations + status tracking)
4. Policy Management (Basic versioning, no approval workflow yet)
5. Dashboard (Risk heatmap, compliance %)

**Deliverables:**
- PostgreSQL schema deployed
- FastAPI backend with core endpoints
- React frontend with dashboard + risk/compliance forms
- Docker Compose setup

**Success Criteria:**
- User can log in, create risks, map them to regulations
- Dashboard displays risk heatmap
- All changes tracked in audit fields

---

### Phase 2: Operational Modules
**Timeline:** 4-6 weeks  
**Modules:**
6. Audit & Findings Management
7. Asset Management (+ risk-asset mapping)
8. Incident Management
9. Internal Control Management
10. Mitigation Actions (linked to risks)

**Deliverables:**
- Full cross-module mapping implemented
- Notification system (email alerts)
- CSV bulk import for assets

**Success Criteria:**
- Complete impact chain visible: Risk → Regulation → Policy → Asset → Finding
- Notifications triggered on deadline approach

---

### Phase 3: Advanced Modules
**Timeline:** 6-8 weeks  
**Modules:**
11. Governance (RACI matrix, KPIs)
12. Vendor Risk Management
13. BCP / Disaster Recovery
14. Training & Awareness
15. Phishing Simulation

**Deliverables:**
- Interactive relationship graph visualization
- Phishing campaign engine with email sending
- Training certificate generation
- Advanced analytics (trend charts, risk forecasting)

**Success Criteria:**
- Fully functional GRC platform ready for pilot deployment
- All 18 requirements validated

---

### Phase 4: Production Hardening (Optional)
**Timeline:** 3-4 weeks  
**Focus:**
- MinIO/S3 file storage migration
- Full history audit tables (triggers + _history tables)
- Advanced RBAC (permissions table)
- Performance optimization (caching, query tuning)
- Kubernetes deployment
- Monitoring & alerting setup


## 9. Database Entity-Relationship Diagram

```
┌─────────────┐         ┌──────────────┐         ┌──────────────┐
│   users     │◄────────┤    risks     │────────►│ regulations  │
│             │ owner_id│              │         │              │
│ - id (PK)   │         │ - id (PK)    │         │ - id (PK)    │
│ - role      │         │ - impact     │         │ - framework  │
│             │         │ - likelihood │         │ - status     │
└─────────────┘         │ - risk_score │         └──────────────┘
      ▲                 │ - risk_level │                 ▲
      │                 └──────────────┘                 │
      │                        │                         │
      │                        │                         │
      │                        ▼                         │
      │              ┌──────────────────┐                │
      │              │ risk_regulation  │                │
      │              │    _mapping      │                │
      │              └──────────────────┘                │
      │                                                  │
      │                 ┌──────────────┐                 │
      └─────────────────┤  policies    │─────────────────┘
                        │              │
                        │ - id (PK)    │
                        │ - version    │
                        │ - status     │
                        └──────────────┘
                               │
                               │
                               ▼
                      ┌──────────────────┐
                      │  policy_regulation│
                      │     _mapping      │
                      └──────────────────┘

┌──────────────┐         ┌──────────────┐
│   assets     │◄────────┤  incidents   │
│              │         │              │
│ - id (PK)    │         │ - id (PK)    │
│ - asset_type │         │ - severity   │
│ - criticality│         │ - status     │
└──────────────┘         └──────────────┘
      ▲                         ▲
      │                         │
      │                         │
      ▼                         │
┌──────────────────┐            │
│ risk_asset       │            │
│   _mapping       │            │
└──────────────────┘            │
                                │
┌──────────────┐                │
│  findings    │────────────────┘
│              │ (incident_asset_mapping)
│ - id (PK)    │
│ - severity   │
│ - status     │
└──────────────┘
      │
      ▼
┌──────────────────┐
│ finding_risk     │
│   _mapping       │
└──────────────────┘

┌──────────────┐         ┌──────────────────┐
│ mitigation_  │────────►│  action_risk     │
│  actions     │         │    _mapping      │
│              │         └──────────────────┘
│ - id (PK)    │
│ - status     │
│ - assignee   │
└──────────────┘
```

**Legend:**
- Solid lines: Foreign key relationships
- Dashed boxes: Many-to-many mapping tables
- ◄►: Bidirectional relationships


## 10. Key Design Decisions Summary

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Database** | PostgreSQL 15+ | ACID compliance, JSONB support, mature ecosystem |
| **Backend** | FastAPI + SQLAlchemy | Fast development, auto-generated OpenAPI docs, async support |
| **Frontend** | Next.js 14 + React | SSR for dashboard performance, modern React patterns |
| **ORM** | SQLAlchemy 2.0 | Type safety, migration support via Alembic |
| **Auth** | JWT (access + refresh) | Stateless, scalable, industry standard |
| **RBAC** | Simple role enum | MVP simplicity, can upgrade to permissions table later |
| **Risk Score** | Calculated column (STORED) | Fast queries, automatically updated |
| **Audit Trail** | created_by/updated_by | Simpler than history tables for MVP |
| **Relationships** | Many-to-many via mapping tables | Flexible, queryable, normalized |
| **Notifications** | Celery + Redis + Email | Async, scalable, production-ready |
| **File Storage** | Local disk (MVP) → S3 (prod) | Cost-effective progression |
| **Deployment** | Docker Compose (MVP) → K8s (prod) | Developer-friendly start, scalable future |

## 11. Open Questions & Future Enhancements

**To Discuss with Bora Bey:**
1. Email server (SMTP) credentials for notifications?
2. Initial regulation frameworks to pre-populate (ISO 27001 Annex A controls)?
3. Logo, color scheme, branding for UI?
4. Preferred chart library (Chart.js vs. Recharts)?

**Future Enhancements (Post-MVP):**
- Real-time collaboration (WebSocket for concurrent editing warnings)
- Mobile app (React Native)
- AI risk suggestions (ML model to suggest likely regulations for a risk description)
- Workflow automation (Zapier/n8n integration)
- Advanced reporting (PowerBI/Tableau embed)
- SSO integration (Azure AD, Okta)

---

**Design Status:** ✅ Complete  
**Next Step:** Create implementation tasks in tasks.md

