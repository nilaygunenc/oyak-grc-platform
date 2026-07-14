'use client'

import { useState } from 'react'
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Grid, Alert, Dialog, DialogTitle, DialogContent, DialogActions, Snackbar,
} from '@mui/material'
import { Add, Edit, Delete, Refresh, Search, Computer, Memory, Storage, Close } from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { vmApi } from '@/lib/api'
import { VirtualMachine, VMStatus, VMRiskLevel, VMSummary } from '@/types'
import KpiCard from '@/components/dashboard/KpiCard'
import { useAuth } from '@/context/AuthContext'
import { canWrite, canDelete } from '@/lib/auth'

const statusColors: Record<VMStatus, 'success' | 'default' | 'warning' | 'error'> = {
  'Çalışıyor': 'success', 'Kapalı': 'default', 'Bakımda': 'warning', 'Hata': 'error',
}
const riskColors: Record<VMRiskLevel, 'success' | 'info' | 'warning' | 'error'> = {
  'Düşük': 'success', 'Orta': 'info', 'Yüksek': 'warning', 'Kritik': 'error',
}

const EMPTY_FORM = {
  vm_name: '',
  server_name: '',
  operating_system: '',
  cpu_info: '',
  ram_info: '',
  ip_address: '',
  last_update_date: '',
  last_backup_date: '',
  status: 'Çalışıyor' as VMStatus,
  risk_level: 'Orta' as VMRiskLevel,
  description: '',
}

export default function VMsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const hasWritePermission = canWrite(user)
  const hasDeletePermission = canDelete(user)

  const [statusFilter, setStatusFilter] = useState('')
  const [riskFilter, setRiskFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [snack, setSnack] = useState('')

  const { data: summary, isLoading: summaryLoading } = useQuery<VMSummary>({
    queryKey: ['vm-summary'],
    queryFn: () => vmApi.getSummary().then((r) => r.data),
  })

  const { data, isLoading, refetch } = useQuery<{ total: number; items: VirtualMachine[] }>({
    queryKey: ['vms', statusFilter, riskFilter],
    queryFn: () => vmApi.list({ status: statusFilter || undefined, risk_level: riskFilter || undefined }).then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (d: object) => vmApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['vms'] }); queryClient.invalidateQueries({ queryKey: ['vm-summary'] }); setSnack('VM oluşturuldu'); closeDialog() },
    onError: (e: any) => setSnack(e.response?.data?.detail || 'Hata oluştu'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, d }: { id: number; d: object }) => vmApi.update(id, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['vms'] }); queryClient.invalidateQueries({ queryKey: ['vm-summary'] }); setSnack('VM güncellendi'); closeDialog() },
    onError: (e: any) => setSnack(e.response?.data?.detail || 'Hata oluştu'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => vmApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['vms'] }); queryClient.invalidateQueries({ queryKey: ['vm-summary'] }); setSnack('VM silindi') },
    onError: (e: any) => setSnack(e.response?.data?.detail || 'Silme başarısız'),
  })

  const filtered = data?.items.filter((vm) =>
    vm.vm_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vm.server_name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const openCreate = () => { setForm({ ...EMPTY_FORM }); setEditId(null); setDialogOpen(true) }
  const openEdit = (vm: VirtualMachine) => {
    setForm({
      vm_name: vm.vm_name,
      server_name: vm.server_name,
      operating_system: vm.operating_system,
      cpu_info: vm.cpu_info || '',
      ram_info: vm.ram_info || '',
      ip_address: vm.ip_address || '',
      last_update_date: vm.last_update_date || '',
      last_backup_date: vm.last_backup_date || '',
      status: vm.status,
      risk_level: vm.risk_level,
      description: vm.description || '',
    })
    setEditId(vm.id)
    setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (!form.vm_name.trim()) return setSnack('VM adı zorunludur')
    if (!form.server_name.trim()) return setSnack('Sunucu adı zorunludur')
    if (!form.operating_system.trim()) return setSnack('İşletim sistemi zorunludur')
    const payload = {
      ...form,
      last_update_date: form.last_update_date || null,
      last_backup_date: form.last_backup_date || null,
    }
    if (editId) updateMutation.mutate({ id: editId, d: payload })
    else createMutation.mutate(payload)
  }

  const handleDelete = (id: number, name: string) => {
    if (confirm(`"${name}" VM'ini silmek istiyor musunuz?`)) deleteMutation.mutate(id)
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Sanal Makine Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">Sanal makine envanterini yönetin</Typography>
        </Box>
        {hasWritePermission && (
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>Yeni VM Ekle</Button>
        )}
      </Box>

      {!hasWritePermission && (
        <Alert severity="info" sx={{ mb: 3 }}>Görüntüleyici rolündesiniz. VM kayıtlarını sadece görüntüleyebilirsiniz.</Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Toplam VM" value={summary?.total_vms ?? '—'} subtitle="Tüm sanal makineler"
            icon={<Computer sx={{ color: 'white', fontSize: 26 }} />} iconBgColor="#1565C0" loading={summaryLoading} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Çalışan VM" value={summary?.running_vms ?? '—'} subtitle="Aktif durumda"
            icon={<Memory sx={{ color: 'white', fontSize: 26 }} />} iconBgColor="#2E7D32" loading={summaryLoading} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Kritik Risk" value={summary?.critical_risk_vms ?? '—'} subtitle="Acil müdahale gerekli"
            icon={<Storage sx={{ color: 'white', fontSize: 26 }} />} iconBgColor="#C62828" loading={summaryLoading} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Yüksek Risk" value={summary?.high_risk_vms ?? '—'} subtitle="Dikkat gerekli"
            icon={<Storage sx={{ color: 'white', fontSize: 26 }} />} iconBgColor="#F57C00" loading={summaryLoading} />
        </Grid>
      </Grid>

      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField size="small" placeholder="VM veya sunucu adı ara..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{ startAdornment: <Search sx={{ color: 'text.secondary', mr: 1 }} /> }} sx={{ minWidth: 250 }} />
          <TextField select size="small" label="Durum" value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)} sx={{ minWidth: 150 }}>
            <MenuItem value="">Tümü</MenuItem>
            {['Çalışıyor', 'Kapalı', 'Bakımda', 'Hata'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Risk Seviyesi" value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)} sx={{ minWidth: 150 }}>
            <MenuItem value="">Tümü</MenuItem>
            {['Düşük', 'Orta', 'Yüksek', 'Kritik'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
          </TextField>
          <IconButton onClick={() => refetch()} color="primary"><Refresh /></IconButton>
        </Box>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>VM Adı</strong></TableCell>
                <TableCell><strong>Sunucu</strong></TableCell>
                <TableCell><strong>İşletim Sistemi</strong></TableCell>
                <TableCell><strong>CPU / RAM</strong></TableCell>
                <TableCell><strong>IP</strong></TableCell>
                <TableCell><strong>Son Güncelleme</strong></TableCell>
                <TableCell align="center"><strong>Durum</strong></TableCell>
                <TableCell align="center"><strong>Risk</strong></TableCell>
                {hasWritePermission && <TableCell align="center"><strong>İşlemler</strong></TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4 }}><CircularProgress /></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">VM bulunamadı</Typography>
                </TableCell></TableRow>
              ) : filtered.map((vm) => (
                <TableRow key={vm.id} hover>
                  <TableCell><Typography variant="body2" fontWeight={600}>{vm.vm_name}</Typography></TableCell>
                  <TableCell><Typography variant="body2" color="text.secondary">{vm.server_name}</Typography></TableCell>
                  <TableCell><Typography variant="body2">{vm.operating_system}</Typography></TableCell>
                  <TableCell><Typography variant="body2">{vm.cpu_info} / {vm.ram_info}</Typography></TableCell>
                  <TableCell><Typography variant="body2" fontFamily="monospace">{vm.ip_address || '—'}</Typography></TableCell>
                  <TableCell><Typography variant="body2">{vm.last_update_date || '—'}</Typography></TableCell>
                  <TableCell align="center"><Chip label={vm.status} size="small" color={statusColors[vm.status]} /></TableCell>
                  <TableCell align="center"><Chip label={vm.risk_level} size="small" color={riskColors[vm.risk_level]} /></TableCell>
                  {hasWritePermission && (
                    <TableCell align="center">
                      <IconButton size="small" onClick={() => openEdit(vm)}><Edit fontSize="small" /></IconButton>
                      {hasDeletePermission && (
                        <IconButton size="small" color="error" onClick={() => handleDelete(vm.id, vm.vm_name)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {editId ? 'VM Düzenle' : 'Yeni VM Ekle'}
          <IconButton onClick={closeDialog} size="small"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ pt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField label="VM Adı *" fullWidth size="small" value={form.vm_name}
                onChange={(e) => setForm({ ...form, vm_name: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Sunucu Adı *" fullWidth size="small" value={form.server_name}
                onChange={(e) => setForm({ ...form, server_name: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="İşletim Sistemi *" fullWidth size="small" value={form.operating_system}
                onChange={(e) => setForm({ ...form, operating_system: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="IP Adresi" fullWidth size="small" value={form.ip_address}
                onChange={(e) => setForm({ ...form, ip_address: e.target.value })} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField label="CPU" fullWidth size="small" placeholder="4 vCPU" value={form.cpu_info}
                onChange={(e) => setForm({ ...form, cpu_info: e.target.value })} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField label="RAM" fullWidth size="small" placeholder="16 GB" value={form.ram_info}
                onChange={(e) => setForm({ ...form, ram_info: e.target.value })} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField select label="Durum" fullWidth size="small" value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as VMStatus })}>
                {['Çalışıyor', 'Kapalı', 'Bakımda', 'Hata'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField select label="Risk Seviyesi" fullWidth size="small" value={form.risk_level}
                onChange={(e) => setForm({ ...form, risk_level: e.target.value as VMRiskLevel })}>
                {['Düşük', 'Orta', 'Yüksek', 'Kritik'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Son Güncelleme Tarihi" fullWidth size="small" type="date"
                InputLabelProps={{ shrink: true }} value={form.last_update_date}
                onChange={(e) => setForm({ ...form, last_update_date: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Son Yedekleme Tarihi" fullWidth size="small" type="date"
                InputLabelProps={{ shrink: true }} value={form.last_backup_date}
                onChange={(e) => setForm({ ...form, last_backup_date: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Açıklama" fullWidth size="small" multiline rows={2} value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
