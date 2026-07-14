'use client'

import { useState, useMemo } from 'react'
import {
  Box, Typography, Button, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, IconButton, TextField, MenuItem,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  Snackbar, Tooltip, Popover, Checkbox, FormControlLabel,
} from '@mui/material'
import {
  Add, Edit, Delete, Refresh, Search, Close, Storage, Router,
  Computer, Dns, Dataset, PhoneAndroid, Cloud, Build, KeyboardArrowDown,
  ClearAll,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { assetApi } from '@/lib/api'
import { Asset, AssetSummary } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { canWrite, canDelete } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Sabitler
// ---------------------------------------------------------------------------
const ASSET_TYPE_OPTIONS = [
  { value: 'server',         label: 'Sunucu',            icon: <Dns fontSize="small"/> },
  { value: 'scada',          label: 'SCADA/ICS',         icon: <Build fontSize="small"/> },
  { value: 'software',       label: 'Yazılım',           icon: <Computer fontSize="small"/> },
  { value: 'network_device', label: 'Ağ Cihazı',         icon: <Router fontSize="small"/> },
  { value: 'data',           label: 'Veri Varlığı',      icon: <Dataset fontSize="small"/> },
  { value: 'workstation',    label: 'İş İstasyonu',      icon: <Computer fontSize="small"/> },
  { value: 'mobile',         label: 'Mobil Cihaz',       icon: <PhoneAndroid fontSize="small"/> },
  { value: 'cloud',          label: 'Bulut Servisi',     icon: <Cloud fontSize="small"/> },
  { value: 'other',          label: 'Diğer',             icon: <Storage fontSize="small"/> },
]

const CRITICALITY_OPTIONS = [
  { value: 'critical', label: 'Kritik',   color: 'error'   as const },
  { value: 'high',     label: 'Yüksek',   color: 'warning' as const },
  { value: 'medium',   label: 'Orta',     color: 'info'    as const },
  { value: 'low',      label: 'Düşük',    color: 'default' as const },
]

const criticalityColor: Record<string, 'error'|'warning'|'info'|'default'> = {
  critical: 'error', high: 'warning', medium: 'info', low: 'default',
}
const criticalityLabel: Record<string, string> = {
  critical: 'Kritik', high: 'Yüksek', medium: 'Orta', low: 'Düşük',
}
const typeLabel: Record<string, string> = Object.fromEntries(
  ASSET_TYPE_OPTIONS.map(o => [o.value, o.label])
)

const EMPTY_FORM = {
  asset_type: 'server',
  name: '',
  description: '',
  location: '',
  criticality: 'medium',
  owner_id: '',
}

// ---------------------------------------------------------------------------
// Özet kartlar
// ---------------------------------------------------------------------------
function SummaryCards({ summary, isLoading }: { summary?: AssetSummary; isLoading: boolean }) {
  const cards = [
    { label: 'Toplam Varlık',  value: summary?.total,          color: '#3b82f6' },
    { label: 'Kritik',         value: summary?.critical_count, color: '#ef4444' },
    { label: 'Yüksek',         value: summary?.high_count,     color: '#f59e0b' },
    { label: 'Orta / Düşük',   value: (summary?.medium_count ?? 0) + (summary?.low_count ?? 0), color: '#22c55e' },
  ]
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 2, mb: 3 }}>
      {cards.map(c => (
        <Card key={c.label}>
          <CardContent sx={{ py: 2 }}>
            <Typography variant="caption" color="text.secondary">{c.label}</Typography>
            <Typography variant="h4" fontWeight={700} sx={{ color: c.color, mt: 0.5 }}>
              {isLoading ? '—' : c.value ?? 0}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Filtre dropdown
// ---------------------------------------------------------------------------
function FilterDropdown({ label, options, selected, onChange }: {
  label: string
  options: { value: string; label: string }[]
  selected: string[]
  onChange: (val: string, checked: boolean) => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement|null>(null)
  return (
    <>
      <Button
        variant={selected.length > 0 ? 'contained' : 'outlined'}
        size="small"
        endIcon={<KeyboardArrowDown sx={{ fontSize: '16px !important' }} />}
        onClick={e => setAnchor(e.currentTarget)}
        sx={{ borderRadius: 5, textTransform: 'none', fontSize: 13, px: 2, height: 34,
          ...(selected.length === 0 && { borderColor: 'rgba(255,255,255,0.2)', color: 'text.secondary' }) }}
      >
        {label}
        {selected.length > 0 && (
          <Chip label={selected.length} size="small" sx={{ ml:1, height:16, fontSize:10, bgcolor:'rgba(255,255,255,0.25)', color:'inherit' }}/>
        )}
      </Button>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical:'bottom', horizontal:'left' }}
        PaperProps={{ sx:{ mt:0.5, minWidth:180, bgcolor:'background.paper', border:'1px solid rgba(255,255,255,0.1)' } }}>
        <Box sx={{ py:1 }}>
          {options.map(opt => (
            <FormControlLabel key={opt.value}
              control={<Checkbox size="small" checked={selected.includes(opt.value)}
                onChange={e => onChange(opt.value, e.target.checked)} sx={{ py:0.5, pl:1.5 }}/>}
              label={<Typography variant="body2" sx={{ fontSize:13 }}>{opt.label}</Typography>}
              sx={{ display:'flex', mx:0, pr:2 }}/>
          ))}
        </Box>
      </Popover>
    </>
  )
}

// ---------------------------------------------------------------------------
// Ana sayfa
// ---------------------------------------------------------------------------
export default function AssetsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const hasWrite = canWrite(user)
  const hasDelete = canDelete(user)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string[]>([])
  const [critFilter, setCritFilter] = useState<string[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<number|null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [snack, setSnack] = useState('')
  const [snackSev, setSnackSev] = useState<'success'|'error'|'info'|'warning'>('info')

  const showSnack = (msg: string, sev: typeof snackSev = 'info') => { setSnack(msg); setSnackSev(sev) }

  const { data, isLoading, refetch } = useQuery<{ total: number; items: Asset[] }>({
    queryKey: ['assets'],
    queryFn: () => assetApi.list({}).then(r => r.data),
  })

  const { data: summary, isLoading: summaryLoading } = useQuery<AssetSummary>({
    queryKey: ['assets-summary'],
    queryFn: () => assetApi.getSummary().then(r => r.data),
  })

  const totalActiveFilters = typeFilter.length + critFilter.length

  const filtered = useMemo(() => {
    return (data?.items ?? []).filter(a => {
      if (search && !a.name.toLowerCase().includes(search.toLowerCase()) &&
          !(a.location ?? '').toLowerCase().includes(search.toLowerCase())) return false
      if (typeFilter.length && !typeFilter.includes(a.asset_type)) return false
      if (critFilter.length && !critFilter.includes(a.criticality)) return false
      return true
    })
  }, [data, search, typeFilter, critFilter])

  const createMut = useMutation({
    mutationFn: (d: object) => assetApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['assets'] }); queryClient.invalidateQueries({ queryKey: ['assets-summary'] }); showSnack('Varlık oluşturuldu', 'success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const updateMut = useMutation({
    mutationFn: ({ id, d }: { id: number; d: object }) => assetApi.update(id, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['assets'] }); showSnack('Güncellendi', 'success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const deleteMut = useMutation({
    mutationFn: (id: number) => assetApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['assets'] }); queryClient.invalidateQueries({ queryKey: ['assets-summary'] }); showSnack('Silindi', 'success') },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })

  const openCreate = () => { setForm({ ...EMPTY_FORM }); setEditId(null); setDialogOpen(true) }
  const openEdit = (a: Asset) => {
    setForm({ asset_type: a.asset_type, name: a.name, description: a.description || '',
      location: a.location || '', criticality: a.criticality, owner_id: String(a.owner?.id || '') })
    setEditId(a.id); setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (!form.name.trim()) return showSnack('Varlık adı zorunludur', 'error')
    const payload = { ...form, owner_id: form.owner_id ? Number(form.owner_id) : null }
    if (editId) updateMut.mutate({ id: editId, d: payload })
    else createMut.mutate(payload)
  }

  const handleDelete = (id: number, name: string) => {
    if (confirm(`"${name}" varlığını silmek istiyor musunuz?`)) deleteMut.mutate(id)
  }

  const isSaving = createMut.isPending || updateMut.isPending

  return (
    <Box>
      {/* Başlık */}
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Varlık Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">Kurumsal BT ve OT varlıklarını yönetin</Typography>
        </Box>
        {hasWrite && (
          <Button variant="contained" startIcon={<Add/>} onClick={openCreate}>Yeni Varlık</Button>
        )}
      </Box>

      {!hasWrite && <Alert severity="info" sx={{ mb:3 }}>Görüntüleyici rolündesiniz.</Alert>}

      {/* Özet kartlar */}
      <SummaryCards summary={summary} isLoading={summaryLoading} />

      {/* Filtre çubuğu */}
      <Card sx={{ p:2, mb:3 }}>
        <Box sx={{ display:'flex', gap:2, alignItems:'center', mb:1.5 }}>
          <TextField size="small" placeholder="Varlık adı veya lokasyon ara..." value={search}
            onChange={e => setSearch(e.target.value)}
            slotProps={{ input:{ startAdornment:<Search sx={{ color:'text.secondary', mr:1 }}/> } }}
            sx={{ minWidth:300 }}/>
          <IconButton onClick={() => refetch()} color="primary"><Refresh/></IconButton>
          {totalActiveFilters > 0 && (
            <Chip label={`${totalActiveFilters} filtre`}
              onDelete={() => { setTypeFilter([]); setCritFilter([]) }}
              deleteIcon={<ClearAll/>} color="primary" variant="outlined" size="small"/>
          )}
        </Box>
        <Box sx={{ display:'flex', gap:1, flexWrap:'wrap' }}>
          <FilterDropdown label="Varlık Tipi" options={ASSET_TYPE_OPTIONS} selected={typeFilter}
            onChange={(v, c) => setTypeFilter(p => c ? [...p, v] : p.filter(x => x !== v))}/>
          <FilterDropdown label="Kritiklik" options={CRITICALITY_OPTIONS} selected={critFilter}
            onChange={(v, c) => setCritFilter(p => c ? [...p, v] : p.filter(x => x !== v))}/>
        </Box>
        {totalActiveFilters > 0 && (
          <Box sx={{ display:'flex', gap:0.75, flexWrap:'wrap', mt:1.5, pt:1.5, borderTop:'1px solid rgba(255,255,255,0.07)' }}>
            {typeFilter.map(v => (
              <Chip key={v} label={`Tip: ${typeLabel[v]}`} size="small" onDelete={() => setTypeFilter(p => p.filter(x => x !== v))} sx={{ fontSize:11 }}/>
            ))}
            {critFilter.map(v => (
              <Chip key={v} label={`Kritiklik: ${criticalityLabel[v]}`} size="small" onDelete={() => setCritFilter(p => p.filter(x => x !== v))} sx={{ fontSize:11 }}/>
            ))}
          </Box>
        )}
      </Card>

      <Typography variant="caption" color="text.secondary" sx={{ mb:1, display:'block' }}>
        {filtered.length} varlık gösteriliyor{data?.total !== filtered.length ? ` (toplam ${data?.total})` : ''}
      </Typography>

      {/* Tablo */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Varlık Adı</strong></TableCell>
                <TableCell><strong>Tip</strong></TableCell>
                <TableCell><strong>Kritiklik</strong></TableCell>
                <TableCell><strong>Lokasyon</strong></TableCell>
                <TableCell><strong>Sahip</strong></TableCell>
                <TableCell><strong>Açıklama</strong></TableCell>
                {hasWrite && <TableCell align="center"><strong>İşlemler</strong></TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py:4 }}><CircularProgress/></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py:4 }}>
                  <Typography color="text.secondary">
                    {totalActiveFilters > 0 ? 'Filtreyle eşleşen varlık bulunamadı.' : 'Henüz varlık eklenmemiş.'}
                  </Typography>
                </TableCell></TableRow>
              ) : filtered.map(a => (
                <TableRow key={a.id} hover>
                  <TableCell>
                    <Box sx={{ display:'flex', alignItems:'center', gap:1 }}>
                      <Box sx={{ color:'text.secondary' }}>
                        {ASSET_TYPE_OPTIONS.find(o => o.value === a.asset_type)?.icon}
                      </Box>
                      <Typography variant="body2" fontWeight={600}>{a.name}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip label={typeLabel[a.asset_type] ?? a.asset_type} size="small" variant="outlined"/>
                  </TableCell>
                  <TableCell>
                    <Chip label={criticalityLabel[a.criticality]} size="small"
                      color={criticalityColor[a.criticality]}/>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">{a.location || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{a.owner?.full_name || a.owner?.username || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth:200 }}>
                      {a.description || '—'}
                    </Typography>
                  </TableCell>
                  {hasWrite && (
                    <TableCell align="center">
                      <Tooltip title="Düzenle">
                        <IconButton size="small" onClick={() => openEdit(a)}><Edit fontSize="small"/></IconButton>
                      </Tooltip>
                      {hasDelete && (
                        <Tooltip title="Sil">
                          <IconButton size="small" color="error" onClick={() => handleDelete(a.id, a.name)}>
                            <Delete fontSize="small"/>
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Form Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          {editId ? 'Varlık Düzenle' : 'Yeni Varlık'}
          <IconButton onClick={closeDialog} size="small"><Close/></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2, pt:1 }}>
            <TextField label="Varlık Adı *" fullWidth size="small" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} sx={{ gridColumn:'1 / -1' }}/>
            <TextField select label="Varlık Tipi *" fullWidth size="small" value={form.asset_type}
              onChange={e => setForm({ ...form, asset_type: e.target.value })}>
              {ASSET_TYPE_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>
            <TextField select label="Kritiklik *" fullWidth size="small" value={form.criticality}
              onChange={e => setForm({ ...form, criticality: e.target.value })}>
              {CRITICALITY_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>
            <TextField label="Lokasyon" fullWidth size="small" value={form.location}
              onChange={e => setForm({ ...form, location: e.target.value })} sx={{ gridColumn:'1 / -1' }}/>
            <TextField label="Açıklama" fullWidth size="small" multiline rows={3} value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} sx={{ gridColumn:'1 / -1' }}/>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px:3, pb:2 }}>
          <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSaving}
            startIcon={isSaving ? <CircularProgress size={16}/> : undefined}>
            {editId ? 'Güncelle' : 'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={() => setSnack('')}
        anchorOrigin={{ vertical:'bottom', horizontal:'center' }}>
        <Alert severity={snackSev} onClose={() => setSnack('')}>{snack}</Alert>
      </Snackbar>
    </Box>
  )
}
