'use client'

import { useState } from 'react'
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Alert, Grid, LinearProgress, Tabs, Tab,
} from '@mui/material'
import { Refresh, Search, TrendingUp, TrendingDown } from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { objectivesApi } from '@/lib/api'
import { ISMSObjective, KPI, KPISummary } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { canWrite } from '@/lib/auth'

const objectiveStatusColors: Record<string, 'default' | 'info' | 'warning' | 'success' | 'error'> = {
  not_started: 'default',
  in_progress: 'info',
  at_risk: 'warning',
  achieved: 'success',
  cancelled: 'error',
}

const objectiveStatusLabels: Record<string, string> = {
  not_started: 'Başlanmadı',
  in_progress: 'Devam Ediyor',
  at_risk: 'Risk Altında',
  achieved: 'Başarıldı',
  cancelled: 'İptal Edildi',
}

const kpiStatusColors: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  active: 'success',
  at_risk: 'warning',
  achieved: 'success',
  inactive: 'default',
}

const kpiStatusLabels: Record<string, string> = {
  active: 'Aktif',
  at_risk: 'Risk Altında',
  achieved: 'Başarıldı',
  inactive: 'Pasif',
}

export default function ObjectivesPage() {
  const { user } = useAuth()
  const [tabValue, setTabValue] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const hasWritePermission = canWrite(user)

  const { data: objectives, isLoading: loadingObjectives, refetch: refetchObjectives } = useQuery<{ total: number; items: ISMSObjective[] }>({
    queryKey: ['objectives', categoryFilter],
    queryFn: () => objectivesApi.list({ category: categoryFilter || undefined }).then((r) => r.data),
  })

  const { data: kpis, isLoading: loadingKPIs, refetch: refetchKPIs } = useQuery<{ total: number; items: KPI[] }>({
    queryKey: ['kpis', categoryFilter],
    queryFn: () => objectivesApi.listKPIs({ category: categoryFilter || undefined }).then((r) => r.data),
  })

  const { data: kpiSummary } = useQuery<KPISummary>({
    queryKey: ['kpi-summary'],
    queryFn: () => objectivesApi.getKPISummary().then((r) => r.data),
  })

  const filteredObjectives = objectives?.items.filter((obj) =>
    obj.title.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const filteredKPIs = kpis?.items.filter((kpi) =>
    kpi.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>
          BGYS Hedefleri & KPI'lar
        </Typography>
        <Typography variant="body2" color="text.secondary">
          ISO 27001 Madde 6.2 (Hedefler) ve 9.1 (Performans Göstergeleri)
        </Typography>
      </Box>

      {!hasWritePermission && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Görüntüleyici rolündesiniz. Hedef ve KPI kayıtlarını sadece görüntüleyebilirsiniz.
        </Alert>
      )}

      {/* KPI Summary Cards */}
      {kpiSummary && tabValue === 1 && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Toplam KPI
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {kpiSummary.total_kpis}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Risk Altında
              </Typography>
              <Typography variant="h4" fontWeight={700} color="warning.main">
                {kpiSummary.at_risk_count}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Başarılan
              </Typography>
              <Typography variant="h4" fontWeight={700} color="success.main">
                {kpiSummary.achieved_count}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Ortalama Başarı %
              </Typography>
              <Typography variant="h4" fontWeight={700} color="info.main">
                {kpiSummary.average_achievement_percentage}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={kpiSummary.average_achievement_percentage}
                sx={{ mt: 1, height: 6, borderRadius: 1 }}
              />
            </Card>
          </Grid>
        </Grid>
      )}

      <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="BGYS Hedefleri (Madde 6.2)" />
        <Tab label="KPI'lar (Madde 9.1)" />
      </Tabs>

      {/* Filters */}
      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            placeholder="Ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <Search sx={{ color: 'text.secondary', mr: 1 }} />,
            }}
            sx={{ minWidth: 250 }}
          />
          <TextField
            select
            size="small"
            label="Kategori"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">Tümü</MenuItem>
            {tabValue === 0 ? (
              <>
                <MenuItem value="strategic">Stratejik</MenuItem>
                <MenuItem value="operational">Operasyonel</MenuItem>
                <MenuItem value="compliance">Uyumluluk</MenuItem>
                <MenuItem value="improvement">İyileştirme</MenuItem>
              </>
            ) : (
              <>
                <MenuItem value="security_incidents">Güvenlik Olayları</MenuItem>
                <MenuItem value="compliance">Uyumluluk</MenuItem>
                <MenuItem value="availability">Erişilebilirlik</MenuItem>
                <MenuItem value="response_time">Müdahale Süresi</MenuItem>
                <MenuItem value="training">Eğitim</MenuItem>
              </>
            )}
          </TextField>
          <IconButton onClick={() => tabValue === 0 ? refetchObjectives() : refetchKPIs()} color="primary">
            <Refresh />
          </IconButton>
        </Box>
      </Card>

      {/* Tab 0: Objectives */}
      {tabValue === 0 && (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>Başlık</strong></TableCell>
                  <TableCell><strong>Kategori</strong></TableCell>
                  <TableCell><strong>Hedef Değer</strong></TableCell>
                  <TableCell><strong>Mevcut Değer</strong></TableCell>
                  <TableCell><strong>İlerleme</strong></TableCell>
                  <TableCell><strong>Hedef Tarih</strong></TableCell>
                  <TableCell><strong>Durum</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loadingObjectives ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : filteredObjectives.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">Hedef bulunamadı</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredObjectives.map((obj) => (
                    <TableRow key={obj.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {obj.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {obj.description}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={obj.category} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {obj.target_value} {obj.unit}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Typography variant="body2">
                            {obj.current_value} {obj.unit}
                          </Typography>
                          {obj.current_value && obj.target_value && (
                            obj.current_value >= obj.target_value ? (
                              <TrendingUp sx={{ fontSize: 16, color: 'success.main' }} />
                            ) : (
                              <TrendingDown sx={{ fontSize: 16, color: 'error.main' }} />
                            )
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress
                            variant="determinate"
                            value={obj.progress_percentage}
                            sx={{ flex: 1, height: 8, borderRadius: 1 }}
                          />
                          <Typography variant="caption" fontWeight={600}>
                            {obj.progress_percentage}%
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {obj.target_date ? new Date(obj.target_date).toLocaleDateString('tr-TR') : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={objectiveStatusLabels[obj.status]}
                          size="small"
                          color={objectiveStatusColors[obj.status]}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Tab 1: KPIs */}
      {tabValue === 1 && (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>KPI Adı</strong></TableCell>
                  <TableCell><strong>Kategori</strong></TableCell>
                  <TableCell><strong>Hedef</strong></TableCell>
                  <TableCell><strong>Mevcut</strong></TableCell>
                  <TableCell><strong>Başarı %</strong></TableCell>
                  <TableCell><strong>Ölçüm Sıklığı</strong></TableCell>
                  <TableCell><strong>Durum</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loadingKPIs ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : filteredKPIs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">KPI bulunamadı</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredKPIs.map((kpi) => {
                    const achievementRate = kpi.current_value && kpi.target_value
                      ? Math.min((kpi.current_value / kpi.target_value) * 100, 100)
                      : 0
                    
                    return (
                      <TableRow key={kpi.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {kpi.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {kpi.description}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={kpi.category} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {kpi.target_value} {kpi.measurement_unit}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Typography variant="body2">
                              {kpi.current_value ?? '—'} {kpi.current_value ? kpi.measurement_unit : ''}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <LinearProgress
                              variant="determinate"
                              value={achievementRate}
                              sx={{ flex: 1, height: 6, borderRadius: 1 }}
                              color={achievementRate >= 80 ? 'success' : achievementRate >= 50 ? 'warning' : 'error'}
                            />
                            <Typography variant="caption" fontWeight={600}>
                              {Math.round(achievementRate)}%
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip label={kpi.measurement_frequency} size="small" />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={kpiStatusLabels[kpi.status]}
                            size="small"
                            color={kpiStatusColors[kpi.status]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </Box>
  )
}
