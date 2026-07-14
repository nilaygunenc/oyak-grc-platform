# Requirements Document

## Introduction

Bu doküman, kurumsal düzeyde GRC (Governance, Risk, Compliance) ve Siber Güvenlik süreçlerini tek merkezden yöneten full-stack bir platform için gereksinimleri tanımlar. Platform, OYAK Çimento gibi büyük sanayi kuruluşlarının Excel tabanlı, dağınık GRC süreçlerini entegre ederek, siber riskler, yasal mevzuatlar (ISO 27001, KVKK, SPK, EPDK), politikalar ve aksiyonlar arasında ilişkisel mapping sağlayan bir otomasyon yazılımıdır.

Hedef kullanıcılar: GRC departmanı yöneticileri, BT güvenlik yöneticileri, üst yönetim, denetçiler ve risk sahipleridir.

## Glossary

- **GRC_Platform**: Kurumsal GRC ve Siber Güvenlik Yönetim Platformu
- **Risk_Module**: Risk yönetimi modülü
- **Compliance_Module**: Uyum yönetimi modülü
- **Policy_Module**: Politika ve doküman yönetimi modülü
- **Audit_Module**: Denetim ve bulgu yönetimi modülü
- **Asset_Module**: Bilgi varlığı yönetimi modülü
- **IAM_Module**: Kimlik ve erişim yönetimi modülü
- **Incident_Module**: Olay ve ihlal yönetimi modülü
- **Dashboard_Module**: Dashboard ve yönetici raporları modülü
- **Governance_Module**: Kurumsal yönetişim modülü
- **Internal_Control_Module**: İç kontrol yönetimi modülü
- **Vendor_Module**: Tedarikçi güvenliği modülü
- **BCP_Module**: İş sürekliliği ve felaket kurtarma modülü
- **Training_Module**: Eğitim ve farkındalık modülü
- **Phishing_Module**: Phishing ve sosyal mühendislik testleri modülü
- **Risk_Score**: Etki × Olasılık formülü ile hesaplanan risk skoru
- **Compliance_Status**: Bir mevzuat maddesine uyum durumu (uyumlu, kısmen uyumlu, uyumsuz)
- **Finding**: Denetim sonucu tespit edilen bulgu
- **Mitigation_Action**: Risk azaltma aksiyonu
- **Asset**: Bilgi varlığı (sunucu, SCADA cihazı, yazılım vb.)
- **Regulation**: Yasal mevzuat (ISO 27001, KVKK, SPK, EPDK vb.)
- **Policy**: Kurumsal politika (Şifre Politikası, Temiz Ekran Politikası vb.)
- **User_Role**: Kullanıcı rolü (admin, GRC manager, auditor, risk owner vb.)
- **Audit_Trail**: created_by, updated_by, updated_at alanları ile değişiklik takibi

## Requirements

### Requirement 1: Dashboard ve Yönetici Raporları

**User Story:** As a GRC yöneticisi, I want to view real-time risk heatmaps and compliance percentages on a dashboard, so that I can quickly assess the organization's security posture and make informed decisions.

#### Acceptance Criteria

1. WHEN a user with dashboard access logs in, THE Dashboard_Module SHALL display a risk heatmap showing all active risks categorized by Risk_Score
2. THE Dashboard_Module SHALL calculate and display overall compliance percentage for each Regulation
3. WHEN the user selects a time period filter, THE Dashboard_Module SHALL update all visualizations to reflect data within that period
4. THE Dashboard_Module SHALL display top 5 highest risks with their current Risk_Score and mitigation status
5. THE Dashboard_Module SHALL provide exportable reports in PDF format within 5 seconds of export request


### Requirement 2: Risk Yönetimi

**User Story:** As a risk sahibi, I want to create and track risks with calculated risk scores, so that I can prioritize mitigation efforts based on impact and likelihood.

#### Acceptance Criteria

1. WHEN a user creates a new risk, THE Risk_Module SHALL accept impact value (1-5) and likelihood value (1-5) as inputs
2. THE Risk_Module SHALL calculate Risk_Score as impact × likelihood and store it as a calculated column
3. WHEN a risk's impact or likelihood is updated, THE Risk_Module SHALL recalculate Risk_Score within 100 milliseconds
4. THE Risk_Module SHALL allow mapping of risks to one or more Regulation entries
5. THE Risk_Module SHALL allow mapping of risks to one or more Policy entries
6. THE Risk_Module SHALL allow mapping of risks to one or more Asset entries
7. THE Risk_Module SHALL support assignment of Mitigation_Action items to risks
8. THE Risk_Module SHALL maintain Audit_Trail for all risk modifications

### Requirement 3: Uyum Yönetimi (Compliance)

**User Story:** As a compliance officer, I want to track compliance status against multiple regulations, so that I can ensure the organization meets legal and industry requirements.

#### Acceptance Criteria

1. THE Compliance_Module SHALL support management of multiple Regulation frameworks (ISO 27001, KVKK, SPK, EPDK)
2. WHEN a user adds a regulation article, THE Compliance_Module SHALL accept article number, description, and Compliance_Status
3. THE Compliance_Module SHALL allow mapping of Regulation articles to Risk entries
4. THE Compliance_Module SHALL allow mapping of Regulation articles to Policy entries
5. THE Compliance_Module SHALL calculate overall compliance percentage as (number of compliant articles / total articles) × 100
6. WHEN a Compliance_Status changes from non-compliant to compliant, THE Compliance_Module SHALL record the date and user in Audit_Trail
7. THE Compliance_Module SHALL support attachment of evidence documents to regulation articles with metadata stored in database


### Requirement 4: Politika ve Doküman Yönetimi

**User Story:** As a policy manager, I want to manage policy documents with version control and approval workflows, so that I can ensure all stakeholders review and approve policy changes.

#### Acceptance Criteria

1. WHEN a user creates a new Policy, THE Policy_Module SHALL accept title, description, policy owner, and effective date
2. THE Policy_Module SHALL support versioning with automatic version number increment on each update
3. WHEN a Policy is updated, THE Policy_Module SHALL create a new version and preserve all previous versions
4. THE Policy_Module SHALL support approval workflows with configurable approval chain (1-5 approvers)
5. WHEN all approvers approve a Policy, THE Policy_Module SHALL change status to "Approved" and activate it
6. THE Policy_Module SHALL allow mapping of Policy entries to Regulation articles
7. THE Policy_Module SHALL allow attachment of policy documents with file metadata in database and physical files in storage
8. THE Policy_Module SHALL maintain Audit_Trail for all policy changes including version history

### Requirement 5: Denetim ve Bulgu Yönetimi

**User Story:** As an auditor, I want to record audit findings and track their closure, so that I can ensure identified issues are resolved within deadlines.

#### Acceptance Criteria

1. WHEN an auditor creates a Finding, THE Audit_Module SHALL accept audit type (internal/external), severity, description, and closure deadline
2. THE Audit_Module SHALL allow mapping of Finding entries to Risk entries
3. THE Audit_Module SHALL support assignment of responsible users to Finding entries
4. WHEN a Finding closure deadline approaches within 7 days, THE Audit_Module SHALL send notification to responsible users
5. THE Audit_Module SHALL track Finding status (open, in-progress, closed) with status change history
6. THE Audit_Module SHALL prevent closure of a Finding without uploading closure evidence
7. THE Audit_Module SHALL maintain Audit_Trail for all finding modifications


### Requirement 6: İç Kontrol Yönetimi

**User Story:** As a control owner, I want to track continuous controls and their execution results, so that I can demonstrate control effectiveness over time.

#### Acceptance Criteria

1. WHEN a user creates a control, THE Internal_Control_Module SHALL accept control name, frequency (daily, weekly, monthly, quarterly), and responsible owner
2. THE Internal_Control_Module SHALL track control execution results with pass/fail status and execution date
3. THE Internal_Control_Module SHALL calculate control effectiveness as (successful executions / total executions) × 100 for a given period
4. WHEN a control execution fails, THE Internal_Control_Module SHALL allow creation of a related Finding entry
5. THE Internal_Control_Module SHALL send reminders to control owners 1 day before scheduled execution date
6. THE Internal_Control_Module SHALL maintain Audit_Trail for all control executions

### Requirement 7: Bilgi Varlığı Yönetimi

**User Story:** As an asset manager, I want to maintain an inventory of information assets and their risk associations, so that I can understand which assets are most critical to protect.

#### Acceptance Criteria

1. WHEN a user adds an Asset, THE Asset_Module SHALL accept asset type (server, SCADA, software, network device), name, location, and owner
2. THE Asset_Module SHALL allow mapping of Asset entries to Risk entries via many-to-many relationship
3. THE Asset_Module SHALL support classification of assets by criticality level (critical, high, medium, low)
4. THE Asset_Module SHALL display all associated risks for a selected Asset
5. THE Asset_Module SHALL support bulk import of assets from CSV files with validation
6. THE Asset_Module SHALL maintain Audit_Trail for all asset modifications


### Requirement 8: Kimlik ve Erişim Yönetimi (IAM)

**User Story:** As a system administrator, I want to manage user roles and permissions, so that I can control access to sensitive GRC data based on job responsibilities.

#### Acceptance Criteria

1. WHEN an admin creates a user account, THE IAM_Module SHALL require assignment of at least one User_Role
2. THE IAM_Module SHALL support role-based access control with predefined roles (admin, GRC manager, auditor, risk owner, viewer)
3. THE IAM_Module SHALL enforce role permissions on all module operations (create, read, update, delete)
4. WHEN a user attempts an unauthorized action, THE IAM_Module SHALL deny access and log the attempt in Audit_Trail
5. THE IAM_Module SHALL support multi-factor authentication for admin accounts
6. THE IAM_Module SHALL allow admin users to view access logs for any user within the last 90 days
7. THE IAM_Module SHALL automatically disable user accounts after 90 days of inactivity
8. THE IAM_Module SHALL maintain Audit_Trail for all user account changes

### Requirement 9: Olay ve İhlal Yönetimi

**User Story:** As a security analyst, I want to record and track security incidents in real-time, so that I can respond quickly and maintain incident history for analysis.

#### Acceptance Criteria

1. WHEN a security incident occurs, THE Incident_Module SHALL accept incident type (cyber attack, data breach, service outage), severity, and description
2. THE Incident_Module SHALL allow mapping of incident entries to affected Asset entries
3. THE Incident_Module SHALL track incident status (new, investigating, contained, resolved) with timestamp for each status change
4. WHEN an incident severity is critical, THE Incident_Module SHALL send immediate notification to all admin users
5. THE Incident_Module SHALL support assignment of response team members to incidents
6. THE Incident_Module SHALL calculate incident response time as time from creation to resolved status
7. THE Incident_Module SHALL maintain Audit_Trail for all incident updates


### Requirement 10: Kurumsal Yönetişim

**User Story:** As a governance officer, I want to manage RACI matrices and KPIs, so that I can clarify responsibilities and track strategic IT objectives.

#### Acceptance Criteria

1. WHEN a user creates a governance activity, THE Governance_Module SHALL accept activity name, associated KPI, and deadline
2. THE Governance_Module SHALL support RACI matrix definition with roles: Responsible, Accountable, Consulted, Informed
3. THE Governance_Module SHALL allow assignment of users to each RACI role for activities
4. THE Governance_Module SHALL track KPI values over time with target and actual values
5. THE Governance_Module SHALL calculate KPI achievement percentage as (actual / target) × 100
6. THE Governance_Module SHALL support linking of governance activities to IT strategy documents
7. THE Governance_Module SHALL maintain Audit_Trail for all governance changes

### Requirement 11: Tedarikçi Güvenliği

**User Story:** As a vendor risk manager, I want to assess and track third-party vendor security risks, so that I can ensure vendors meet our security requirements.

#### Acceptance Criteria

1. WHEN a user adds a vendor, THE Vendor_Module SHALL accept vendor name, service type, and contract period
2. THE Vendor_Module SHALL support security assessment questionnaires with configurable questions and scoring
3. THE Vendor_Module SHALL calculate vendor risk score based on assessment responses
4. WHEN a vendor risk score exceeds a defined threshold, THE Vendor_Module SHALL create a Risk entry automatically
5. THE Vendor_Module SHALL track vendor assessment status (not started, in progress, completed, expired)
6. THE Vendor_Module SHALL send re-assessment reminders 30 days before assessment expiry
7. THE Vendor_Module SHALL maintain Audit_Trail for all vendor assessments


### Requirement 12: İş Sürekliliği ve Felaket Kurtarma

**User Story:** As a business continuity manager, I want to maintain BCP and disaster recovery plans, so that I can ensure critical operations continue during disruptions.

#### Acceptance Criteria

1. WHEN a user creates a BCP plan, THE BCP_Module SHALL accept plan name, scope, recovery time objective (RTO), and recovery point objective (RPO)
2. THE BCP_Module SHALL support definition of critical business processes with priority levels
3. THE BCP_Module SHALL allow linking of critical processes to Asset entries
4. THE BCP_Module SHALL track BCP testing schedule and test results
5. WHEN a BCP test date approaches within 14 days, THE BCP_Module SHALL send notification to plan owner
6. THE BCP_Module SHALL support versioning of BCP plans similar to Policy_Module versioning
7. THE BCP_Module SHALL maintain Audit_Trail for all BCP plan changes

### Requirement 13: Eğitim ve Farkındalık

**User Story:** As a training coordinator, I want to track employee security training completion and certifications, so that I can ensure compliance with training requirements.

#### Acceptance Criteria

1. WHEN a user creates a training program, THE Training_Module SHALL accept training title, type (online, classroom, certification), and validity period
2. THE Training_Module SHALL track employee enrollment and completion status for each training
3. THE Training_Module SHALL calculate organization-wide training completion rate as (completed enrollments / total enrollments) × 100
4. WHEN an employee completes a training, THE Training_Module SHALL record completion date and issue a certificate
5. WHEN a training certification expires within 30 days, THE Training_Module SHALL send renewal notification to the employee
6. THE Training_Module SHALL support quiz results tracking with pass/fail criteria
7. THE Training_Module SHALL maintain Audit_Trail for training enrollments and completions


### Requirement 14: Phishing ve Sosyal Mühendislik Testleri

**User Story:** As a security awareness officer, I want to conduct phishing simulation campaigns, so that I can identify vulnerable employees and improve security awareness.

#### Acceptance Criteria

1. WHEN a user creates a phishing campaign, THE Phishing_Module SHALL accept campaign name, target employee group, and scheduled send date
2. THE Phishing_Module SHALL track individual employee responses: clicked link, submitted credentials, reported phishing
3. THE Phishing_Module SHALL calculate per-employee vulnerability score based on test history across multiple campaigns
4. THE Phishing_Module SHALL calculate campaign click-through rate as (employees who clicked / total targeted employees) × 100
5. WHEN an employee submits credentials in a phishing test, THE Phishing_Module SHALL record the event and automatically enroll the employee in a remediation training via Training_Module
6. THE Phishing_Module SHALL generate anonymized campaign summary reports for management viewing
7. THE Phishing_Module SHALL maintain Audit_Trail for all campaign activities while protecting individual test result privacy from non-admin users

### Requirement 15: Cross-Module İlişkisel Mapping

**User Story:** As a GRC manager, I want to maintain and visualize relationships between risks, regulations, policies, assets, and audit findings, so that I can understand the full impact chain of any security issue.

#### Acceptance Criteria

1. THE GRC_Platform SHALL support many-to-many mapping between Risk and Regulation via a dedicated relationship table
2. THE GRC_Platform SHALL support many-to-many mapping between Risk and Policy via a dedicated relationship table
3. THE GRC_Platform SHALL support many-to-many mapping between Risk and Asset via a dedicated relationship table
4. THE GRC_Platform SHALL support many-to-many mapping between Policy and Regulation via a dedicated relationship table
5. THE GRC_Platform SHALL support many-to-many mapping between Finding and Risk via a dedicated relationship table
6. THE GRC_Platform SHALL support many-to-many mapping between Mitigation_Action and Risk via a dedicated relationship table
7. WHEN a user views a Risk entry, THE GRC_Platform SHALL display all linked Regulation, Policy, Asset, Finding, and Mitigation_Action entries
8. THE GRC_Platform SHALL maintain referential integrity for all cross-module relationships


### Requirement 16: Audit Trail ve Veri Bütünlüğü

**User Story:** As a system auditor, I want every data change to be traceable, so that I can investigate who changed what and when for compliance and forensic purposes.

#### Acceptance Criteria

1. THE GRC_Platform SHALL store created_by, created_at, updated_by, and updated_at fields for all records in all modules
2. WHEN any record is modified, THE GRC_Platform SHALL record the modifying user and timestamp before applying the change
3. THE GRC_Platform SHALL retain Audit_Trail records for a minimum of 365 days
4. WHEN an authorized user queries the audit log, THE GRC_Platform SHALL return results within 2 seconds for date ranges up to 90 days
5. THE GRC_Platform SHALL prevent modification or deletion of Audit_Trail records by any user including admin

### Requirement 17: Dosya ve Doküman Yönetimi

**User Story:** As a user, I want to attach supporting documents to records, so that I can maintain evidence and supporting documentation within the platform.

#### Acceptance Criteria

1. WHEN a user uploads a file, THE GRC_Platform SHALL store file metadata (name, size, upload date, uploader, linked record) in the database
2. THE GRC_Platform SHALL store physical files in a configurable storage backend (local disk or S3-compatible storage)
3. THE GRC_Platform SHALL accept file uploads with maximum size of 50 MB per file
4. THE GRC_Platform SHALL accept file formats including PDF, DOCX, XLSX, PNG, JPG
5. IF a file upload exceeds size limit or contains unsupported format, THEN THE GRC_Platform SHALL reject the upload and return a descriptive error message
6. THE GRC_Platform SHALL generate a unique access URL for each uploaded file

### Requirement 18: API ve Entegrasyon

**User Story:** As a developer, I want a RESTful API for all platform functions, so that I can integrate the GRC platform with other enterprise systems.

#### Acceptance Criteria

1. THE GRC_Platform SHALL expose RESTful API endpoints for all CRUD operations in all 14 modules
2. THE GRC_Platform SHALL require Bearer token authentication for all API endpoints
3. WHEN an API request is made with an invalid or expired token, THE GRC_Platform SHALL return HTTP 401 status code
4. THE GRC_Platform SHALL enforce role-based permissions on all API endpoints consistent with IAM_Module rules
5. THE GRC_Platform SHALL provide OpenAPI 3.0 specification documentation for all endpoints
6. THE GRC_Platform SHALL respond to API requests within 500 milliseconds for single-record operations under normal load

