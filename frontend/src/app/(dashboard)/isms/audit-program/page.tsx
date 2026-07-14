'use client'

import { useState } from 'react'
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, CircularProgress, Alert,
} from '@mui/material'
import { Refresh, Search } from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { ismsApi } from '@/lib/api'
import { AuditProgram, AuditPlan } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { canWrite } from '@/lib/auth'

const programStatusColors: Record<string, 'default' | 'info' | 'success' | 'error'> = {
  planned: 'default',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'error',
}

const programStatusLabels: Record<string, string> = {
  planned: 'Planlandı',
  in_progress: 'Devam Ediyor',
  completed: 'Tamamlandı',
  cancelled: 'İptal Edildi',
}

const planStatusColors: Record<string, 'default' | 'info' | 'success' | 'warning'> = {
  planned: 'default',
  in_progress: 'info',
  completed: 'success',
  postponed: 'warning',
}

const planStatusLabels: Record<string, string> = {
  planned: 'Planlandı',
  in_progress: 'Devam Ediyor',
  completed: 'Tamamlandı',
  postponed: 'Ertelendi',
}

export default function AuditProgramPage() {
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')
  const hasWritePermission = canWrite(user)

  const { data: programs, isLoading: loadingPrograms, refetch: refetchPrograms } = useQuery<{ total: number; items: AuditProgram[] }>({
    queryKey: ['audit-programs'],
    queryFn: () => ismsApi.listAuditPrograms({}).then((r) => r.data),
  })

  const { data: plans, isLoading: loadingPlans, refetch: refetchPlans } = useQuery<{ total: number; items: AuditPlan[] }>({
    queryKey: ['audit-plans'],
    queryFn: () => ismsApi.listAuditPlans({}).then((r) => r.data),
  })

  const filteredPlans = plans?.items.filter((plan) =>
    plan.audit_area.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>
          İç Denetim Programı
        </Typography>
        <Typography variant="body2" color="text.secondary">
          ISO 27001 Madde 9.2 - İç Denetim Programı ve Planları
        </Typography>
      </Box>

      {!hasWritePermission && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Görüntüleyici rolündesiniz. Denetim kayıtlarını sadece görüntüleyebilirsiniz.
        </Alert>
      )}

      {/* Audit Programs */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Denetim Programları
      </Typography>
      <Card sx={{ mb: 4 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Başlık</strong></TableCell>
                <TableCell><strong>Yıl</strong></TableCell>
                <TableCell><strong>Sıklık</strong></TableCell>
                <TableCell><strong>Kapsam</strong></TableCell>
                <TableCell><strong>Durum</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loadingPrograms ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : programs?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Program bulunamadı</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                programs?.items.map((program) => (
                  <TableRow key={program.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {program.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {program.description}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={program.audit_year} size="small" color="primary" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{program.frequency}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 250 }}>
                        {program.scope || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={programStatusLabels[program.status]}
                        size="small"
                        color={programStatusColors[program.status]}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Audit Plans */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Denetim Planları
      </Typography>

      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            size="small"
            placeholder="Denetim alanı ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <Search sx={{ color: 'text.secondary', mr: 1 }} />,
            }}
            sx={{ minWidth: 250 }}
          />
          <IconButton onClick={() => refetchPlans()} color="primary">
            <Refresh />
          </IconButton>
        </Box>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Denetim Alanı</strong></TableCell>
                <TableCell><strong>Tür</strong></TableCell>
                <TableCell><strong>Planlanan Tarih</strong></TableCell>
                <TableCell><strong>Gerçek Tarih</strong></TableCell>
                <TableCell><strong>Durum</strong></TableCell>
                <TableCell><strong>Bulgu Sayısı</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loadingPlans ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : filteredPlans.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Plan bulunamadı</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPlans.map((plan) => (
                  <TableRow key={plan.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {plan.audit_area}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={plan.audit_type === 'internal' ? 'İç Denetim' : plan.audit_type === 'external' ? 'Dış Denetim' : 'Sertifikasyon'}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {plan.planned_date ? new Date(plan.planned_date).toLocaleDateString('tr-TR') : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color={plan.actual_date ? 'text.primary' : 'text.secondary'}>
                        {plan.actual_date ? new Date(plan.actual_date).toLocaleDateString('tr-TR') : 'Henüz yapılmadı'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={planStatusLabels[plan.status]}
                        size="small"
                        color={planStatusColors[plan.status]}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={plan.findings_count}
                        size="small"
                        color={plan.findings_count > 0 ? 'error' : 'success'}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  )
}
