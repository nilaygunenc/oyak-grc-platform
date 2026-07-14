'use client'

import { useState } from 'react'
import { Grid, Typography, Box, Card, CardContent, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, CircularProgress as MuiCircularProgress, Dialog, DialogTitle, DialogContent, IconButton, Tooltip } from '@mui/material'
import {
  CheckCircle, ArrowForward, ArrowDownward, Close as CloseIcon, InfoOutlined, WarningAmber,
} from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts'
import { dashboardApi, backupApi } from '@/lib/api'
import { DashboardSummary, ComplianceChartData, TopRiskItem, ComplianceGapItem } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'

// Circular gauge component
function CircularGauge({ value, size = 80, label, sublabel, status }: { 
  value: number; 
  size?: number; 
  label: string;
  sublabel: string;
  status: 'excellent' | 'good' | 'warning';
}) {
  const statusColors = {
    excellent: '#22c55e',
    good: '#f59e0b',
    warning: '#ef4444'
  }
  
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
        <MuiCircularProgress
          variant="determinate"
          value={100}
          size={size}
          thickness={4}
          sx={{ color: 'rgba(255,255,255,0.06)' }}
        />
        <MuiCircularProgress
          variant="determinate"
          value={value}
          size={size}
          thickness={4}
          sx={{
            color: statusColors[status],
            position: 'absolute',
            left: 0,
            strokeLinecap: 'round',
          }}
        />
      </Box>
      <Box>
        <Typography variant="h4" fontWeight={700} color="#fff">
          {value}%
        </Typography>
        <Typography variant="body2" fontWeight={600} sx={{ color: statusColors[status], mt: 0.5 }}>
          {label}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {sublabel}
        </Typography>
      </Box>
    </Box>
  )
}

// Helper function to determine compliance status
function getComplianceStatus(percentage: number): 'excellent' | 'good' | 'warning' {
  if (percentage >= 80) return 'excellent'
  if (percentage >= 50) return 'good'
  return 'warning'
}

// NIST Functions breakdown data (calculated from regulations)
interface NistFunctionData {
  name: string
  code: string
  percentage: number
  color: string
}

function calculateNistFunctions(regulations: any[]): NistFunctionData[] {
  const nistRegs = regulations.filter(r => r.framework_name === 'NIST CSF')
  
  const functions = [
    { name: 'Identify', code: 'ID', color: '#3b82f6' },
    { name: 'Protect', code: 'PR', color: '#8b5cf6' },
    { name: 'Detect', code: 'DE', color: '#ec4899' },
    { name: 'Respond', code: 'RS', color: '#f59e0b' },
    { name: 'Recover', code: 'RC', color: '#10b981' },
  ]
  
  return functions.map(fn => {
    const fnRegs = nistRegs.filter(r => r.article_number.startsWith(fn.code))
    const compliant = fnRegs.filter(r => r.compliance_status === 'compliant').length
    const percentage = fnRegs.length > 0 ? Math.round((compliant / fnRegs.length) * 100) : 0
    return { ...fn, percentage }
  })
}

export default function DashboardPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [open7545Dialog, setOpen7545Dialog] = useState(false)
  const [openNistDialog, setOpenNistDialog] = useState(false)

  const { data: summary } = useQuery<DashboardSummary>({
    queryKey: ['dashboard-summary'],
    queryFn: () => dashboardApi.getSummary().then((r) => r.data),
  })

  const { data: compliance } = useQuery<ComplianceChartData>({
    queryKey: ['dashboard-compliance'],
    queryFn: () => dashboardApi.getCompliance().then((r) => r.data),
  })

  const { data: topRisksData, isLoading: topRisksLoading } = useQuery<{ risks: TopRiskItem[] }>({
    queryKey: ['dashboard-top-risks'],
    queryFn: () => dashboardApi.getTopRisks(5).then((r) => r.data),
  })

  const { data: gapsData, isLoading: gapsLoading } = useQuery<{ gaps: ComplianceGapItem[] }>({
    queryKey: ['dashboard-gaps'],
    queryFn: () => dashboardApi.getComplianceGaps().then((r) => r.data),
  })

  // Yedekleme başarı istatistikleri
  const { data: backupStats } = useQuery<{
    labels: string[]; data: number[]; raw_counts: Record<string,number>; total: number
  }>({
    queryKey: ['backups-stats'],
    queryFn: () => backupApi.getStats().then(r => r.data),
    staleTime: 60_000,
  })

  // NIST Baseline özeti
  const { data: nistBaseline } = useQuery<{
    total_policies: number
    nist_mapped_policies: number
    compliance_score: number
    family_breakdown: { family: string; count: number }[]
  }>({
    queryKey: ['nist-summary'],
    queryFn: () => dashboardApi.getNistSummary().then(r => r.data),
    staleTime: 60_000,
  })
  
  const iso27001Data = compliance?.frameworks.find(f => f.framework_name === 'ISO 27001')
  const kvkkData = compliance?.frameworks.find(f => f.framework_name === 'KVKK')
  const nistData = compliance?.frameworks.find(f => f.framework_name === 'NIST CSF')
  const siber7545Data = compliance?.frameworks.find(f => f.framework_name === '7545 Siber Güvenlik Kanunu')
  
  // Calculate NIST function breakdown
  const nistFunctions = nistData ? calculateNistFunctions(compliance?.frameworks.flatMap(f => []) || []) : []

  return (
    <Box sx={{ width: '100%', overflow: 'hidden' }}>
      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700} color="#fff">
          OYAK GRC Platform
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Hoş geldiniz, {user?.full_name || user?.username}
        </Typography>
      </Box>

      {/* KPI Cards - 2 columns (Total Risks & Active Policies) */}
      <Box sx={{ mb: 3 }}>
        <Grid container spacing={2}>
          {/* Total Risks */}
          <Grid item xs={12} sm={6}>
            <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 8px 24px -12px rgba(0,0,0,0.5)' }}>
              <CardContent>
                <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                  Total Risks
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2 }}>
                  <Typography variant="h3" fontWeight={700} color="#fff">
                    {summary?.total_risks ?? '—'}
                  </Typography>
                  <Chip label="↗ +3" size="small" sx={{ fontWeight: 700, fontSize: '11px', color: '#22c55e', bgcolor: 'rgba(34,197,94,0.12)' }} />
                </Box>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Box sx={{ borderLeft: '2px solid rgba(255,255,255,0.07)', pl: 1.5 }}>
                    <Typography variant="h6" fontWeight={700} color="#ef4444">{summary?.critical_risks ?? 0}</Typography>
                    <Typography variant="caption" color="text.secondary">Critical</Typography>
                  </Box>
                  <Box sx={{ borderLeft: '2px solid rgba(255,255,255,0.07)', pl: 1.5 }}>
                    <Typography variant="h6" fontWeight={700} color="#f59e0b">{summary?.high_risks ?? 0}</Typography>
                    <Typography variant="caption" color="text.secondary">High</Typography>
                  </Box>
                  <Box sx={{ borderLeft: '2px solid rgba(255,255,255,0.07)', pl: 1.5 }}>
                    <Typography variant="h6" fontWeight={700} color="text.secondary">
                      {(summary?.total_risks ?? 0) - (summary?.critical_risks ?? 0) - (summary?.high_risks ?? 0)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">Low</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Active Policies */}
          <Grid item xs={12} sm={6}>
            <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 8px 24px -12px rgba(0,0,0,0.5)' }}>
              <CardContent>
                <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                  Active Policies
                </Typography>
                <Typography variant="h3" fontWeight={700} color="#fff" sx={{ mb: 2 }}>18</Typography>
                <Typography variant="body2" fontWeight={600} sx={{ color: '#f59e0b' }}>3 Pending Review</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Compliance Overview - 4 columns */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" fontWeight={600} color="#fff" sx={{ mb: 2 }}>
          Compliance Overview
        </Typography>
        <Grid container spacing={2}>
          {/* ISO 27001 */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 8px 24px -12px rgba(0,0,0,0.5)', height: '100%' }}>
              <CardContent>
                <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                  ISO 27001 Compliance
                </Typography>
                <CircularGauge 
                  value={Math.round(iso27001Data?.compliance_percentage ?? 0)}
                  label={getComplianceStatus(iso27001Data?.compliance_percentage ?? 0) === 'excellent' ? 'Excellent' : getComplianceStatus(iso27001Data?.compliance_percentage ?? 0) === 'good' ? 'Good' : 'Warning'}
                  sublabel={`${iso27001Data?.compliant ?? 0} Controls Met`}
                  status={getComplianceStatus(iso27001Data?.compliance_percentage ?? 0)}
                />
              </CardContent>
            </Card>
          </Grid>

          {/* KVKK */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 8px 24px -12px rgba(0,0,0,0.5)', height: '100%' }}>
              <CardContent>
                <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                  KVKK Status
                </Typography>
                <CircularGauge 
                  value={Math.round(kvkkData?.compliance_percentage ?? 0)}
                  label={getComplianceStatus(kvkkData?.compliance_percentage ?? 0) === 'excellent' ? 'Excellent' : getComplianceStatus(kvkkData?.compliance_percentage ?? 0) === 'good' ? 'Good' : 'Warning'}
                  sublabel={`${kvkkData?.compliant ?? 0} Controls Met`}
                  status={getComplianceStatus(kvkkData?.compliance_percentage ?? 0)}
                />
              </CardContent>
            </Card>
          </Grid>

          {/* NIST CSF */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 8px 24px -12px rgba(0,0,0,0.5)', height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={500}>
                    NIST Cybersecurity Framework
                  </Typography>
                  <Tooltip title="Detayları görüntüle">
                    <IconButton size="small" onClick={() => setOpenNistDialog(true)} sx={{ mt: -0.5, mr: -0.5 }}>
                      <InfoOutlined sx={{ fontSize: 16, color: 'text.secondary' }} />
                    </IconButton>
                  </Tooltip>
                </Box>
                <CircularGauge 
                  value={Math.round(nistData?.compliance_percentage ?? 0)}
                  label={getComplianceStatus(nistData?.compliance_percentage ?? 0) === 'excellent' ? 'Excellent' : getComplianceStatus(nistData?.compliance_percentage ?? 0) === 'good' ? 'Good' : 'Warning'}
                  sublabel={`${nistData?.compliant ?? 0}/${nistData?.total ?? 0} Functions`}
                  status={getComplianceStatus(nistData?.compliance_percentage ?? 0)}
                />
              </CardContent>
            </Card>
          </Grid>

          {/* 7545 Siber Güvenlik Kanunu */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 8px 24px -12px rgba(0,0,0,0.5)', height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary" fontWeight={500}>
                      7545 Siber Güvenlik Kanunu
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      SGB Bildirim Yükümlülükleri
                    </Typography>
                  </Box>
                  <Tooltip title="Detayları görüntüle">
                    <IconButton size="small" onClick={() => setOpen7545Dialog(true)} sx={{ mt: -0.5, mr: -0.5 }}>
                      <InfoOutlined sx={{ fontSize: 16, color: 'text.secondary' }} />
                    </IconButton>
                  </Tooltip>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                  <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                    <MuiCircularProgress
                      variant="determinate"
                      value={100}
                      size={80}
                      thickness={4}
                      sx={{ color: 'rgba(255,255,255,0.06)' }}
                    />
                    <MuiCircularProgress
                      variant="determinate"
                      value={Math.round(siber7545Data?.compliance_percentage ?? 0)}
                      size={80}
                      thickness={4}
                      sx={{
                        color: getComplianceStatus(siber7545Data?.compliance_percentage ?? 0) === 'excellent' ? '#22c55e' : getComplianceStatus(siber7545Data?.compliance_percentage ?? 0) === 'good' ? '#f59e0b' : '#ef4444',
                        position: 'absolute',
                        left: 0,
                        strokeLinecap: 'round',
                      }}
                    />
                  </Box>
                  <Box>
                    <Typography variant="h4" fontWeight={700} color="#fff">
                      {Math.round(siber7545Data?.compliance_percentage ?? 0)}%
                    </Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ color: getComplianceStatus(siber7545Data?.compliance_percentage ?? 0) === 'excellent' ? '#22c55e' : getComplianceStatus(siber7545Data?.compliance_percentage ?? 0) === 'good' ? '#f59e0b' : '#ef4444', mt: 0.5 }}>
                      {getComplianceStatus(siber7545Data?.compliance_percentage ?? 0) === 'excellent' ? 'Excellent' : getComplianceStatus(siber7545Data?.compliance_percentage ?? 0) === 'good' ? 'Good' : 'Warning'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {siber7545Data?.compliant ?? 0}/{siber7545Data?.total ?? 0} Yükümlülük
                    </Typography>
                  </Box>
                </Box>
                <Chip
                  icon={<WarningAmber sx={{ fontSize: 14 }} />}
                  label="İkincil mevzuat 19 Mart 2026"
                  size="small"
                  sx={{
                    fontSize: '9px',
                    height: 22,
                    bgcolor: 'rgba(245,158,11,0.12)',
                    color: '#f59e0b',
                    border: '1px solid rgba(245,158,11,0.3)',
                    '& .MuiChip-icon': { fontSize: 12, color: '#f59e0b', ml: 0.5 }
                  }}
                />
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Integrated GRC Map */}
      <Card sx={{ mb: 3, background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
            <Box>
              <Typography variant="h6" fontWeight={600} color="#fff">Integrated GRC Map</Typography>
              <Typography variant="caption" color="text.secondary">The Dallandırma view</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" size="small" sx={{ borderColor: 'rgba(255,255,255,0.1)', color: 'text.secondary', fontSize: '12px', '&:hover': { borderColor: 'rgba(255,255,255,0.2)', bgcolor: 'rgba(255,255,255,0.03)' } }}>
                ↗ Explore Connections
              </Button>
              <Button variant="outlined" size="small" sx={{ borderColor: 'rgba(255,255,255,0.1)', color: 'text.secondary', fontSize: '12px', '&:hover': { borderColor: 'rgba(255,255,255,0.2)', bgcolor: 'rgba(255,255,255,0.03)' } }}>
                👤 Assign Mitigations
              </Button>
            </Box>
          </Box>

          {/* Flow Diagram */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', p: 2 }}>
            {/* ISO Standard */}
            <Card sx={{ width: 200, background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.35)', boxShadow: 'none' }}>
              <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#22c55e' }} />
                  <Typography variant="caption" fontWeight={700} sx={{ color: '#22c55e' }}>ISO 27001 Standard</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.4 }}>Madde A.12.6: Teknik Açıklıklar</Typography>
              </CardContent>
            </Card>

            <ArrowForward sx={{ color: 'text.secondary', fontSize: 18 }} />

            {/* Risk & Action Column */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75 }}>
              <Card sx={{ width: 200, background: 'rgba(239,68,68,0.09)', border: '1px solid rgba(239,68,68,0.4)', boxShadow: 'none' }}>
                <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#ef4444' }} />
                    <Typography variant="caption" fontWeight={700} sx={{ color: '#ef4444' }}>Kritik Risk: Eski Fabrika Bilgisayarları (Score: 15)</Typography>
                  </Box>
                </CardContent>
              </Card>

              <ArrowDownward sx={{ color: 'text.secondary', fontSize: 16 }} />

              {/* 7545 Kanun Referansı - YENİ */}
              <Card sx={{ width: 200, background: 'rgba(168,85,247,0.09)', border: '1px solid rgba(168,85,247,0.4)', boxShadow: 'none' }}>
                <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#a855f7' }} />
                    <Typography variant="caption" fontWeight={700} sx={{ color: '#a855f7' }}>7545 Kanun Referansı</Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.4 }}>Md.8: Güvenlik Tedbirleri</Typography>
                </CardContent>
              </Card>

              <ArrowDownward sx={{ color: 'text.secondary', fontSize: 16 }} />

              <Card sx={{ width: 200, background: 'rgba(245,158,11,0.09)', border: '1px solid rgba(245,158,11,0.4)', boxShadow: 'none' }}>
                <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#f59e0b' }} />
                    <Typography variant="caption" fontWeight={700} sx={{ color: '#f59e0b' }}>Aksiyon Planı</Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.4 }}>Windows 11 Yükseltme Projesi</Typography>
                </CardContent>
              </Card>
            </Box>

            <ArrowForward sx={{ color: 'text.secondary', fontSize: 18 }} />

            {/* Policy */}
            <Card sx={{ width: 200, background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.35)', boxShadow: 'none' }}>
              <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#3b82f6' }} />
                  <Typography variant="caption" fontWeight={700} sx={{ color: '#3b82f6' }}>Şirket Politikası</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.4 }}>Sistem Güncelleme Prosedürü v1.2</Typography>
              </CardContent>
            </Card>
          </Box>
          
          {/* Legend */}
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', px: 2, pb: 1, borderTop: '1px solid rgba(255,255,255,0.05)', pt: 2, mt: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#22c55e' }} />
              <Typography variant="caption" color="text.secondary">Standart/Düzenleme</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#ef4444' }} />
              <Typography variant="caption" color="text.secondary">Risk</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#a855f7' }} />
              <Typography variant="caption" color="text.secondary">Kanun Referansı</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#f59e0b' }} />
              <Typography variant="caption" color="text.secondary">Aksiyon</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#3b82f6' }} />
              <Typography variant="caption" color="text.secondary">Politika</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Yedekleme Başarı Grafiği */}
      {backupStats && (
        <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2, mb:3 }}>

          {/* Halka Grafik */}
          <Card sx={{ background:'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border:'1px solid rgba(255,255,255,0.07)' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} color="#fff" sx={{ mb:0.5 }}>
                Yedekleme Başarı Oranları
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Her sunucunun en güncel log durumu · Toplam {backupStats.total} sunucu
              </Typography>
              <Box sx={{ height:220, mt:1 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={backupStats.labels.map((label, i) => ({
                        name: label,
                        value: backupStats.data[i],
                        count: backupStats.raw_counts[label],
                      }))}
                      cx="50%" cy="50%"
                      innerRadius={55} outerRadius={85}
                      paddingAngle={3} dataKey="value"
                    >
                      {backupStats.labels.map((label) => (
                        <Cell key={label} fill={
                          label==='Başarılı'     ? '#22c55e' :
                          label==='Başarısız'    ? '#ef4444' :
                          label==='Atlandı'      ? '#f59e0b' :
                          label==='Devam Ediyor' ? '#3b82f6' : '#8b95a7'
                        }/>
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: number, name: string, props: any) =>
                        [`%${value}  (${props.payload.count} sunucu)`, name]
                      }
                      contentStyle={{
                        background:'#131c2e',
                        border:'1px solid rgba(255,255,255,0.1)',
                        borderRadius:8, fontSize:12,
                      }}
                    />
                    <Legend
                      iconType="circle" iconSize={10}
                      formatter={(value) => (
                        <span style={{ fontSize:12, color:'#8b95a7' }}>{value}</span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>

          {/* Özet bar'lar */}
          <Card sx={{ background:'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border:'1px solid rgba(255,255,255,0.07)' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} color="#fff" sx={{ mb:2 }}>
                Durum Özeti
              </Typography>
              <Box sx={{ display:'flex', flexDirection:'column', gap:1.5 }}>
                {backupStats.labels.map((label, i) => {
                  const color =
                    label==='Başarılı'     ? '#22c55e' :
                    label==='Başarısız'    ? '#ef4444' :
                    label==='Atlandı'      ? '#f59e0b' :
                    label==='Devam Ediyor' ? '#3b82f6' : '#8b95a7'
                  const count   = backupStats.raw_counts[label]
                  const percent = backupStats.data[i]
                  return (
                    <Box key={label}>
                      <Box sx={{ display:'flex', justifyContent:'space-between', mb:0.4 }}>
                        <Box sx={{ display:'flex', alignItems:'center', gap:1 }}>
                          <Box sx={{ width:10, height:10, borderRadius:'50%', bgcolor:color, flexShrink:0 }}/>
                          <Typography variant="body2" sx={{ fontSize:13 }}>{label}</Typography>
                        </Box>
                        <Box sx={{ display:'flex', alignItems:'center', gap:1.5 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ fontSize:12 }}>
                            {count} sunucu
                          </Typography>
                          <Typography variant="body2" fontWeight={700}
                            sx={{ fontSize:13, color, minWidth:44, textAlign:'right' }}>
                            %{percent}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ height:6, borderRadius:3, bgcolor:'rgba(255,255,255,0.07)', overflow:'hidden' }}>
                        <Box sx={{ height:'100%', width:`${percent}%`, bgcolor:color, borderRadius:3,
                          transition:'width 0.8s ease' }}/>
                      </Box>
                    </Box>
                  )
                })}
                <Box sx={{ mt:1, pt:1.5, borderTop:'1px solid rgba(255,255,255,0.08)',
                  display:'flex', justifyContent:'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Toplam Sunucu</Typography>
                  <Typography variant="caption" fontWeight={700}>{backupStats.total}</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>

        </Box>
      )}

      {/* NIST Security Baseline Uyumluluk */}
      {nistBaseline && (
        <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2, mb:3 }}>

          {/* Sol — Skor Kartı */}
          <Card sx={{ background:'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border:'1px solid rgba(255,255,255,0.07)' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} color="#fff" sx={{ mb:0.5 }}>
                NIST Security Baseline
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Politikaların NIST kontrolleriyle eşleşme oranı
              </Typography>

              {/* Halka progress */}
              <Box sx={{ display:'flex', alignItems:'center', gap:3, mt:2.5 }}>
                <Box sx={{ position:'relative', display:'inline-flex', flexShrink:0 }}>
                  <MuiCircularProgress
                    variant="determinate" value={100} size={110} thickness={5}
                    sx={{ color:'rgba(255,255,255,0.06)' }}
                  />
                  <MuiCircularProgress
                    variant="determinate"
                    value={Math.min(nistBaseline.compliance_score, 100)}
                    size={110} thickness={5}
                    sx={{
                      color: nistBaseline.compliance_score >= 80 ? '#22c55e'
                           : nistBaseline.compliance_score >= 50 ? '#f59e0b' : '#ef4444',
                      position:'absolute', left:0, strokeLinecap:'round',
                    }}
                  />
                  <Box sx={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <Typography variant="h5" fontWeight={700} color="#fff">
                      %{nistBaseline.compliance_score}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display:'flex', flexDirection:'column', gap:1 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Toplam Politika</Typography>
                    <Typography variant="h6" fontWeight={700} color="#fff">{nistBaseline.total_policies}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">NIST Eşleşmiş</Typography>
                    <Typography variant="h6" fontWeight={700} sx={{ color:'#22c55e' }}>
                      {nistBaseline.nist_mapped_policies}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Kapsam Dışı</Typography>
                    <Typography variant="h6" fontWeight={700} sx={{ color:'#ef4444' }}>
                      {nistBaseline.total_policies - nistBaseline.nist_mapped_policies}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </CardContent>
          </Card>

          {/* Sağ — Kontrol Ailesi Dağılımı */}
          <Card sx={{ background:'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border:'1px solid rgba(255,255,255,0.07)' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} color="#fff" sx={{ mb:2 }}>
                Kontrol Ailesi Dağılımı
              </Typography>

              {nistBaseline.family_breakdown.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Henüz NIST eşleştirmesi yapılmamış.
                </Typography>
              ) : (
                <Box sx={{ display:'flex', flexDirection:'column', gap:1.25 }}>
                  {nistBaseline.family_breakdown.map((item) => {
                    const maxCount = Math.max(...nistBaseline.family_breakdown.map(x => x.count))
                    const pct      = maxCount > 0 ? (item.count / maxCount) * 100 : 0
                    return (
                      <Box key={item.family}>
                        <Box sx={{ display:'flex', justifyContent:'space-between', mb:0.3 }}>
                          <Typography variant="body2" sx={{ fontSize:12 }}>{item.family}</Typography>
                          <Typography variant="body2" fontWeight={700} sx={{ fontSize:12, color:'#3b82f6' }}>
                            {item.count} politika
                          </Typography>
                        </Box>
                        <Box sx={{ height:5, borderRadius:3, bgcolor:'rgba(255,255,255,0.07)', overflow:'hidden' }}>
                          <Box sx={{ height:'100%', width:`${pct}%`, bgcolor:'#3b82f6', borderRadius:3, transition:'width 0.6s ease' }}/>
                        </Box>
                      </Box>
                    )
                  })}
                </Box>
              )}
            </CardContent>
          </Card>

        </Box>
      )}

      {/* Tables Grid */}
      <Box>
        <Grid container spacing={2} sx={{ m: 0, width: 'auto' }}>
          {/* Highest Priority Risks */}
          <Grid item xs={12} lg={7} sx={{ pl: 0 }}>
          <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} color="#fff" sx={{ mb: 2 }}>
                Highest Priority Risks
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600 }}>ID</TableCell>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600 }}>Risk Title</TableCell>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600 }}>Score</TableCell>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600 }}>Status</TableCell>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600 }}>Assigned To</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {topRisksLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4 }}>Yükleniyor...</TableCell>
                      </TableRow>
                    ) : topRisksData?.risks.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4 }}>Risk bulunamadı</TableCell>
                      </TableRow>
                    ) : (
                      topRisksData?.risks.map((risk) => (
                        <TableRow 
                          key={risk.id} 
                          hover
                          sx={{ cursor: 'pointer', '& td': { borderColor: 'rgba(255,255,255,0.05)' } }}
                          onClick={() => router.push(`/risks/${risk.id}`)}
                        >
                          <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>R-{String(risk.id).padStart(2, '0')}</TableCell>
                          <TableCell>{risk.title}</TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700} sx={{ color: risk.risk_level === 'critical' ? '#ef4444' : '#f59e0b' }}>
                              {risk.risk_score}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip 
                              label={risk.risk_level.toUpperCase()} 
                              size="small"
                              sx={{
                                bgcolor: risk.risk_level === 'critical' ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)',
                                color: risk.risk_level === 'critical' ? '#ef4444' : '#f59e0b',
                                fontWeight: 700,
                                fontSize: '11px'
                              }}
                            />
                          </TableCell>
                          <TableCell>{risk.owner_name || '—'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Compliance Gaps */}
        <Grid item xs={12} lg={5}>
          <Card sx={{ background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} color="#fff" sx={{ mb: 2 }}>
                Compliance Gaps
              </Typography>
              <TableContainer sx={{ maxHeight: 350 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600, bgcolor: 'transparent' }}>Standard</TableCell>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600, bgcolor: 'transparent' }}>Clause</TableCell>
                      <TableCell sx={{ fontSize: '11px', textTransform: 'uppercase', color: 'text.secondary', fontWeight: 600, bgcolor: 'transparent' }}>Gap Description</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {gapsLoading ? (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 4 }}>Yükleniyor...</TableCell>
                      </TableRow>
                    ) : gapsData?.gaps.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                          <CheckCircle sx={{ color: '#22c55e', fontSize: 40, mb: 1 }} />
                          <Typography color="#22c55e" fontWeight={600}>
                            Tüm kontroller uyumlu!
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      gapsData?.gaps.map((gap, idx) => (
                        <TableRow key={idx} hover sx={{ '& td': { borderColor: 'rgba(255,255,255,0.05)' } }}>
                          <TableCell>{gap.framework_name}</TableCell>
                          <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{gap.article_number}</TableCell>
                          <TableCell>
                            <Typography variant="body2" noWrap>
                              {gap.title}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
        </Grid>
      </Box>

      {/* NIST Dialog */}
      <Dialog 
        open={openNistDialog} 
        onClose={() => setOpenNistDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)',
            border: '1px solid rgba(255,255,255,0.07)',
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Box>
            <Typography variant="h6" fontWeight={600} color="#fff">
              NIST Cybersecurity Framework
            </Typography>
            <Typography variant="caption" color="text.secondary">
              5 Fonksiyon Bazlı Uyum Durumu
            </Typography>
          </Box>
          <IconButton onClick={() => setOpenNistDialog(false)} size="small">
            <CloseIcon sx={{ color: 'text.secondary' }} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            {[
              { name: 'Identify', code: 'ID', percentage: 100, color: '#3b82f6', desc: 'Varlık Yönetimi & Risk Değerlendirme' },
              { name: 'Protect', code: 'PR', percentage: 67, color: '#8b5cf6', desc: 'Erişim Kontrolü & Veri Güvenliği' },
              { name: 'Detect', code: 'DE', percentage: 33, color: '#ec4899', desc: 'Anomali Tespiti & Güvenlik İzleme' },
              { name: 'Respond', code: 'RS', percentage: 25, color: '#f59e0b', desc: 'Müdahale Planlaması & İletişim' },
              { name: 'Recover', code: 'RC', percentage: 67, color: '#10b981', desc: 'Kurtarma Planlaması & İyileştirme' },
            ].map((fn) => (
              <Card key={fn.code} sx={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: 'none' }}>
                <CardContent sx={{ p: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Box>
                      <Typography variant="body2" fontWeight={600} color="#fff">
                        {fn.name} ({fn.code})
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {fn.desc}
                      </Typography>
                    </Box>
                    <Typography variant="h6" fontWeight={700} sx={{ color: fn.color }}>
                      {fn.percentage}%
                    </Typography>
                  </Box>
                  <Box sx={{ width: '100%', height: 6, bgcolor: 'rgba(255,255,255,0.06)', borderRadius: 1, overflow: 'hidden' }}>
                    <Box sx={{ width: `${fn.percentage}%`, height: '100%', bgcolor: fn.color, transition: 'width 0.3s' }} />
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
          <Box sx={{ mt: 3, p: 2, bgcolor: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">
              <strong style={{ color: '#3b82f6' }}>Not:</strong> NIST CSF v1.1 Framework'ü baz alınmaktadır. Detaylı kontrol listesi için Uyum Yönetimi sayfasını ziyaret edin.
            </Typography>
          </Box>
        </DialogContent>
      </Dialog>

      {/* 7545 Siber Güvenlik Kanunu Dialog */}
      <Dialog 
        open={open7545Dialog} 
        onClose={() => setOpen7545Dialog(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            background: 'linear-gradient(135deg, #131c2e 0%, #0f1828 100%)',
            border: '1px solid rgba(255,255,255,0.07)',
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Box>
            <Typography variant="h6" fontWeight={600} color="#fff">
              7545 Sayılı Siber Güvenlik Kanunu
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Siber Güvenlik Başkanlığı (SGB) Yükümlülükleri
            </Typography>
          </Box>
          <IconButton onClick={() => setOpen7545Dialog(false)} size="small">
            <CloseIcon sx={{ color: 'text.secondary' }} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 3, p: 2, bgcolor: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 1 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
              <WarningAmber sx={{ color: '#f59e0b', fontSize: 20, mt: 0.2 }} />
              <Box>
                <Typography variant="body2" fontWeight={600} sx={{ color: '#f59e0b' }}>
                  Önemli Not
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Kanunun uygulama detayları 19 Mart 2026'ya kadar yönetmelik ve tebliğlerle netleşecektir. Mevcut uyum yüzdesi gösterge niteliğindedir.
                </Typography>
              </Box>
            </Box>
          </Box>

          <Typography variant="body2" fontWeight={600} color="#fff" sx={{ mb: 2 }}>
            Temel Yükümlülükler
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {[
              { 
                article: 'Md.7', 
                title: 'Siber Olay Bildirim Süreci', 
                status: 'compliant',
                desc: 'Başkanlığa siber olay bildirim akışı kurulmuş ve test edilmiştir.'
              },
              { 
                article: 'Md.8', 
                title: 'Alınması Gereken Güvenlik Tedbirleri', 
                status: 'partially_compliant',
                desc: 'Başkanlık rehber ve tavsiyeleri kısmen uygulanmıştır. ISO 27001 kontrolleri ile entegre edilmektedir.'
              },
              { 
                article: 'Md.9', 
                title: 'Denetim ve Bilgi-Belge Talep İşbirliği', 
                status: 'non_compliant',
                desc: 'Denetim süreçleri için hazırlık yapılmaktadır. Belge toplama sistemi kurulmamıştır.'
              },
              { 
                article: 'Md.10', 
                title: 'Kritik Altyapı Tedarikçi Yetkilendirme', 
                status: 'non_compliant',
                desc: 'Kritik altyapı statüsü değerlendirmesi devam etmektedir.'
              },
              { 
                article: 'Md.11', 
                title: 'SOME (Siber Olaylara Müdahale Ekibi) Yapılanması', 
                status: 'non_compliant',
                desc: 'SOME ekibi kurulum aşamasındadır. Rol ve sorumluluklar tanımlanmaktadır.'
              },
              { 
                article: 'Md.12', 
                title: 'Personel Güvenlik Soruşturması', 
                status: 'non_compliant',
                desc: 'Kritik pozisyonlar için güvenlik soruşturması süreci başlatılmamıştır.'
              },
              { 
                article: 'Md.15', 
                title: 'Siber Güvenlik Eğitim ve Farkındalık', 
                status: 'partially_compliant',
                desc: 'Yıllık eğitim programı mevcut. SGB özel gereklilikleri entegre edilecektir.'
              },
              { 
                article: 'Md.18', 
                title: 'Sızma Testi ve Zafiyet Taraması', 
                status: 'compliant',
                desc: 'Yıllık sızma testi ve çeyrek dönemlik zafiyet taramaları düzenli yapılmaktadır.'
              },
              { 
                article: 'Md.20', 
                title: 'İdari Para Cezaları ve Yaptırımlar', 
                status: 'compliant',
                desc: 'Uyumsuzluk durumlarında idari para cezası riski yönetim planına eklenmiştir.'
              },
            ].map((req) => {
              const statusColor = req.status === 'compliant' ? '#22c55e' : req.status === 'partially_compliant' ? '#f59e0b' : '#ef4444'
              const statusLabel = req.status === 'compliant' ? '✓ Uyumlu' : req.status === 'partially_compliant' ? '⚠ Kısmi' : '✗ Uyumsuz'
              
              return (
                <Card key={req.article} sx={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', boxShadow: 'none' }}>
                  <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" fontWeight={600} color="#fff">
                          {req.article} - {req.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                          {req.desc}
                        </Typography>
                      </Box>
                      <Chip 
                        label={statusLabel}
                        size="small"
                        sx={{
                          fontSize: '11px',
                          fontWeight: 600,
                          bgcolor: `${statusColor}22`,
                          color: statusColor,
                          border: `1px solid ${statusColor}44`,
                          ml: 2
                        }}
                      />
                    </Box>
                  </CardContent>
                </Card>
              )
            })}
          </Box>

          <Box sx={{ mt: 3, p: 2, bgcolor: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">
              <strong style={{ color: '#3b82f6' }}>Kaynak:</strong> 7545 Sayılı Siber Güvenlik Kanunu (R.G. 15.06.2024 - 32573) ve Siber Güvenlik Başkanlığı rehberleri baz alınmıştır.
            </Typography>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  )
}
