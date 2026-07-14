'use client'

import { useState } from 'react'
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, Grid, Snackbar,
} from '@mui/material'
import { Add, Edit, Refresh, Search, Close } from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { complianceApi } from '@/lib/api'
import { Regulation, ComplianceStatus } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { canWrite } from '@/lib/auth'

const statusColors: Record<ComplianceStatus, 'success' | 'warning' | 'error'> = {
  compliant: 'success',
  partially_compliant: 'warning',
  non_compliant: 'error',
}

const statusLabels: Record<ComplianceStatus, string> = {
  compliant: 'Uyumlu',
  partially_compliant: 'Kısmen Uyumlu',
  non_compliant: 'Uyumsuz',
}

const EMPTY_FORM = {
  framework_name: '',
  article_number: '',
  title: '',
  description: '',
  compliance_status: 'partially_compliant' as ComplianceStatus,
}

export default function CompliancePage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const hasWritePermission = canWrite(user)

  const [frameworkFilter, setFrameworkFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [snack, setSnack] = useState('')

  const { data, isLoading, refetch } = useQuery<{ total: number; items: Regulation[] }>({
    queryKey: ['compliance', frameworkFilter, statusFilter],
    queryFn: () =>
      complianceApi.list({ framework: frameworkFilter || undefined, compliance_status: statusFilter || undefined })
        .then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (d: object) => complianceApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['compliance'] }); setSnack('Kayıt oluşturuldu'); closeDialog() },
    onError: (e: any) => setSnack(e.response?.data?.detail || 'Hata oluştu'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, d }: { id: number; d: object }) => complianceApi.update(id, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['compliance'] }); setSnack('Kayıt güncellendi'); closeDialog() },
    onError: (e: any) => setSnack(e.response?.data?.detail || 'Hata oluştu'),
  })

  const filtered = data?.items.filter((r) =>
    r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.article_number.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const frameworks = Array.from(new Set(data?.items.map((r) => r.framework_name) || []))

  const openCreate = () => { setForm({ ...EMPTY_FORM }); setEditId(null); setDialogOpen(true) }
  const openEdit = (reg: Regulation) => {
    setForm({
      framework_name: reg.framework_name,
      article_number: reg.article_number,
      title: reg.title,
      description: reg.description || '',
      compliance_status: reg.compliance_status as ComplianceStatus,
    })
    setEditId(reg.id)
    setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (!form.framework_name.trim()) return setSnack('Framework adı zorunludur')
    if (!form.title.trim()) return setSnack('Başlık zorunludur')
    if (editId) updateMutation.mutate({ id: editId, d: form })
    else createMutation.mutate(form)
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Uyum Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">
            Mevzuat ve düzenleme uyum durumlarını yönetin
          </Typography>
        </Box>
        {hasWritePermission && (
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
            Yeni Düzenleme Ekle
          </Button>
        )}
      </Box>

      {!hasWritePermission && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Görüntüleyici rolündesiniz. Uyum kayıtlarını sadece görüntüleyebilirsiniz.
        </Alert>
      )}

      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small" placeholder="Başlık veya madde ara..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{ startAdornment: <Search sx={{ color: 'text.secondary', mr: 1 }} /> }}
            sx={{ minWidth: 250 }}
          />
          <TextField select size="small" label="Framework" value={frameworkFilter}
            onChange={(e) => setFrameworkFilter(e.target.value)} sx={{ minWidth: 160 }}>
            <MenuItem value="">Tümü</MenuItem>
            {frameworks.map((fw) => <MenuItem key={fw} value={fw}>{fw}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Durum" value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)} sx={{ minWidth: 160 }}>
            <MenuItem value="">Tümü</MenuItem>
            <MenuItem value="compliant">Uyumlu</MenuItem>
            <MenuItem value="partially_compliant">Kısmen Uyumlu</MenuItem>
            <MenuItem value="non_compliant">Uyumsuz</MenuItem>
          </TextField>
          <IconButton onClick={() => refetch()} color="primary"><Refresh /></IconButton>
        </Box>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Framework</strong></TableCell>
                <TableCell><strong>Madde No</strong></TableCell>
                <TableCell><strong>Başlık</strong></TableCell>
                <TableCell><strong>Açıklama</strong></TableCell>
                <TableCell><strong>Uyum Durumu</strong></TableCell>
                {hasWritePermission && <TableCell align="center"><strong>İşlemler</strong></TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress /></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Uyum kaydı bulunamadı</Typography>
                </TableCell></TableRow>
              ) : filtered.map((reg) => (
                <TableRow key={reg.id} hover>
                  <TableCell>
                    <Chip label={reg.framework_name} size="small" variant="outlined" color="primary" />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{reg.article_number}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600} sx={{ maxWidth: 280 }}>
                      {reg.title}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 280 }} title={reg.description || ''}>
                      {reg.description || '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={statusLabels[reg.compliance_status as ComplianceStatus]}
                      size="small"
                      color={statusColors[reg.compliance_status as ComplianceStatus]}
                    />
                  </TableCell>
                  {hasWritePermission && (
                    <TableCell align="center">
                      <IconButton size="small" onClick={() => openEdit(reg)} title="Düzenle">
                        <Edit fontSize="small" />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {editId ? 'Kaydı Düzenle' : 'Yeni Düzenleme Ekle'}
          <IconButton onClick={closeDialog} size="small"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ pt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField label="Framework Adı *" fullWidth size="small" value={form.framework_name}
                onChange={(e) => setForm({ ...form, framework_name: e.target.value })}
                placeholder="ISO 27001, KVKK, NIST..." />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Madde No *" fullWidth size="small" value={form.article_number}
                onChange={(e) => setForm({ ...form, article_number: e.target.value })}
                placeholder="Madde 5.1, A.5.1..." />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Başlık *" fullWidth size="small" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Açıklama" fullWidth size="small" multiline rows={3} value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField select label="Uyum Durumu" fullWidth size="small" value={form.compliance_status}
                onChange={(e) => setForm({ ...form, compliance_status: e.target.value as ComplianceStatus })}>
                <MenuItem value="compliant">Uyumlu</MenuItem>
                <MenuItem value="partially_compliant">Kısmen Uyumlu</MenuItem>
                <MenuItem value="non_compliant">Uyumsuz</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSaving}
            startIcon={isSaving ? <CircularProgress size={16} /> : undefined}>
            {editId ? 'Güncelle' : 'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={() => setSnack('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setSnack('')}>{snack}</Alert>
      </Snackbar>
    </Box>
  )
}
