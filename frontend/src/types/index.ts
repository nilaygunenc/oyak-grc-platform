// ===========================
// API & Auth Types
// ===========================
export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  role: string
  username: string
}

export interface AuthUser {
  id: number
  username: string
  email: string
  full_name: string | null
  role: UserRole
  is_active: boolean
}

export type UserRole = 'admin' | 'grc_manager' | 'auditor' | 'risk_owner' | 'viewer'

// ===========================
// Risk Types
// ===========================
export type RiskLevel = 'critical' | 'high' | 'medium' | 'low'
export type RiskStatus = 'open' | 'mitigating' | 'accepted' | 'closed'

export interface Risk {
  id: number
  title: string
  description: string | null
  threat: string | null
  vulnerability: string | null
  impact: number
  likelihood: number
  risk_score: number
  risk_level: RiskLevel
  status: RiskStatus
  owner: UserBrief | null
  created_at: string
  updated_at: string
}

export interface RiskDetail extends Risk {
  regulations: RegulationBrief[]
  policies: PolicyBrief[]
  assets: AssetBrief[]
}

export interface RiskCreate {
  title: string
  description?: string
  threat?: string
  vulnerability?: string
  impact: number
  likelihood: number
  status?: RiskStatus
  owner_id?: number
}

// ===========================
// Regulation Types
// ===========================
export type ComplianceStatus = 'compliant' | 'partially_compliant' | 'non_compliant'

export interface Regulation {
  id: number
  framework_name: string
  article_number: string
  title: string
  description: string | null
  compliance_status: ComplianceStatus
  created_at: string
  updated_at: string
}

// ===========================
// Policy Types
// ===========================
export type PolicyStatus = 'draft' | 'pending_approval' | 'approved' | 'archived'

export interface Policy {
  id: number
  title: string
  description?: string | null
  version: string
  status: PolicyStatus
  policy_owner_id?: number | null
  effective_date?: string | null
  review_date?: string | null
  parent_policy_id?: number | null
 
  // --- Yeni QDMS / Doküman alanları (tablodaki sırayla) ---
  no?: string | null
  unit?: string | null
  document_type?: string | null
  qdms_code?: string | null
  document_name?: string | null
  qdms_owner?: string | null
  qdms_document?: string | null
  publish_rev_date?: string | null
  distribution?: string | null
 
  created_at?: string
  updated_at?: string
}

// ===========================
// Finding Types
// ===========================
export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low'
export type FindingStatus = 'open' | 'in_progress' | 'closed'
export type AuditType = 'internal' | 'external'

export interface Finding {
  id: number
  audit_type: AuditType
  title: string
  description: string | null
  severity: FindingSeverity
  status: FindingStatus
  responsible_user_id: number | null
  closure_deadline: string | null
  closure_date: string | null
  closure_evidence: string | null
  created_at: string
  updated_at: string
}

export interface FindingCreate {
  audit_type: AuditType
  title: string
  description?: string
  severity: FindingSeverity
  status?: FindingStatus
  responsible_user_id?: number
  closure_deadline?: string
  closure_date?: string
  closure_evidence?: string
}

// ===========================
// Brief/Summary types (for mappings)
// ===========================
export interface UserBrief {
  id: number
  username: string
  full_name: string | null
}

export interface RegulationBrief {
  id: number
  framework_name: string
  article_number: string
  title: string
  compliance_status: string
}

export interface PolicyBrief {
  id: number
  title: string
  version: string
  status: string
}

export interface AssetBrief {
  id: number
  name: string
  asset_type: string
  criticality: string
}

// ===========================
// Dashboard Types
// ===========================
export interface DashboardSummary {
  total_risks: number
  critical_risks: number
  high_risks: number
  open_findings: number
  overdue_actions: number
  overall_compliance_percentage: number
}

export interface HeatmapCell {
  impact: number
  likelihood: number
  count: number
  risk_level: RiskLevel
}

export interface HeatmapData {
  cells: HeatmapCell[]
  total_risks: number
}

export interface ComplianceChartData {
  frameworks: {
    framework_name: string
    compliance_percentage: number
    compliant: number
    total: number
  }[]
}

export interface ActionSummary {
  total_open: number
  overdue: number
  due_this_week: number
  completed_this_month: number
}

export interface TopRiskItem {
  id: number
  title: string
  risk_score: number
  risk_level: RiskLevel
  status: RiskStatus
  owner_name: string | null
}

export interface ComplianceGapItem {
  framework_name: string
  article_number: string
  title: string
  gap_description: string | null
  mitigation_action: string | null
}

// ===========================
// API Response Types
// ===========================
export interface PaginatedResponse<T> {
  total: number
  items: T[]
}

// ===========================
// Asset Types
// ===========================
export type AssetType = 'server' | 'scada' | 'software' | 'network_device' | 'data' | 'workstation' | 'mobile' | 'cloud' | 'other'
export type AssetCriticality = 'critical' | 'high' | 'medium' | 'low'

export interface Asset {
  id: number
  asset_type: AssetType
  name: string
  description: string | null
  location: string | null
  criticality: AssetCriticality
  owner: UserBrief | null
  created_at: string
  updated_at: string
}

export interface AssetDetail extends Asset {
  risks: Array<{ id: number; title: string; risk_score: number; risk_level: string; status: string }>
}

export interface AssetSummary {
  total: number
  critical_count: number
  high_count: number
  medium_count: number
  low_count: number
  by_type: Record<string, number>
}

// ===========================
// Backup Types
// ===========================
export type BackupType = 'Azure Backup' | 'Veeam Backup' | 'Acronis Backup' | 'Commvault' | 'Veritas NetBackup' | 'Diğer'
export type BackupFrequency = 'Günlük' | 'Haftalık' | 'Aylık' | 'Saatlik' | 'Gerçek Zamanlı'
export type ClassificationName = 'Düşük' | 'Orta' | 'Yüksek' | 'Çok Yüksek'
export type BackupLogStatus = 'Başarılı' | 'Başarısız' | 'Atlandı' | 'Devam Ediyor'

export interface BackupLog {
  id: number
  backup_id: number
  operation_date: string
  status: BackupLogStatus
  technician_name: string | null
  notes: string | null
  created_at: string
}

export interface Backup {
  id: number
  classification_code: number
  classification_name: string
  server_name: string
  ip_address: string | null
  backup_type: string
  backup_target_server: string | null
  retention_period_days: number | null
  frequency: string
  location: string | null
  responsible_person: string | null
  description: string | null
  created_at: string
  updated_at: string
  // Son log bilgisi — API /logs endpoint'inden ayrıca çekilir
  last_log?: BackupLog | null
}

export interface BackupCreate {
  classification_code: number
  classification_name: ClassificationName
  server_name: string
  ip_address?: string | null
  backup_type: BackupType
  backup_target_server?: string | null
  retention_period_days?: number | null
  frequency: BackupFrequency
  location?: string | null
  responsible_person?: string | null
  description?: string | null
}

// ===========================
// VM Types
// ===========================
export type VMStatus = 'Çalışıyor' | 'Kapalı' | 'Bakımda' | 'Hata'
export type VMRiskLevel = 'Düşük' | 'Orta' | 'Yüksek' | 'Kritik'

export interface VirtualMachine {
  id: number
  vm_name: string
  server_name: string
  operating_system: string
  cpu_info: string | null
  ram_info: string | null
  ip_address: string | null
  last_update_date: string | null
  last_backup_date: string | null
  status: VMStatus
  risk_level: VMRiskLevel
  description: string | null
  created_at: string
  updated_at: string
}

export interface VMCreate {
  vm_name: string
  server_name: string
  operating_system: string
  cpu_info?: string | null
  ram_info?: string | null
  ip_address?: string | null
  last_update_date?: string | null
  last_backup_date?: string | null
  status?: VMStatus
  risk_level?: VMRiskLevel
  description?: string | null
}

export interface VMSummary {
  total_vms: number
  running_vms: number
  stopped_vms: number
  maintenance_vms: number
  critical_risk_vms: number
  high_risk_vms: number
}

// ===========================
// Organizational Context Types
// ===========================
export type ImpactLevel = 'low' | 'medium' | 'high' | 'critical'
export type IssueStatus = 'active' | 'resolved' | 'monitoring'
export type StakeholderCategory = 'customers' | 'employees' | 'suppliers' | 'regulators' | 'shareholders' | 'partners'
export type InfluenceLevel = 'low' | 'medium' | 'high'

export interface InternalIssue {
  id: number
  title: string
  description: string | null
  category: string
  impact_level: ImpactLevel
  status: IssueStatus
  created_at: string
  updated_at: string
}

export interface ExternalIssue {
  id: number
  title: string
  description: string | null
  category: string
  impact_level: ImpactLevel
  status: IssueStatus
  created_at: string
  updated_at: string
}

export interface Stakeholder {
  id: number
  name: string
  category: StakeholderCategory
  requirements: string | null
  expectations: string | null
  influence_level: InfluenceLevel
  contact_info: string | null
  created_at: string
  updated_at: string
}

export interface ISMSScope {
  id: number
  scope_statement: string
  included_locations: string | null
  included_departments: string | null
  included_processes: string | null
  excluded_areas: string | null
  exclusion_justification: string | null
  boundaries: string | null
  is_active: boolean
  effective_date: string | null
  created_at: string
  updated_at: string
}

// ===========================
// ISMS Program Types
// ===========================
export type AuditProgramStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled'
export type AuditPlanStatus = 'planned' | 'in_progress' | 'completed' | 'postponed'
export type AuditType = 'internal' | 'external' | 'certification'

export interface AuditProgram {
  id: number
  title: string
  description: string | null
  audit_year: number
  frequency: string
  scope: string | null
  status: AuditProgramStatus
  created_at: string
  updated_at: string
}

export interface AuditPlan {
  id: number
  program_id: number
  audit_area: string
  audit_type: AuditType
  planned_date: string | null
  actual_date: string | null
  lead_auditor_id: number | null
  team_members: string | null
  status: AuditPlanStatus
  findings_count: number
  report_url: string | null
  created_at: string
  updated_at: string
}

export type SoACategory = 'organizational' | 'people' | 'physical' | 'technological'
export type ImplementationStatus = 'fully_implemented' | 'partially_implemented' | 'not_implemented' | 'not_applicable'

export interface StatementOfApplicability {
  id: number
  control_id: string
  control_title: string
  control_description: string | null
  category: SoACategory
  is_applicable: boolean
  implementation_status: ImplementationStatus
  justification: string | null
  implementation_details: string | null
  responsible_person_id: number | null
  last_review_date: string | null
  created_at: string
  updated_at: string
}

export interface SoASummary {
  total_controls: number
  applicable_controls: number
  not_applicable_controls: number
  fully_implemented: number
  partially_implemented: number
  not_implemented: number
  implementation_percentage: number
}

// ===========================
// Objectives & KPIs Types
// ===========================
export type ObjectiveCategory = 'strategic' | 'operational' | 'compliance' | 'improvement'
export type ObjectiveStatus = 'not_started' | 'in_progress' | 'at_risk' | 'achieved' | 'cancelled'
export type KPICategory = 'security_incidents' | 'compliance' | 'availability' | 'response_time' | 'training'
export type MeasurementFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual'
export type KPIStatus = 'active' | 'at_risk' | 'achieved' | 'inactive'

export interface ISMSObjective {
  id: number
  title: string
  description: string | null
  category: ObjectiveCategory
  target_value: number | null
  current_value: number | null
  unit: string | null
  target_date: string | null
  owner_id: number | null
  status: ObjectiveStatus
  progress_percentage: number
  created_at: string
  updated_at: string
}

export interface KPI {
  id: number
  objective_id: number | null
  name: string
  description: string | null
  category: KPICategory
  measurement_unit: string
  measurement_frequency: MeasurementFrequency
  target_value: number
  current_value: number | null
  threshold_min: number | null
  threshold_max: number | null
  data_source: string | null
  responsible_person_id: number | null
  status: KPIStatus
  created_at: string
  updated_at: string
}

export interface KPIMeasurement {
  id: number
  kpi_id: number
  measurement_date: string
  value: number
  notes: string | null
  measured_by_id: number | null
  created_at: string
  updated_at: string
}

export interface KPISummary {
  total_kpis: number
  at_risk_count: number
  achieved_count: number
  average_achievement_percentage: number
}
