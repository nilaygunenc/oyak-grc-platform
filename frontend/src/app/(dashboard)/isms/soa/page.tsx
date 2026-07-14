'use client'

import { useState } from 'react'
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Alert, Grid, LinearProgress,
} from '@mui/material'
import { Refresh, Search, CheckCircle, Warning, Cancel } from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { ismsApi } from '@/lib/api'
import { StatementOfApplicability, SoASummary } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { canWrite } from '@/lib/auth'

const statusColors: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  fully_implemented: 'success',
  partially_implemented: 'warning',
  not_implemented: 'error',
  not_applicable: 'default',
}

const statusLabels: Record<string, string> = {
  fully_implemented: 'Tam Uygulandı',
  partially_implemented: 'Kısmen Uygulandı',
  not_implemented: 'Uygulanmadı',
  not_applicable: 'Uygulanamaz',
}

const statusIcons: Record<string, any> = {
  fully_implemented: <CheckCircle sx={{ fontSize: 18 }} />,
  partially_implemented: <Warning sx={{ fontSize: 18 }} />,
  not_implemented: <Cancel sx={{ fontSize: 18 }} />,
}

const categoryLabels: Record<string, string> = {
  organizational: 'Organizasyonel',
  people: 'İnsan',
  physical: 'Fiziksel',
  technological: 'Teknolojik',
}

export default function SoAPage() {
  const { user } = useAuth()
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState('')
  const hasWritePermission = canWrite(user)

  const { data: soaData, isLoading, refetch } = useQuery<{ total: number; items: StatementOfApplicability[] }>({
    queryKey: ['soa', categoryFilter, statusFilter],
    queryFn: () => ismsApi.listSoA({
      category: categoryFilter || undefined,
      implementation_status: statusFilter || undefined,
    }).then((r) => r.data),
  })

  const { data: summary } = useQuery<SoASummary>({
    queryKey: ['soa-summary'],
    queryFn: () => ismsApi.getSoASummary().then((r) => r.data),
  })

  const filteredControls = soaData?.items.filter((control) =>
    control.control_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    control.control_title.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>
          Uygulama Bildirisi (Statement of Applicability)
        </Typography>
        <Typography variant="body2" color="text.secondary">
          ISO 27001 Ek A Kontrolleri - Uygulanabilirlik ve Uygulama Durumu
        </Typography>
      </Box>

      {!hasWritePermission && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Görüntüleyici rolündesiniz. SoA kayıtlarını sadece görüntüleyebilirsiniz.
        </Alert>
      )}

      {/* Summary Cards */}
      {summary && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Toplam Kontrol
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {summary.total_controls}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Uygulanabilir
              </Typography>
              <Typography variant="h4" fontWeight={700} color="primary">
                {summary.applicable_controls}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Tam Uygulandı
              </Typography>
              <Typography variant="h4" fontWeight={700} color="success.main">
                {summary.fully_implemented}
              </Typography>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Uygulama %
              </Typography>
              <Typography variant="h4" fontWeight={700} color="info.main">
                {summary.implementation_percentage}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={summary.implementation_percentage}
                sx={{ mt: 1, height: 6, borderRadius: 1 }}
              />
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Filters */}
      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            placeholder="Kontrol ID veya başlık ara..."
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
            <MenuItem value="organizational">Organizasyonel</MenuItem>
            <MenuItem value="people">İnsan</MenuItem>
            <MenuItem value="physical">Fiziksel</MenuItem>
            <MenuItem value="technological">Teknolojik</MenuItem>
          </TextField>
          <TextField
            select
            size="small"
            label="Uygulama Durumu"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">Tümü</MenuItem>
            <MenuItem value="fully_implemented">Tam Uygulandı</MenuItem>
            <MenuItem value="partially_implemented">Kısmen Uygulandı</MenuItem>
            <MenuItem value="not_implemented">Uygulanmadı</MenuItem>
            <MenuItem value="not_applicable">Uygulanamaz</MenuItem>
          </TextField>
          <IconButton onClick={() => refetch()} color="primary">
            <Refresh />
          </IconButton>
        </Box>
      </Card>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Kontrol ID</strong></TableCell>
                <TableCell><strong>Başlık</strong></TableCell>
                <TableCell><strong>Kategori</strong></TableCell>
                <TableCell><strong>Uygulanabilir</strong></TableCell>
                <TableCell><strong>Uygulama Durumu</strong></TableCell>
                <TableCell><strong>Gerekçe</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : filteredControls.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Kontrol bulunamadı</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredControls.map((control) => (
                  <TableRow key={control.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700} color="primary">
                        {control.control_id}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {control.control_title}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={categoryLabels[control.category]}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={control.is_applicable ? 'Evet' : 'Hayır'}
                        size="small"
                        color={control.is_applicable ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={statusIcons[control.implementation_status]}
                        label={statusLabels[control.implementation_status]}
                        size="small"
                        color={statusColors[control.implementation_status]}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 300 }} title={control.justification || ''}>
                        {control.justification || '—'}
                      </Typography>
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
