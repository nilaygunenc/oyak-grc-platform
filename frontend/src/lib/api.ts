import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

// Axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor: attach access token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor: handle 401 by refreshing token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (!refreshToken) {
          throw new Error('No refresh token')
        }

        const res = await axios.post(`${API_URL}/auth/refresh`, {
          refresh_token: refreshToken,
        })

        const { access_token, refresh_token } = res.data
        localStorage.setItem('access_token', access_token)
        localStorage.setItem('refresh_token', refresh_token)

        originalRequest.headers.Authorization = `Bearer ${access_token}`
        return api(originalRequest)
      } catch {
        // Refresh failed — clear tokens and redirect to login
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

export default api

// ===========================
// Auth API
// ===========================
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
}

// ===========================
// Dashboard API
// ===========================
export const dashboardApi = {
  getSummary: () => api.get('/dashboard/summary'),
  getHeatmap: () => api.get('/dashboard/risk-heatmap'),
  getCompliance: () => api.get('/dashboard/compliance'),
  getOpenActions: () => api.get('/dashboard/open-actions'),
  getTopRisks: (limit?: number) => api.get('/dashboard/top-risks', { params: { limit } }),
  getComplianceGaps: () => api.get('/dashboard/compliance-gaps'),
  getNistSummary: () => api.get('/dashboard/nist-summary'),
}

// ===========================
// Risk API
// ===========================
export const riskApi = {
  list: (params?: { risk_level?: string; status?: string; skip?: number; limit?: number }) =>
    api.get('/risks', { params }),
  get: (id: number) => api.get(`/risks/${id}`),
  create: (data: object) => api.post('/risks', data),
  update: (id: number, data: object) => api.put(`/risks/${id}`, data),
  archive: (id: number) => api.delete(`/risks/${id}`),
  addRegulation: (riskId: number, regulationId: number) =>
    api.post(`/risks/${riskId}/regulations/${regulationId}`),
  removeRegulation: (riskId: number, regulationId: number) =>
    api.delete(`/risks/${riskId}/regulations/${regulationId}`),
  addPolicy: (riskId: number, policyId: number) =>
    api.post(`/risks/${riskId}/policies/${policyId}`),
  addAsset: (riskId: number, assetId: number) =>
    api.post(`/risks/${riskId}/assets/${assetId}`),
}

// ===========================
// Compliance API
// ===========================
export const complianceApi = {
  list: (params?: { framework?: string; compliance_status?: string }) =>
    api.get('/regulations', { params }),
  get: (id: number) => api.get(`/regulations/${id}`),
  create: (data: object) => api.post('/regulations', data),
  update: (id: number, data: object) => api.put(`/regulations/${id}`, data),
  getSummary: () => api.get('/regulations/summary'),
}

// ===========================
// User API
// ===========================
export const userApi = {
  list: (params?: { role?: string }) => api.get('/users', { params }),
  get: (id: number) => api.get(`/users/${id}`),
  create: (data: object) => api.post('/users', data),
  update: (id: number, data: object) => api.put(`/users/${id}`, data),
  updateRole: (id: number, role: string) => api.put(`/users/${id}/role`, { role }),
  deactivate: (id: number) => api.delete(`/users/${id}`),
}

// ===========================
// Security Exceptions API
// ===========================
export const securityExceptionApi = {
  list: (params?: { status?: string; risk_level?: string; search?: string }) =>
    api.get('/security-exceptions', { params }),
  get: (id: number) => api.get(`/security-exceptions/${id}`),
  create: (data: object) => api.post('/security-exceptions', data),
  update: (id: number, data: object) => api.put(`/security-exceptions/${id}`, data),
  approve: (id: number, notes?: string) => api.post(`/security-exceptions/${id}/approve`, { notes }),
  reject: (id: number, notes?: string) => api.post(`/security-exceptions/${id}/reject`, { notes }),
  delete: (id: number) => api.delete(`/security-exceptions/${id}`),
  getSummary: () => api.get('/security-exceptions/summary'),
}

// ===========================
// Backup API
// ===========================
export const backupApi = {
  list: (params?: { status?: string; skip?: number; limit?: number }) =>
    api.get('/backups', { params }),
  get: (id: number) => api.get(`/backups/${id}`),
  create: (data: object) => api.post('/backups', data),
  update: (id: number, data: object) => api.put(`/backups/${id}`, data),
  delete: (id: number) => api.delete(`/backups/${id}`),
  // Excel
  exportExcel: () =>
    api.get('/backups/export', { responseType: 'blob' }),
  importExcel: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/backups/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  // Log geçmişi
  getLogs: (backupId: number, params?: { limit?: number }) =>
    api.get(`/backups/${backupId}/logs`, { params }),
  createLog: (backupId: number, data: { operation_date?: string; status: string; notes?: string }) =>
    api.post(`/backups/${backupId}/logs`, data),
  getStats: () => api.get('/backups/stats'),
}

// ===========================
// Asset API
// ===========================
export const assetApi = {
  list: (params?: { asset_type?: string; criticality?: string; search?: string; skip?: number; limit?: number }) =>
    api.get('/assets', { params }),
  get: (id: number) => api.get(`/assets/${id}`),
  create: (data: object) => api.post('/assets', data),
  update: (id: number, data: object) => api.put(`/assets/${id}`, data),
  delete: (id: number) => api.delete(`/assets/${id}`),
  getSummary: () => api.get('/assets/summary'),
}

// ===========================
// VM API
// ===========================
export const vmApi = {
  list: (params?: { status?: string; risk_level?: string; skip?: number; limit?: number }) =>
    api.get('/vms', { params }),
  get: (id: number) => api.get(`/vms/${id}`),
  create: (data: object) => api.post('/vms', data),
  update: (id: number, data: object) => api.put(`/vms/${id}`, data),
  delete: (id: number) => api.delete(`/vms/${id}`),
  getSummary: () => api.get('/vms/summary'),
}

// ===========================
// Policy API
// ===========================
export const policyApi = {
  list: (params?: { status?: string; skip?: number; limit?: number }) =>
    api.get('/policies/', { params }),
  get: (id: number) => api.get(`/policies/${id}`),
  create: (data: object) => api.post('/policies/', data),
  update: (id: number, data: object) => api.put(`/policies/${id}`, data),
  delete: (id: number) => api.delete(`/policies/${id}`),
  // Onay İş Akışı
  submitForApproval: (id: number) => api.post(`/policies/${id}/submit`),
  approve: (id: number, notes?: string) => api.post(`/policies/${id}/approve`, { notes }),
  reject: (id: number, reason: string, notes?: string) => api.post(`/policies/${id}/reject`, { reason, notes }),
  archive: (id: number) => api.post(`/policies/${id}/archive`),
}

// ===========================
// Finding API
// ===========================
export const findingApi = {
  list: (params?: { severity?: string; status?: string; audit_type?: string; search?: string; columns?: string; skip?: number; limit?: number }) =>
    api.get('/findings/', { params }),
  get: (id: number) => api.get(`/findings/${id}`),
  create: (data: object) => api.post('/findings/', data),
  update: (id: number, data: object) => api.put(`/findings/${id}`, data),
  delete: (id: number) => api.delete(`/findings/${id}`),
}

// ===========================
// Organizational Context API
// ===========================
export const organizationalContextApi = {
  listInternalIssues: (params?: { category?: string }) =>
    api.get('/organizational-context/internal-issues', { params }),
  listExternalIssues: (params?: { category?: string }) =>
    api.get('/organizational-context/external-issues', { params }),
  listStakeholders: (params?: { category?: string }) =>
    api.get('/organizational-context/stakeholders', { params }),
  getISMSScope: () => api.get('/organizational-context/isms-scope'),
  createInternalIssue: (data: object) => api.post('/organizational-context/internal-issues', data),
  createExternalIssue: (data: object) => api.post('/organizational-context/external-issues', data),
  createStakeholder: (data: object) => api.post('/organizational-context/stakeholders', data),
}

// ===========================
// ISMS Program API
// ===========================
export const ismsApi = {
  listAuditPrograms: (params?: { audit_year?: number }) =>
    api.get('/isms/audit-programs', { params }),
  listAuditPlans: (params?: { program_id?: number; status?: string }) =>
    api.get('/isms/audit-plans', { params }),
  listSoA: (params?: { category?: string; implementation_status?: string; is_applicable?: boolean }) =>
    api.get('/isms/soa', { params }),
  getSoASummary: () => api.get('/isms/soa/summary'),
  createAuditProgram: (data: object) => api.post('/isms/audit-programs', data),
  createAuditPlan: (data: object) => api.post('/isms/audit-plans', data),
  updateAuditPlan: (id: number, data: object) => api.put(`/isms/audit-plans/${id}`, data),
  updateSoAControl: (controlId: string, data: object) => api.put(`/isms/soa/${controlId}`, data),
}

// ===========================
// Objectives & KPIs API
// ===========================
export const objectivesApi = {
  list: (params?: { category?: string; status?: string }) =>
    api.get('/objectives', { params }),
  get: (id: number) => api.get(`/objectives/${id}`),
  create: (data: object) => api.post('/objectives', data),
  update: (id: number, data: object) => api.put(`/objectives/${id}`, data),
  listKPIs: (params?: { category?: string; status?: string }) =>
    api.get('/objectives/kpis/all', { params }),
  getKPI: (id: number) => api.get(`/objectives/kpis/${id}`),
  createKPI: (data: object) => api.post('/objectives/kpis', data),
  updateKPI: (id: number, data: object) => api.put(`/objectives/kpis/${id}`, data),
  addKPIMeasurement: (kpiId: number, data: object) =>
    api.post(`/objectives/kpis/${kpiId}/measurements`, data),
  getKPIMeasurements: (kpiId: number) => api.get(`/objectives/kpis/${kpiId}/measurements`),
  getKPISummary: () => api.get('/objectives/kpis/summary/dashboard'),
}
