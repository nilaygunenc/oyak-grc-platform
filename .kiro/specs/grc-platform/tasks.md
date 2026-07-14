# Implementation Tasks

## Phase 1: Core Foundation (MVP)

### Task 1.1: Project Setup & Infrastructure
**Status:** pending  
**Priority:** critical  
**Estimated Effort:** 4 hours

#### Subtasks
- [ ] Create project directory structure (frontend/, backend/, docs/)
- [ ] Initialize Git repository with .gitignore
- [ ] Create Docker Compose file for PostgreSQL, Redis, backend, frontend
- [ ] Set up environment variables template (.env.example)
- [ ] Create requirements.txt for Python dependencies (FastAPI, SQLAlchemy, Pydantic, etc.)
- [ ] Create package.json for Next.js with dependencies (React, MUI, React Query, etc.)
- [ ] Test Docker Compose startup (all containers running)

#### Acceptance Criteria
- WHEN developer runs `docker-compose up`, THEN all services start without errors
- WHEN accessing http://localhost:5432, THEN PostgreSQL is reachable
- WHEN accessing http://localhost:8000/docs, THEN FastAPI Swagger UI loads

---

### Task 1.2: Database Schema Implementation
**Status:** pending  
**Priority:** critical  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Install Alembic for database migrations
- [ ] Create SQLAlchemy models for users table
- [ ] Create SQLAlchemy models for regulations table
- [ ] Create SQLAlchemy models for policies table
- [ ] Create SQLAlchemy models for risks table
- [ ] Create SQLAlchemy models for mitigation_actions table
- [ ] Create mapping tables: risk_regulation_mapping, risk_policy_mapping, policy_regulation_mapping
- [ ] Add indexes to all foreign key columns
- [ ] Generate initial Alembic migration
- [ ] Apply migration to database

#### Acceptance Criteria
- WHEN running `alembic upgrade head`, THEN all tables are created in PostgreSQL
- WHEN querying users table, THEN it has columns: id, username, email, password_hash, role, created_at, updated_at
- WHEN querying risks table, THEN risk_score column auto-calculates from impact × likelihood

---

### Task 1.3: Authentication & IAM Backend
**Status:** pending  
**Priority:** critical  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Implement password hashing utility (bcrypt)
- [ ] Create JWT token generation function (access + refresh)
- [ ] Create JWT token verification function
- [ ] Implement POST /api/v1/auth/login endpoint
- [ ] Implement POST /api/v1/auth/refresh endpoint
- [ ] Implement POST /api/v1/auth/logout endpoint
- [ ] Create get_current_user dependency for authentication
- [ ] Create require_role dependency for authorization
- [ ] Implement GET /api/v1/users endpoint (admin only)
- [ ] Implement POST /api/v1/users endpoint (admin only)
- [ ] Create initial admin user via migration/seed script

#### Acceptance Criteria
- WHEN posting valid credentials to /auth/login, THEN receive access and refresh tokens
- WHEN accessing protected endpoint without token, THEN receive 401 Unauthorized
- WHEN user with 'viewer' role attempts admin action, THEN receive 403 Forbidden
- WHEN admin queries /users, THEN receive list of all users

---

### Task 1.4: Risk Management Backend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Pydantic schemas: RiskCreate, RiskUpdate, RiskResponse
- [ ] Implement GET /api/v1/risks endpoint (with filters: level, status)
- [ ] Implement POST /api/v1/risks endpoint
- [ ] Implement GET /api/v1/risks/{id} endpoint
- [ ] Implement PUT /api/v1/risks/{id} endpoint
- [ ] Implement DELETE /api/v1/risks/{id} endpoint (soft delete/archive)
- [ ] Implement POST /api/v1/risks/{id}/regulations/{reg_id} (add regulation mapping)
- [ ] Implement DELETE /api/v1/risks/{id}/regulations/{reg_id} (remove mapping)
- [ ] Implement POST /api/v1/risks/{id}/policies/{pol_id} (add policy mapping)
- [ ] Implement GET /api/v1/risks/{id}/mappings (get all related entities)
- [ ] Add audit trail logic (set created_by, updated_by on every operation)

#### Acceptance Criteria
- WHEN creating risk with impact=4, likelihood=5, THEN risk_score=20 and risk_level='critical'
- WHEN updating risk impact, THEN risk_score recalculates automatically
- WHEN viewing risk detail, THEN see all mapped regulations and policies
- WHEN non-owner tries to update risk, THEN authorization check passes only for grc_manager/admin

---

### Task 1.5: Compliance Management Backend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create Pydantic schemas: RegulationCreate, RegulationUpdate, RegulationResponse
- [ ] Implement GET /api/v1/regulations endpoint (filter by framework)
- [ ] Implement POST /api/v1/regulations endpoint
- [ ] Implement PUT /api/v1/regulations/{id} endpoint
- [ ] Implement GET /api/v1/regulations/summary endpoint (compliance % per framework)
- [ ] Create compliance percentage calculation logic
- [ ] Seed database with ISO 27001 Annex A controls (optional for demo)

#### Acceptance Criteria
- WHEN querying regulations with framework='ISO 27001', THEN only ISO regulations returned
- WHEN 8 out of 10 regulations are 'compliant', THEN /regulations/summary shows 80%
- WHEN regulation compliance_status changes, THEN audit trail records user and timestamp


---

### Task 1.6: Policy Management Backend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create Pydantic schemas: PolicyCreate, PolicyUpdate, PolicyResponse
- [ ] Implement GET /api/v1/policies endpoint
- [ ] Implement POST /api/v1/policies endpoint
- [ ] Implement PUT /api/v1/policies/{id} endpoint (creates new version)
- [ ] Implement version increment logic (1.0 → 1.1 → 2.0)
- [ ] Implement GET /api/v1/policies/{id}/versions endpoint
- [ ] Implement policy-regulation mapping creation
- [ ] Add audit trail for policy versions

#### Acceptance Criteria
- WHEN updating policy, THEN new version created with incremented version number
- WHEN querying policy versions, THEN all historical versions returned
- WHEN creating policy-regulation mapping, THEN bidirectional relationship established
- WHEN policy owner is set, THEN only owner/grc_manager/admin can update

---

### Task 1.7: Dashboard Backend APIs
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Implement GET /api/v1/dashboard/summary endpoint
  - Total risks count
  - Critical risks count
  - Open findings count
  - Overall compliance percentage
- [ ] Implement GET /api/v1/dashboard/risk-heatmap endpoint
  - Returns risk count per impact-likelihood combination
  - Format: { impact: 1-5, likelihood: 1-5, count: N }
- [ ] Implement GET /api/v1/dashboard/compliance endpoint
  - Compliance % per framework (ISO 27001, KVKK, etc.)
- [ ] Implement GET /api/v1/dashboard/open-actions endpoint
  - Count of open mitigation actions
  - Count of overdue actions
- [ ] Add caching headers for dashboard endpoints (5 min cache)

#### Acceptance Criteria
- WHEN querying /dashboard/summary, THEN response time < 500ms
- WHEN no risks exist, THEN risk-heatmap returns empty array
- WHEN compliance data requested, THEN only frameworks with regulations are included
- WHEN dashboard called by viewer role, THEN data filtered to user's accessible scope (future enhancement)

---

### Task 1.8: Frontend Authentication & Layout
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Next.js project with App Router
- [ ] Set up Axios instance with base URL and interceptors
- [ ] Create auth context (AuthProvider) for session management
- [ ] Implement login page (/login)
- [ ] Create login form with validation (React Hook Form + Zod)
- [ ] Store JWT tokens (access in memory, refresh in httpOnly cookie or localStorage)
- [ ] Implement automatic token refresh logic
- [ ] Create protected route wrapper (redirects to login if not authenticated)
- [ ] Create app layout with Navbar and Sidebar
- [ ] Add logout functionality

#### Acceptance Criteria
- WHEN user submits valid credentials, THEN redirected to /dashboard
- WHEN access token expires, THEN automatically refreshed without user intervention
- WHEN user clicks logout, THEN tokens cleared and redirected to login
- WHEN accessing protected route without auth, THEN redirected to /login

---

### Task 1.9: Frontend Dashboard UI
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 10 hours

#### Subtasks
- [ ] Install Recharts or Chart.js library
- [ ] Create Dashboard page component (/app/dashboard/page.tsx)
- [ ] Create SummaryCard component (displays KPI cards)
- [ ] Fetch dashboard summary data using React Query
- [ ] Create RiskHeatmap component (5×5 grid)
  - Color coding: green (1-5) → yellow (6-11) → orange (12-19) → red (20-25)
  - Display risk count in each cell
  - Make cells clickable to filter risk list
- [ ] Create ComplianceChart component (bar chart or pie chart)
- [ ] Create OpenActionsWidget component
- [ ] Add loading skeletons for all dashboard widgets
- [ ] Add error handling and retry logic

#### Acceptance Criteria
- WHEN dashboard loads, THEN all 4 widgets displayed: summary cards, heatmap, compliance chart, actions
- WHEN clicking heatmap cell (impact=4, likelihood=5), THEN navigate to /risks?level=critical
- WHEN API fails, THEN error message displayed with retry button
- WHEN data loads, THEN smooth transition from skeleton to content

---

### Task 1.10: Frontend Risk Management UI
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 12 hours

#### Subtasks
- [ ] Create Risk list page (/app/risks/page.tsx)
- [ ] Create RiskTable component with sortable columns
- [ ] Add filters: risk level, status, owner
- [ ] Implement pagination (server-side or client-side)
- [ ] Create Risk detail page (/app/risks/[id]/page.tsx)
- [ ] Create RiskForm component (for create/edit)
- [ ] Add impact/likelihood sliders (1-5 scale)
- [ ] Display calculated risk score and level
- [ ] Create regulation mapping section (multi-select dropdown)
- [ ] Create policy mapping section (multi-select dropdown)
- [ ] Implement form validation with Zod
- [ ] Add create/edit/delete actions
- [ ] Show mapped regulations, policies, assets in detail view

#### Acceptance Criteria
- WHEN creating risk, THEN form validates impact and likelihood are 1-5
- WHEN risk is saved, THEN risk score displays immediately
- WHEN viewing risk detail, THEN all mappings visible in organized sections
- WHEN user role is 'viewer', THEN create/edit/delete buttons hidden

---

### Task 1.11: Frontend Compliance Management UI
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Regulations list page (/app/compliance/page.tsx)
- [ ] Add framework filter tabs (ISO 27001, KVKK, SPK, EPDK, All)
- [ ] Create RegulationTable component
- [ ] Add compliance status badges (color-coded)
- [ ] Create Regulation detail page (/app/compliance/[id]/page.tsx)
- [ ] Create RegulationForm component
- [ ] Add compliance status dropdown (compliant, partially_compliant, non_compliant)
- [ ] Show linked policies and risks
- [ ] Display compliance percentage summary at top

#### Acceptance Criteria
- WHEN switching framework tabs, THEN table updates to show only that framework's regulations
- WHEN updating compliance status, THEN summary percentage updates
- WHEN viewing regulation detail, THEN see all linked policies and risks
- WHEN compliance is 100%, THEN display success indicator

---

### Task 1.12: Frontend Policy Management UI
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Policy list page (/app/policies/page.tsx)
- [ ] Create PolicyTable with status badges
- [ ] Create Policy detail page with version history
- [ ] Create PolicyForm component
- [ ] Add file upload for policy documents (attachment)
- [ ] Display policy versions timeline
- [ ] Show linked regulations
- [ ] Add policy owner assignment dropdown

#### Acceptance Criteria
- WHEN creating policy, THEN version defaults to 1.0
- WHEN updating policy, THEN new version created and shown in timeline
- WHEN uploading document, THEN file stored and download link available
- WHEN viewing policy, THEN see all regulations it maps to


---

### Task 1.13: File Upload Implementation
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 4 hours

#### Subtasks
- [ ] Create uploads directory in backend
- [ ] Implement POST /api/v1/attachments endpoint
- [ ] Validate file type (whitelist: PDF, DOCX, XLSX, PNG, JPG)
- [ ] Validate file size (max 50MB)
- [ ] Generate unique filename (UUID + original extension)
- [ ] Store file metadata in attachments table
- [ ] Implement GET /api/v1/attachments/{id}/download endpoint
- [ ] Create FileUpload component in frontend
- [ ] Add drag-and-drop support

#### Acceptance Criteria
- WHEN uploading valid file, THEN file stored and metadata saved in database
- WHEN uploading unsupported file type, THEN return 400 error with message
- WHEN file exceeds 50MB, THEN reject with clear error
- WHEN downloading attachment, THEN correct MIME type and filename set

---

### Task 1.14: Testing & Bug Fixes
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Write unit tests for risk score calculation
- [ ] Write unit tests for JWT token generation/validation
- [ ] Write integration test for risk CRUD operations
- [ ] Write integration test for regulation mapping
- [ ] Test all role-based access control scenarios
- [ ] Test file upload with various file types and sizes
- [ ] Perform manual end-to-end testing of Phase 1 features
- [ ] Fix any bugs discovered during testing
- [ ] Update documentation with any API changes

#### Acceptance Criteria
- WHEN running test suite, THEN all tests pass
- WHEN admin creates user with invalid role, THEN validation error returned
- WHEN testing all RBAC scenarios, THEN authorization works correctly
- WHEN Phase 1 manual testing complete, THEN all 18 core user stories validated

---

### Task 1.15: Documentation & Deployment Prep
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 4 hours

#### Subtasks
- [ ] Update README.md with setup instructions
- [ ] Document API endpoints in OpenAPI spec (auto-generated by FastAPI)
- [ ] Create database seed script with sample data
  - Sample users (admin, grc_manager, viewer)
  - Sample regulations (5-10 ISO 27001 controls)
  - Sample risks (3-5 demo risks)
  - Sample policies (2-3 demo policies)
- [ ] Create developer guide for local setup
- [ ] Test Docker Compose deployment from scratch
- [ ] Create demo video or screenshots for Bora Bey

#### Acceptance Criteria
- WHEN new developer clones repo, THEN can run system with `docker-compose up`
- WHEN accessing /docs, THEN complete API documentation visible
- WHEN running seed script, THEN database populated with demo data
- WHEN presenting to Bora Bey, THEN demo shows end-to-end workflow: login → create risk → map to regulation → view on dashboard

---

## Phase 2: Operational Modules

### Task 2.1: Asset Management Backend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create SQLAlchemy model for assets table
- [ ] Create Pydantic schemas: AssetCreate, AssetUpdate, AssetResponse
- [ ] Implement GET /api/v1/assets endpoint
- [ ] Implement POST /api/v1/assets endpoint
- [ ] Implement PUT /api/v1/assets/{id} endpoint
- [ ] Implement DELETE /api/v1/assets/{id} endpoint
- [ ] Implement POST /api/v1/assets/import/csv endpoint
- [ ] Create CSV validation logic (headers: asset_type, name, criticality, location)
- [ ] Implement risk-asset mapping endpoints

#### Acceptance Criteria
- WHEN creating asset, THEN asset saved with owner assignment
- WHEN importing CSV, THEN all valid rows imported and invalid rows reported
- WHEN mapping asset to risk, THEN relationship visible from both sides

---

### Task 2.2: Audit & Findings Backend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create SQLAlchemy model for findings table
- [ ] Create Pydantic schemas: FindingCreate, FindingUpdate, FindingResponse
- [ ] Implement GET /api/v1/findings endpoint
- [ ] Implement POST /api/v1/findings endpoint
- [ ] Implement PUT /api/v1/findings/{id}/close endpoint (requires closure evidence)
- [ ] Implement finding-risk mapping endpoints
- [ ] Create Celery task for deadline notifications (7 days before)
- [ ] Create email notification template for findings

#### Acceptance Criteria
- WHEN creating finding, THEN responsible user assigned
- WHEN closing finding without evidence, THEN validation error returned
- WHEN finding deadline is 7 days away, THEN email sent to responsible user
- WHEN finding mapped to risk, THEN visible in risk detail view

---

### Task 2.3: Incident Management Backend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create SQLAlchemy model for incidents table
- [ ] Create incident_asset_mapping table
- [ ] Create Pydantic schemas: IncidentCreate, IncidentUpdate, IncidentResponse
- [ ] Implement GET /api/v1/incidents endpoint
- [ ] Implement POST /api/v1/incidents endpoint
- [ ] Implement PUT /api/v1/incidents/{id}/status endpoint
- [ ] Create Celery task for critical incident notifications
- [ ] Calculate incident response time (resolved_at - created_at)

#### Acceptance Criteria
- WHEN incident with severity='critical' is created, THEN all admins receive notification
- WHEN incident status updated, THEN status change timestamp recorded
- WHEN incident resolved, THEN response time calculated and displayed

---

### Task 2.4: Internal Control Management Backend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create SQLAlchemy models: controls, control_executions
- [ ] Create Pydantic schemas for controls and executions
- [ ] Implement GET /api/v1/controls endpoint
- [ ] Implement POST /api/v1/controls endpoint
- [ ] Implement POST /api/v1/controls/{id}/execute endpoint
- [ ] Calculate control effectiveness percentage
- [ ] Create Celery task for control execution reminders (1 day before)
- [ ] Implement auto-creation of finding on control failure

#### Acceptance Criteria
- WHEN control execution fails, THEN option to create finding presented
- WHEN control is due tomorrow, THEN owner receives reminder email
- WHEN querying control, THEN effectiveness % calculated from execution history

---

### Task 2.5: Mitigation Actions Implementation
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Enhance mitigation_actions endpoints (already partially in Phase 1)
- [ ] Implement POST /api/v1/risks/{id}/actions endpoint (create action linked to risk)
- [ ] Implement GET /api/v1/actions endpoint (list all actions with filters)
- [ ] Implement PUT /api/v1/actions/{id}/status endpoint
- [ ] Create Celery task for action due date notifications
- [ ] Add action completion tracking (completion_date)

#### Acceptance Criteria
- WHEN creating action from risk, THEN action automatically linked to that risk
- WHEN action due date is today, THEN assignee receives notification
- WHEN action marked complete, THEN completion date recorded
- WHEN viewing risk, THEN see all linked actions and their status


---

### Task 2.6: Asset Management Frontend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Asset list page (/app/assets/page.tsx)
- [ ] Create AssetTable with type and criticality filters
- [ ] Create Asset detail page with linked risks
- [ ] Create AssetForm component
- [ ] Implement CSV import UI with file upload
- [ ] Display import results (success/error rows)
- [ ] Add asset-risk mapping interface

#### Acceptance Criteria
- WHEN uploading CSV, THEN import results shown with success/error counts
- WHEN viewing asset, THEN see all associated risks
- WHEN filtering by criticality='critical', THEN only critical assets shown

---

### Task 2.7: Findings Management Frontend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Findings list page (/app/findings/page.tsx)
- [ ] Create FindingsTable with severity and status filters
- [ ] Create Finding detail page
- [ ] Create FindingForm component
- [ ] Add closure evidence upload
- [ ] Display deadline with visual indicator (red if overdue)
- [ ] Show linked risks

#### Acceptance Criteria
- WHEN finding is overdue, THEN highlighted in red
- WHEN closing finding, THEN evidence upload required
- WHEN viewing finding, THEN see linked risks

---

### Task 2.8: Incident Management Frontend
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create Incidents list page (/app/incidents/page.tsx)
- [ ] Create IncidentTable with severity and status filters
- [ ] Create Incident detail page
- [ ] Create IncidentForm component
- [ ] Add affected assets multi-select
- [ ] Display incident timeline (status changes)
- [ ] Show response time calculation

#### Acceptance Criteria
- WHEN incident is critical, THEN displayed with red badge
- WHEN viewing incident, THEN timeline shows all status changes with timestamps
- WHEN incident resolved, THEN response time displayed

---

### Task 2.9: Controls Management Frontend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create Controls list page (/app/controls/page.tsx)
- [ ] Create ControlTable with frequency filter
- [ ] Create Control detail page with execution history
- [ ] Create ControlForm component
- [ ] Create control execution modal (pass/fail with notes)
- [ ] Display effectiveness percentage
- [ ] Add option to create finding from failed execution

#### Acceptance Criteria
- WHEN executing control, THEN result recorded with timestamp
- WHEN control fails, THEN option to create linked finding
- WHEN viewing control, THEN effectiveness % calculated and displayed

---

### Task 2.10: Enhanced Dashboard with New Modules
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 4 hours

#### Subtasks
- [ ] Add open incidents widget to dashboard
- [ ] Add overdue actions widget
- [ ] Add control effectiveness trend chart
- [ ] Update dashboard summary to include new metrics
- [ ] Add filter by date range to dashboard

#### Acceptance Criteria
- WHEN dashboard loads, THEN new widgets visible
- WHEN selecting date range, THEN all widgets update to show data for that period

---

### Task 2.11: Notification System Testing
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 4 hours

#### Subtasks
- [ ] Test finding deadline notifications (7 days before)
- [ ] Test control execution reminders (1 day before)
- [ ] Test action due date notifications
- [ ] Test critical incident notifications
- [ ] Verify email templates render correctly
- [ ] Test notification delivery failures (SMTP errors)

#### Acceptance Criteria
- WHEN finding deadline approaches, THEN notification sent on schedule
- WHEN email fails, THEN error logged and retry attempted
- WHEN user receives notification, THEN email contains all relevant details and links

---

### Task 2.12: Phase 2 Testing & Documentation
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Write integration tests for asset management
- [ ] Write integration tests for findings workflow
- [ ] Write integration tests for incident management
- [ ] Test all notification triggers
- [ ] Update API documentation
- [ ] Update seed script with Phase 2 demo data
- [ ] Perform end-to-end testing of Phase 2 features

#### Acceptance Criteria
- WHEN running Phase 2 test suite, THEN all tests pass
- WHEN demonstrating to stakeholders, THEN complete workflow: risk → finding → action → close
- WHEN checking seed data, THEN sample assets, findings, incidents, controls present

---

## Phase 3: Advanced Modules

### Task 3.1: Governance Module Backend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create SQLAlchemy models: governance_activities, raci_assignments
- [ ] Create Pydantic schemas for governance and RACI
- [ ] Implement GET /api/v1/governance/activities endpoint
- [ ] Implement POST /api/v1/governance/activities endpoint
- [ ] Implement POST /api/v1/governance/activities/{id}/raci endpoint (assign RACI roles)
- [ ] Calculate KPI achievement percentage
- [ ] Implement RACI matrix view endpoint

#### Acceptance Criteria
- WHEN creating activity, THEN KPI target and actual values tracked
- WHEN assigning RACI roles, THEN users assigned to R/A/C/I categories
- WHEN querying RACI matrix, THEN see all activities with assigned roles

---

### Task 3.2: Vendor Risk Management Backend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create SQLAlchemy models: vendors, vendor_assessments
- [ ] Create Pydantic schemas for vendors and assessments
- [ ] Implement GET /api/v1/vendors endpoint
- [ ] Implement POST /api/v1/vendors endpoint
- [ ] Implement POST /api/v1/vendors/{id}/assess endpoint (submit assessment)
- [ ] Calculate vendor risk score from assessment data
- [ ] Create Celery task for re-assessment reminders (30 days before)
- [ ] Auto-create risk when vendor score exceeds threshold

#### Acceptance Criteria
- WHEN vendor risk score > threshold, THEN risk automatically created
- WHEN assessment expires soon, THEN vendor manager receives reminder
- WHEN submitting assessment, THEN questionnaire data stored in JSONB

---

### Task 3.3: BCP/DR Module Backend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create SQLAlchemy models: bcp_plans, critical_processes, bcp_asset_mapping
- [ ] Create Pydantic schemas for BCP plans and processes
- [ ] Implement GET /api/v1/bcp/plans endpoint
- [ ] Implement POST /api/v1/bcp/plans endpoint
- [ ] Implement versioning logic (same as policies)
- [ ] Implement POST /api/v1/bcp/plans/{id}/test endpoint (record test results)
- [ ] Create Celery task for BCP test reminders (14 days before)

#### Acceptance Criteria
- WHEN creating BCP plan, THEN RTO/RPO values validated
- WHEN test date approaches, THEN plan owner notified
- WHEN critical process added, THEN can link to assets


---

### Task 3.4: Training & Awareness Backend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create SQLAlchemy models: training_programs, training_enrollments
- [ ] Create Pydantic schemas for training and enrollments
- [ ] Implement GET /api/v1/training/programs endpoint
- [ ] Implement POST /api/v1/training/programs endpoint
- [ ] Implement POST /api/v1/training/{program_id}/enroll endpoint
- [ ] Implement PUT /api/v1/training/enrollments/{id}/complete endpoint
- [ ] Calculate organization-wide completion rate
- [ ] Create Celery task for certification expiry reminders (30 days)
- [ ] Generate training certificates (PDF generation with ReportLab)

#### Acceptance Criteria
- WHEN completing training with quiz_score >= pass_threshold, THEN status='completed'
- WHEN certification expires soon, THEN employee receives reminder
- WHEN training completed, THEN certificate PDF generated and downloadable

---

### Task 3.5: Phishing Simulation Backend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 10 hours

#### Subtasks
- [ ] Create SQLAlchemy models: phishing_campaigns, phishing_results
- [ ] Create Pydantic schemas for campaigns and results
- [ ] Implement GET /api/v1/phishing/campaigns endpoint
- [ ] Implement POST /api/v1/phishing/campaigns endpoint
- [ ] Implement phishing email sending logic (SMTP with tracking pixels/links)
- [ ] Generate unique tracking URLs per user
- [ ] Implement tracking endpoint: GET /api/v1/phishing/track/{token} (records click)
- [ ] Calculate campaign click-through rate
- [ ] Calculate per-employee vulnerability score
- [ ] Auto-enroll employees who submitted credentials in remediation training
- [ ] Implement anonymized reporting (admin only access to individual results)

#### Acceptance Criteria
- WHEN campaign scheduled, THEN emails sent at specified time
- WHEN employee clicks link, THEN click recorded in phishing_results
- WHEN employee submits credentials, THEN vulnerability score increased and training enrollment created
- WHEN non-admin views campaign, THEN only aggregate stats visible (not individual results)

---

### Task 3.6: Relationship Visualization (Interactive Map)
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 12 hours

#### Subtasks
- [ ] Install React Flow or Vis.js library
- [ ] Create RelationshipMap component
- [ ] Implement GET /api/v1/relationships/graph endpoint
  - Input: entity_type, entity_id
  - Output: nodes and edges for graph visualization
- [ ] Parse backend response into graph format
- [ ] Implement node rendering with type-specific icons/colors
- [ ] Implement edge rendering with relationship labels
- [ ] Add zoom/pan controls
- [ ] Add node click to view detail panel
- [ ] Add layout algorithm (hierarchical or force-directed)

#### Acceptance Criteria
- WHEN viewing risk in relationship map, THEN see connected regulations, policies, assets, findings
- WHEN clicking node, THEN detail panel shows entity information
- WHEN graph is complex, THEN zoom/pan works smoothly
- WHEN exploring connections, THEN visual clearly shows relationship types

---

### Task 3.7: Governance Frontend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Governance activities page (/app/governance/page.tsx)
- [ ] Create GovernanceTable component
- [ ] Create Activity detail page with RACI matrix
- [ ] Create RACI assignment interface (drag-drop or dropdowns)
- [ ] Display KPI achievement % with progress bar
- [ ] Create governance activity form

#### Acceptance Criteria
- WHEN viewing activity, THEN RACI matrix shows all assigned users
- WHEN KPI actual > target, THEN displayed in green
- WHEN assigning RACI, THEN validation ensures one Accountable person

---

### Task 3.8: Vendor Management Frontend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Vendors page (/app/vendors/page.tsx)
- [ ] Create VendorTable with risk score sorting
- [ ] Create Vendor detail page with assessment history
- [ ] Create assessment form with configurable questionnaire
- [ ] Display vendor risk score with color coding
- [ ] Show assessment status badges

#### Acceptance Criteria
- WHEN submitting assessment, THEN risk score calculated
- WHEN vendor score is high, THEN highlighted with warning color
- WHEN viewing vendor, THEN assessment history timeline visible

---

### Task 3.9: BCP/DR Frontend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Create BCP Plans page (/app/bcp/page.tsx)
- [ ] Create BCP plan detail page with critical processes
- [ ] Create BCP plan form with RTO/RPO inputs
- [ ] Display critical processes with asset links
- [ ] Show test schedule and results
- [ ] Add version history view

#### Acceptance Criteria
- WHEN creating plan, THEN RTO/RPO validated as positive integers
- WHEN viewing plan, THEN critical processes listed with priority
- WHEN test recorded, THEN appears in history

---

### Task 3.10: Training & Awareness Frontend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Training programs page (/app/training/page.tsx)
- [ ] Create training enrollment page for users
- [ ] Create training completion form with quiz
- [ ] Display organization completion rate
- [ ] Show user's enrolled and completed trainings
- [ ] Add certificate download button

#### Acceptance Criteria
- WHEN completing training, THEN certificate available for download
- WHEN viewing programs, THEN completion rate displayed
- WHEN certification expires, THEN visual indicator shown

---

### Task 3.11: Phishing Simulation Frontend
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Create Phishing campaigns page (/app/phishing/page.tsx) [admin only]
- [ ] Create campaign creation form with template editor
- [ ] Display campaign results dashboard
  - Click-through rate
  - Credentials submitted count
  - Reported count
- [ ] Create anonymized results table (admin only)
- [ ] Display employee vulnerability score (self-view for each user)
- [ ] Add campaign scheduling interface

#### Acceptance Criteria
- WHEN creating campaign, THEN email template preview shown
- WHEN campaign completes, THEN results dashboard displays metrics
- WHEN non-admin accesses page, THEN denied or see only personal score
- WHEN viewing results, THEN aggregate metrics visible but individual names anonymized for general reports

---

### Task 3.12: Advanced Dashboard Enhancements
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Add vendor risk distribution chart
- [ ] Add training completion trend chart
- [ ] Add phishing simulation success rate trend
- [ ] Add governance KPI summary widget
- [ ] Implement dashboard customization (user can show/hide widgets)
- [ ] Add export dashboard as PDF

#### Acceptance Criteria
- WHEN viewing dashboard, THEN all Phase 3 metrics visible
- WHEN exporting dashboard, THEN PDF includes all visible widgets
- WHEN user customizes layout, THEN preferences saved

---

### Task 3.13: Phase 3 Testing & Integration
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Write integration tests for governance module
- [ ] Write integration tests for vendor assessments
- [ ] Write integration tests for BCP plans
- [ ] Write integration tests for training enrollments
- [ ] Write integration tests for phishing campaigns
- [ ] Test relationship visualization with complex data
- [ ] Perform full platform end-to-end testing
- [ ] Load testing (simulate 100 concurrent users)

#### Acceptance Criteria
- WHEN running full test suite, THEN all tests pass
- WHEN load testing, THEN system handles 100 users with < 2s response time
- WHEN demonstrating full platform, THEN all 14 modules functional

---

### Task 3.14: Final Documentation & Deployment
**Status:** pending  
**Priority:** high  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Update comprehensive README with all features
- [ ] Create user manual (PDF or wiki)
- [ ] Create admin guide for system configuration
- [ ] Document all environment variables
- [ ] Create deployment guide for production
- [ ] Update seed script with complete demo data for all modules
- [ ] Create video tutorials for key workflows
- [ ] Prepare presentation for Bora Bey and stakeholders

#### Acceptance Criteria
- WHEN new user reads manual, THEN can use all features without additional help
- WHEN admin deploys to production, THEN deployment guide sufficient
- WHEN presenting to stakeholders, THEN demo covers all 14 modules

---

## Phase 4: Production Hardening (Optional)

### Task 4.1: Performance Optimization
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Implement Redis caching for dashboard endpoints
- [ ] Add database query optimization (EXPLAIN ANALYZE slow queries)
- [ ] Implement connection pooling with PgBouncer
- [ ] Add lazy loading for large lists (infinite scroll)
- [ ] Optimize frontend bundle size (code splitting)
- [ ] Implement CDN for static assets

#### Acceptance Criteria
- WHEN dashboard loads, THEN response time < 300ms (cached)
- WHEN querying large data sets, THEN pagination works smoothly
- WHEN measuring bundle size, THEN < 500KB initial load

---

### Task 4.2: Advanced Audit Trail
**Status:** pending  
**Priority:** low  
**Estimated Effort:** 10 hours

#### Subtasks
- [ ] Create _history tables for all core entities
- [ ] Implement database triggers to populate history tables
- [ ] Create audit log viewer UI
- [ ] Implement diff view (show before/after values)
- [ ] Add audit log export functionality

#### Acceptance Criteria
- WHEN entity updated, THEN full history preserved in _history table
- WHEN viewing audit log, THEN see all changes with before/after values
- WHEN exporting audit log, THEN CSV includes all fields

---

### Task 4.3: MinIO/S3 File Storage Migration
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 6 hours

#### Subtasks
- [ ] Set up MinIO in Docker Compose (or AWS S3 credentials)
- [ ] Create storage abstraction layer (local vs. S3)
- [ ] Migrate file upload logic to use S3 SDK
- [ ] Implement pre-signed URLs for downloads
- [ ] Migrate existing files from local disk to S3

#### Acceptance Criteria
- WHEN uploading file, THEN stored in S3/MinIO
- WHEN downloading file, THEN pre-signed URL generated
- WHEN switching storage backend, THEN no code changes required (config only)

---

### Task 4.4: Kubernetes Deployment
**Status:** pending  
**Priority:** low  
**Estimated Effort:** 12 hours

#### Subtasks
- [ ] Create Kubernetes manifests (deployments, services, ingress)
- [ ] Configure Helm chart for easy deployment
- [ ] Set up horizontal pod autoscaling
- [ ] Configure persistent volumes for PostgreSQL
- [ ] Set up Ingress with SSL/TLS
- [ ] Deploy to test cluster and validate

#### Acceptance Criteria
- WHEN deploying to K8s, THEN all services running and accessible
- WHEN load increases, THEN pods auto-scale
- WHEN pod crashes, THEN automatically restarted

---

### Task 4.5: Monitoring & Logging
**Status:** pending  
**Priority:** medium  
**Estimated Effort:** 8 hours

#### Subtasks
- [ ] Set up Prometheus for metrics collection
- [ ] Configure Grafana dashboards
- [ ] Implement structured logging in backend
- [ ] Set up ELK stack or Loki for log aggregation
- [ ] Create alerts for critical errors
- [ ] Monitor database performance metrics

#### Acceptance Criteria
- WHEN system error occurs, THEN alert triggered
- WHEN viewing Grafana, THEN see API latency, error rate, database stats
- WHEN debugging issue, THEN logs searchable and structured

---

**Total Estimated Effort:**
- Phase 1: ~90 hours (2-3 weeks full-time)
- Phase 2: ~64 hours (1.5-2 weeks full-time)
- Phase 3: ~98 hours (2.5-3 weeks full-time)
- Phase 4: ~44 hours (1 week full-time)

**Grand Total: ~296 hours (7-9 weeks full-time development)**

---

**Next Steps:**
1. Review tasks with Bora Bey and prioritize
2. Begin Phase 1 implementation
3. Set up CI/CD pipeline (optional: GitHub Actions for automated testing)
4. Schedule regular demos/reviews after each phase

