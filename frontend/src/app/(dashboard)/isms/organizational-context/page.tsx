'use client'

import { useState } from 'react'
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Tabs, Tab, Alert,
} from '@mui/material'
import { Add, Refresh, Search } from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { organizationalContextApi } from '@/lib/api'
import { InternalIssue, ExternalIssue, Stakeholder, ISMSScope } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { canWrite } from '@/lib/auth'

const impactColors: Record<string, 'default' | 'info' | 'warning' | 'error'> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  critical: 'error',
}

const impactLabels: Record<string, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
  critical: 'Kritik',
}

export default function OrganizationalContextPage() {
  const { user } = useAuth()
  const [tabValue, setTabValue] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const hasWritePermission = canWrite(user)

  const { data: internalIssues, isLoading: loadingInternal, refetch: refetchInternal } = useQuery<{ total: number; items: InternalIssue[] }>({
    queryKey: ['internal-issues'],
    queryFn: () => organizationalContextApi.listInternalIssues({}).then((r) => r.data),
  })

  const { data: externalIssues, isLoading: loadingExternal, refetch: refetchExternal } = useQuery<{ total: number; items: ExternalIssue[] }>({
    queryKey: ['external-issues'],
    queryFn: () => organizationalContextApi.listExternalIssues({}).then((r) => r.data),
  })

  const { data: stakeholders, isLoading: loadingStakeholders, refetch: refetchStakeholders } = useQuery<{ total: number; items: Stakeholder[] }>({
    queryKey: ['stakeholders'],
    queryFn: () => organizationalContextApi.listStakeholders({}).then((r) => r.data),
  })

  const { data: ismsScope, isLoading: loadingScope } = useQuery<ISMSScope>({
    queryKey: ['isms-scope'],
    queryFn: () => organizationalContextApi.getISMSScope().then((r) => r.data),
  })

  const filteredInternalIssues = internalIssues?.items.filter((issue) =>
    issue.title.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const filteredExternalIssues = externalIssues?.items.filter((issue) =>
    issue.title.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const filteredStakeholders = stakeholders?.items.filter((sh) =>
    sh.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>
          Organizasyonun Bağlamı
        </Typography>
        <Typography variant="body2" color="text.secondary">
          ISO 27001 Madde 4.1, 4.2, 4.3 - İç/Dış Konular, İlgili Taraflar, BGYS Kapsamı
        </Typography>
      </Box>

      {!hasWritePermission && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Görüntüleyici rolündesiniz. Kayıtları sadece görüntüleyebilirsiniz.
        </Alert>
      )}

      <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="İç Konular (Madde 4.1)" />
        <Tab label="Dış Konular (Madde 4.1)" />
        <Tab label="İlgili Taraflar (Madde 4.2)" />
        <Tab label="BGYS Kapsamı (Madde 4.3)" />
      </Tabs>

      {/* Tab 0: Internal Issues */}
      {tabValue === 0 && (
        <>
          <Card sx={{ p: 2, mb: 3 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                size="small"
                placeholder="Başlık ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ color: 'text.secondary', mr: 1 }} />,
                }}
                sx={{ minWidth: 250 }}
              />
              <IconButton onClick={() => refetchInternal()} color="primary">
                <Refresh />
              </IconButton>
            </Box>
          </Card>

          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Başlık</strong></TableCell>
                    <TableCell><strong>Kategori</strong></TableCell>
                    <TableCell><strong>Açıklama</strong></TableCell>
                    <TableCell><strong>Etki Seviyesi</strong></TableCell>
                    <TableCell><strong>Durum</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingInternal ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : filteredInternalIssues.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">İç konu bulunamadı</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInternalIssues.map((issue) => (
                      <TableRow key={issue.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {issue.title}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={issue.category} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 300 }}>
                            {issue.description || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={impactLabels[issue.impact_level]}
                            size="small"
                            color={impactColors[issue.impact_level]}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={issue.status === 'active' ? 'Aktif' : issue.status === 'resolved' ? 'Çözüldü' : 'İzleniyor'}
                            size="small"
                            color={issue.status === 'active' ? 'warning' : 'success'}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </>
      )}

      {/* Tab 1: External Issues */}
      {tabValue === 1 && (
        <>
          <Card sx={{ p: 2, mb: 3 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                size="small"
                placeholder="Başlık ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ color: 'text.secondary', mr: 1 }} />,
                }}
                sx={{ minWidth: 250 }}
              />
              <IconButton onClick={() => refetchExternal()} color="primary">
                <Refresh />
              </IconButton>
            </Box>
          </Card>

          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Başlık</strong></TableCell>
                    <TableCell><strong>Kategori</strong></TableCell>
                    <TableCell><strong>Açıklama</strong></TableCell>
                    <TableCell><strong>Etki Seviyesi</strong></TableCell>
                    <TableCell><strong>Durum</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingExternal ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : filteredExternalIssues.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">Dış konu bulunamadı</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredExternalIssues.map((issue) => (
                      <TableRow key={issue.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {issue.title}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={issue.category} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 300 }}>
                            {issue.description || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={impactLabels[issue.impact_level]}
                            size="small"
                            color={impactColors[issue.impact_level]}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={issue.status === 'active' ? 'Aktif' : issue.status === 'resolved' ? 'Çözüldü' : 'İzleniyor'}
                            size="small"
                            color={issue.status === 'active' ? 'warning' : 'success'}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </>
      )}

      {/* Tab 2: Stakeholders */}
      {tabValue === 2 && (
        <>
          <Card sx={{ p: 2, mb: 3 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                size="small"
                placeholder="İsim ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ color: 'text.secondary', mr: 1 }} />,
                }}
                sx={{ minWidth: 250 }}
              />
              <IconButton onClick={() => refetchStakeholders()} color="primary">
                <Refresh />
              </IconButton>
            </Box>
          </Card>

          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>İsim</strong></TableCell>
                    <TableCell><strong>Kategori</strong></TableCell>
                    <TableCell><strong>Gereksinimler</strong></TableCell>
                    <TableCell><strong>Beklentiler</strong></TableCell>
                    <TableCell><strong>Etki Seviyesi</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingStakeholders ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : filteredStakeholders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">İlgili taraf bulunamadı</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredStakeholders.map((sh) => (
                      <TableRow key={sh.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {sh.name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={sh.category} size="small" variant="outlined" color="primary" />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 250 }}>
                            {sh.requirements || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 250 }}>
                            {sh.expectations || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={impactLabels[sh.influence_level]}
                            size="small"
                            color={impactColors[sh.influence_level]}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </>
      )}

      {/* Tab 3: ISMS Scope */}
      {tabValue === 3 && (
        <Card sx={{ p: 3 }}>
          {loadingScope ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : ismsScope ? (
            <Box>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                BGYS Kapsam Beyanı
              </Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {ismsScope.scope_statement}
              </Typography>

              <Box sx={{ mt: 3, display: 'grid', gap: 2 }}>
                <Box>
                  <Typography variant="subtitle2" fontWeight={600} color="primary">
                    Dahil Edilen Lokasyonlar:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {ismsScope.included_locations || '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight={600} color="primary">
                    Dahil Edilen Departmanlar:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {ismsScope.included_departments || '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight={600} color="primary">
                    Dahil Edilen Süreçler:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {ismsScope.included_processes || '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight={600} color="error">
                    Hariç Tutulan Alanlar:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {ismsScope.excluded_areas || '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight={600}>
                    Hariç Tutulma Gerekçesi:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {ismsScope.exclusion_justification || '—'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight={600}>
                    Sınırlar:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {ismsScope.boundaries || '—'}
                  </Typography>
                </Box>

                <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Yürürlük Tarihi:</strong> {ismsScope.effective_date || 'Belirlenmedi'}
                  </Typography>
                </Box>
              </Box>
            </Box>
          ) : (
            <Typography color="text.secondary">BGYS kapsamı henüz tanımlanmadı</Typography>
          )}
        </Card>
      )}
    </Box>
  )
}
