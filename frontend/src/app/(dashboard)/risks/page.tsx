'use client'

import { useState } from 'react'
import {
  Box, Typography, Button, Card, Table, TableHead, TableRow,
  TableCell, TableBody, TableContainer, Chip, IconButton, Tooltip,
  TextField, InputAdornment, Select, MenuItem, FormControl,
  InputLabel, Grid, Skeleton, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, Snackbar, CircularProgress,
} from '@mui/material'
import { Add, Search, Visibility, Edit, Close } from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { riskApi } from '@/lib/api'
import { Risk, PaginatedResponse, RiskCreate } from '@/types'
import RiskLevelChip from '@/components/ui/RiskLevelChip'
import StatusChip from '@/components/ui/StatusChip'
import { useAuth } from '@/context/AuthContext'
import { isManagerOrAbove } from '@/lib/auth'

const EMPTY_FORM: RiskCreate = {
  title: '',
  description: '',
  threat: '',
  vulnerability: '',
  impact: 3,
  likelihood: 3,
  status: 'open',
  owner_id: undefined,
}

export default function RisksPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const canManage = isManagerOrAbove(user)

  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<RiskCreate>(EMPTY_FORM)
  const [snack, setSnack] = useState('')

  // Detail dialog
  const [detailId, setDetailId] = useState<number | null>(null)

  const { data, isLoading } = useQuery<PaginatedResponse<Risk>>({
    queryKey: ['risks', levelFilter, statusFilter],
    queryFn: () =>
      riskApi.list({ risk_level: levelFilter || undefined, status: statusFilter || undefined, limit: 100 })
        .then((r) => r.data),
  })

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ['risk-detail', detailId],
    queryFn: () => riskApi.get(detailId!).then((r) => r.data),
    enabled: !!detailId,
  })

  const createMutation = useMutation({
    mutationFn: (data: RiskCreate) => riskApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      setSnack('Risk başarıyla oluşturuldu')
      closeDialog()
    },
    onError: (e: any) => setSnack(e.response?.data?.detail || 'Hata oluştu'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: object }) => riskApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      setSnack('Risk başarıyla güncellendi')
      closeDialog()
    },
    onError: (e: any) => setSnack(e.response?.data?.detail || 'Hata oluştu'),
  })

  const filtered = (data?.items ?? []).filter((r) =>
    search ? r.title.toLowerCase().includes(search.toLowerCase()) : true
  )

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setDialogOpen(true) }
  const openEdit = (risk: Risk) => {
    setForm({
      title: risk.title,
      description: risk.description || '',
      threat: risk.threat || '',
      vulnerability: risk.vulnerability || '',
      impact: risk.impact,
      likelihood: risk.likelihood,
      status: risk.status,
      owner_id: risk.owner?.id,
    })
    setEditId(risk.id)
    setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (!form.title.trim()) return setSnack('Başlık zorunludur')
    if (editId) updateMutation.mutate({ id: editId, data: form })
    else createMutation.mutate(form)
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700} color="text.primary">Risk Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">{data?.total ?? 0} risk kayıtlı</Typography>
        </Box>
        {canManage && (
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
            Yeni Risk
          </Button>
        )}
      </Box>

      {/* Filters */}
      <Card sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={5}>
            <TextField
              size="small" fullWidth placeholder="Risk ara..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>Seviye</InputLabel>
              <Select value={levelFilter} label="Seviye" onChange={(e) => setLevelFilter(e.target.value)}>
                <MenuItem value="">Tümü</MenuItem>
                <MenuItem value="critical">Kritik</MenuItem>
                <MenuItem value="high">Yüksek</MenuItem>
                <MenuItem value="medium">Orta</MenuItem>
                <MenuItem value="low">Düşük</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>Durum</InputLabel>
              <Select value={statusFilter} label="Durum" onChange={(e) => setStatusFilter(e.target.value)}>
                <MenuItem value="">Tümü</MenuItem>
                <MenuItem value="open">Açık</MenuItem>
                <MenuItem value="mitigating">Azaltılıyor</MenuItem>
                <MenuItem value="accepted">Kabul Edildi</MenuItem>
                <MenuItem value="closed">Kapalı</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Card>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'rgba(255,255,255,0.04)' }}>
                <TableCell width={50}><strong>ID</strong></TableCell>
                <TableCell><strong>Risk Başlığı</strong></TableCell>
                <TableCell align="center"><strong>Etki</strong></TableCell>
                <TableCell align="center"><strong>Olasılık</strong></TableCell>
                <TableCell align="center"><strong>Skor</strong></TableCell>
                <TableCell align="center"><strong>Seviye</strong></TableCell>
                <TableCell align="center"><strong>Durum</strong></TableCell>
                <TableCell><strong>Sorumlu</strong></TableCell>
                <TableCell align="center"><strong>İşlem</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 9 }).map((_, j) => <TableCell key={j}><Skeleton /></TableCell>)}
                    </TableRow>
                  ))
                : filtered.length === 0
                ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      Risk bulunamadı
                    </TableCell>
                  </TableRow>
                )
                : filtered.map((risk) => (
                  <TableRow key={risk.id} hover>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">#{risk.id}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{risk.title}</Typography>
                      {risk.threat && (
                        <Typography variant="caption" color="text.secondary">Tehdit: {risk.threat}</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={risk.impact} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={risk.likelihood} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Typography fontWeight={700} color={
                        risk.risk_score >= 20 ? 'error.main' :
                        risk.risk_score >= 12 ? 'warning.main' :
                        risk.risk_score >= 6 ? 'info.main' : 'success.main'
                      }>
                        {risk.risk_score}
                      </Typography>
                    </TableCell>
                    <TableCell align="center"><RiskLevelChip level={risk.risk_level} /></TableCell>
                    <TableCell align="center"><StatusChip status={risk.status} /></TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {risk.owner?.full_name || risk.owner?.username || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Detay">
                        <IconButton size="small" onClick={() => setDetailId(risk.id)}>
                          <Visibility fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {canManage && (
                        <Tooltip title="Düzenle">
                          <IconButton size="small" onClick={() => openEdit(risk)}>
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {editId ? 'Riski Düzenle' : 'Yeni Risk Ekle'}
          <IconButton onClick={closeDialog} size="small"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="Başlık *" fullWidth size="small"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <TextField
              label="Açıklama" fullWidth size="small" multiline rows={2}
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <TextField
              label="Tehdit" fullWidth size="small"
              value={form.threat} onChange={(e) => setForm({ ...form, threat: e.target.value })}
            />
            <TextField
              label="Zafiyet" fullWidth size="small"
              value={form.vulnerability} onChange={(e) => setForm({ ...form, vulnerability: e.target.value })}
            />
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Etki (1-5)</InputLabel>
                  <Select value={form.impact} label="Etki (1-5)"
                    onChange={(e) => setForm({ ...form, impact: Number(e.target.value) })}>
                    {[1,2,3,4,5].map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Olasılık (1-5)</InputLabel>
                  <Select value={form.likelihood} label="Olasılık (1-5)"
                    onChange={(e) => setForm({ ...form, likelihood: Number(e.target.value) })}>
                    {[1,2,3,4,5].map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
            <FormControl size="small" fullWidth>
              <InputLabel>Durum</InputLabel>
              <Select value={form.status} label="Durum"
                onChange={(e) => setForm({ ...form, status: e.target.value as any })}>
                <MenuItem value="open">Açık</MenuItem>
                <MenuItem value="mitigating">Azaltılıyor</MenuItem>
                <MenuItem value="accepted">Kabul Edildi</MenuItem>
                <MenuItem value="closed">Kapalı</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSaving}
            startIcon={isSaving ? <CircularProgress size={16} /> : undefined}>
            {editId ? 'Güncelle' : 'Oluştur'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={!!detailId} onClose={() => setDetailId(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Risk Detayı
          <IconButton onClick={() => setDetailId(null)} size="small"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {detailLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress /></Box>
          ) : detailData ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Typography variant="h6" fontWeight={700}>{detailData.title}</Typography>
              {detailData.description && <Typography variant="body2" color="text.secondary">{detailData.description}</Typography>}
              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                <Grid item xs={4}>
                  <Typography variant="caption" color="text.secondary">Etki</Typography>
                  <Typography fontWeight={600}>{detailData.impact}</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="caption" color="text.secondary">Olasılık</Typography>
                  <Typography fontWeight={600}>{detailData.likelihood}</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="caption" color="text.secondary">Risk Skoru</Typography>
                  <Typography fontWeight={700} color="error.main">{detailData.risk_score}</Typography>
                </Grid>
              </Grid>
              {detailData.threat && (
                <Box><Typography variant="caption" color="text.secondary">Tehdit</Typography>
                  <Typography variant="body2">{detailData.threat}</Typography></Box>
              )}
              {detailData.vulnerability && (
                <Box><Typography variant="caption" color="text.secondary">Zafiyet</Typography>
                  <Typography variant="body2">{detailData.vulnerability}</Typography></Box>
              )}
              <Box>
                <Typography variant="caption" color="text.secondary">Sorumlu</Typography>
                <Typography variant="body2">{detailData.owner?.full_name || detailData.owner?.username || '—'}</Typography>
              </Box>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDetailId(null)}>Kapat</Button>
          {canManage && detailData && (
            <Button variant="contained" onClick={() => { setDetailId(null); openEdit(detailData) }}>
              Düzenle
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={() => setSnack('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setSnack('')}>{snack}</Alert>
      </Snackbar>
    </Box>
  )
}
