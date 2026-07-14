'use client'

import { useState, useMemo } from 'react'
import {
  Box, Typography, Button, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, IconButton, TextField, MenuItem,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  Snackbar, Tooltip, Popover, Checkbox, FormControlLabel,
} from '@mui/material'
import {
  Add, Edit, Delete, Refresh, Search, Close, KeyboardArrowDown, ClearAll,
  BugReport, LockPerson, CloudOff, VpnKey, Policy, Email, Help,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { canWrite, canDelete } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface UserBrief { id: number; username: string; full_name: string | null }
interface Incident {
  id: number; incident_type: string; title: string; description: string | null
  severity: string; status: string; assigned_to: number | null
  response_team: string | null; resolution_notes: string | null
  resolved_at: string | null; reporter: UserBrief | null
  assignee: UserBrief | null; created_at: string; updated_at: string
}
interface IncidentSummary {
  total: number; new_count: number; investigating: number
  resolved_count: number; critical_count: number; high_count: number
  by_type: Record<string, number>
}

// ---------------------------------------------------------------------------
// Sabitler
// ---------------------------------------------------------------------------
const TYPE_OPTIONS = [
  { value: 'cyber_attack',        label: 'Siber Saldırı',       icon: <BugReport fontSize="small"/> },
  { value: 'data_breach',         label: 'Veri İhlali',          icon: <LockPerson fontSize="small"/> },
  { value: 'service_outage',      label: 'Servis Kesintisi',     icon: <CloudOff fontSize="small"/> },
  { value: 'unauthorized_access', label: 'Yetkisiz Erişim',      icon: <VpnKey fontSize="small"/> },
  { value: 'malware',             label: 'Kötü Amaçlı Yazılım',  icon: <Policy fontSize="small"/> },
  { value: 'phishing',            label: 'Kimlik Avı',           icon: <Email fontSize="small"/> },
  { value: 'other',               label: 'Diğer',                icon: <Help fontSize="small"/> },
]
const SEVERITY_OPTIONS = [
  { value: 'critical', label: 'Kritik',   color: 'error'   as const },
  { value: 'high',     label: 'Yüksek',   color: 'warning' as const },
  { value: 'medium',   label: 'Orta',     color: 'info'    as const },
  { value: 'low',      label: 'Düşük',    color: 'default' as const },
]
const STATUS_OPTIONS = [
  { value: 'new',           label: 'Yeni',          color: '#3b82f6' },
  { value: 'investigating', label: 'İnceleniyor',   color: '#f59e0b' },
  { value: 'contained',     label: 'Kontrol Altında', color: '#8b5cf6' },
  { value: 'resolved',      label: 'Çözüldü',       color: '#22c55e' },
  { value: 'closed',        label: 'Kapatıldı',     color: '#6b7280' },
]

const sevColor: Record<string,'error'|'warning'|'info'|'default'> = {
  critical:'error', high:'warning', medium:'info', low:'default'
}
const sevLabel: Record<string,string> = { critical:'Kritik', high:'Yüksek', medium:'Orta', low:'Düşük' }
const typeLabel: Record<string,string> = Object.fromEntries(TYPE_OPTIONS.map(o=>[o.value,o.label]))
const statusInfo = Object.fromEntries(STATUS_OPTIONS.map(o=>[o.value,o]))

const EMPTY_FORM = {
  incident_type:'cyber_attack', title:'', description:'', severity:'high',
  status:'new', response_team:'', resolution_notes:'',
}

// ---------------------------------------------------------------------------
// Filtre dropdown
// ---------------------------------------------------------------------------
function FilterDropdown({ label, options, selected, onChange }: {
  label: string; options: {value:string;label:string}[]; selected: string[]
  onChange: (v:string, c:boolean) => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement|null>(null)
  return (
    <>
      <Button variant={selected.length>0?'contained':'outlined'} size="small"
        endIcon={<KeyboardArrowDown sx={{fontSize:'16px !important'}}/>}
        onClick={e=>setAnchor(e.currentTarget)}
        sx={{borderRadius:5,textTransform:'none',fontSize:13,px:2,height:34,
          ...(selected.length===0&&{borderColor:'rgba(255,255,255,0.2)',color:'text.secondary'})}}>
        {label}
        {selected.length>0&&<Chip label={selected.length} size="small"
          sx={{ml:1,height:16,fontSize:10,bgcolor:'rgba(255,255,255,0.25)',color:'inherit'}}/>}
      </Button>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={()=>setAnchor(null)}
        anchorOrigin={{vertical:'bottom',horizontal:'left'}}
        PaperProps={{sx:{mt:0.5,minWidth:180,bgcolor:'background.paper',border:'1px solid rgba(255,255,255,0.1)'}}}>
        <Box sx={{py:1}}>
          {options.map(opt=>(
            <FormControlLabel key={opt.value}
              control={<Checkbox size="small" checked={selected.includes(opt.value)}
                onChange={e=>onChange(opt.value,e.target.checked)} sx={{py:0.5,pl:1.5}}/>}
              label={<Typography variant="body2" sx={{fontSize:13}}>{opt.label}</Typography>}
              sx={{display:'flex',mx:0,pr:2}}/>
          ))}
        </Box>
      </Popover>
    </>
  )
}

// ---------------------------------------------------------------------------
// Özet kartlar
// ---------------------------------------------------------------------------
function SummaryCards({ s, loading }: { s?: IncidentSummary; loading: boolean }) {
  const cards = [
    { label:'Toplam Olay',   value:s?.total,           color:'#3b82f6' },
    { label:'Yeni / Aktif',  value:(s?.new_count??0)+(s?.investigating??0), color:'#f59e0b' },
    { label:'Kritik',        value:s?.critical_count,  color:'#ef4444' },
    { label:'Çözüldü',       value:s?.resolved_count,  color:'#22c55e' },
  ]
  return (
    <Box sx={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:2,mb:3}}>
      {cards.map(c=>(
        <Card key={c.label}>
          <CardContent sx={{py:2}}>
            <Typography variant="caption" color="text.secondary">{c.label}</Typography>
            <Typography variant="h4" fontWeight={700} sx={{color:c.color,mt:0.5}}>
              {loading?'—':c.value??0}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Ana Sayfa
// ---------------------------------------------------------------------------
export default function IncidentsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const hasWrite = canWrite(user)
  const hasDelete = canDelete(user)

  const [search, setSearch] = useState('')
  const [sevFilter, setSevFilter] = useState<string[]>([])
  const [statusFilter, setStatusFilter] = useState<string[]>([])
  const [typeFilter, setTypeFilter] = useState<string[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<number|null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [snack, setSnack] = useState('')
  const [snackSev, setSnackSev] = useState<'success'|'error'|'info'|'warning'>('info')

  const showSnack = (msg: string, sev: typeof snackSev = 'info') => { setSnack(msg); setSnackSev(sev) }

  const { data, isLoading, refetch } = useQuery<{ total: number; items: Incident[] }>({
    queryKey: ['incidents'],
    queryFn: () => api.get('/incidents').then(r => r.data),
  })
  const { data: summary, isLoading: sumLoading } = useQuery<IncidentSummary>({
    queryKey: ['incidents-summary'],
    queryFn: () => api.get('/incidents/summary').then(r => r.data),
  })

  const totalFilters = sevFilter.length + statusFilter.length + typeFilter.length

  const filtered = useMemo(() => {
    return (data?.items ?? []).filter(i => {
      if (search && !i.title.toLowerCase().includes(search.toLowerCase())) return false
      if (sevFilter.length && !sevFilter.includes(i.severity)) return false
      if (statusFilter.length && !statusFilter.includes(i.status)) return false
      if (typeFilter.length && !typeFilter.includes(i.incident_type)) return false
      return true
    })
  }, [data, search, sevFilter, statusFilter, typeFilter])

  const createMut = useMutation({
    mutationFn: (d: object) => api.post('/incidents', d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['incidents'] }); queryClient.invalidateQueries({ queryKey: ['incidents-summary'] }); showSnack('Olay oluşturuldu', 'success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const updateMut = useMutation({
    mutationFn: ({ id, d }: { id: number; d: object }) => api.put(`/incidents/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['incidents'] }); showSnack('Güncellendi', 'success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.delete(`/incidents/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['incidents'] }); queryClient.invalidateQueries({ queryKey: ['incidents-summary'] }); showSnack('Silindi', 'success') },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })

  const openCreate = () => { setForm({ ...EMPTY_FORM }); setEditId(null); setDialogOpen(true) }
  const openEdit = (i: Incident) => {
    setForm({ incident_type: i.incident_type, title: i.title, description: i.description || '',
      severity: i.severity, status: i.status, response_team: i.response_team || '',
      resolution_notes: i.resolution_notes || '' })
    setEditId(i.id); setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }
  const handleSubmit = () => {
    if (!form.title.trim()) return showSnack('Başlık zorunludur', 'error')
    if (editId) updateMut.mutate({ id: editId, d: form })
    else createMut.mutate(form)
  }
  const isSaving = createMut.isPending || updateMut.isPending

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Olay Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">Güvenlik olaylarını kayıt altına alın ve takip edin</Typography>
        </Box>
        {hasWrite && <Button variant="contained" startIcon={<Add/>} onClick={openCreate}>Olay Bildir</Button>}
      </Box>

      <SummaryCards s={summary} loading={sumLoading} />

      {/* Filtre çubuğu */}
      <Card sx={{ p:2, mb:3 }}>
        <Box sx={{ display:'flex', gap:2, alignItems:'center', mb:1.5 }}>
          <TextField size="small" placeholder="Olay başlığı ara..." value={search}
            onChange={e => setSearch(e.target.value)}
            slotProps={{ input:{ startAdornment:<Search sx={{ color:'text.secondary', mr:1 }}/> } }}
            sx={{ minWidth:280 }}/>
          <IconButton onClick={() => refetch()} color="primary"><Refresh/></IconButton>
          {totalFilters > 0 && (
            <Chip label={`${totalFilters} filtre`}
              onDelete={() => { setSevFilter([]); setStatusFilter([]); setTypeFilter([]) }}
              deleteIcon={<ClearAll/>} color="primary" variant="outlined" size="small"/>
          )}
        </Box>
        <Box sx={{ display:'flex', gap:1, flexWrap:'wrap' }}>
          <FilterDropdown label="Olay Tipi" options={TYPE_OPTIONS} selected={typeFilter}
            onChange={(v,c) => setTypeFilter(p => c ? [...p,v] : p.filter(x=>x!==v))}/>
          <FilterDropdown label="Şiddet" options={SEVERITY_OPTIONS} selected={sevFilter}
            onChange={(v,c) => setSevFilter(p => c ? [...p,v] : p.filter(x=>x!==v))}/>
          <FilterDropdown label="Durum" options={STATUS_OPTIONS.map(o=>({value:o.value,label:o.label}))} selected={statusFilter}
            onChange={(v,c) => setStatusFilter(p => c ? [...p,v] : p.filter(x=>x!==v))}/>
        </Box>
        {totalFilters > 0 && (
          <Box sx={{ display:'flex', gap:0.75, flexWrap:'wrap', mt:1.5, pt:1.5, borderTop:'1px solid rgba(255,255,255,0.07)' }}>
            {[...typeFilter.map(v=>({k:'Tip',v,set:setTypeFilter})),
              ...sevFilter.map(v=>({k:'Şiddet',v,set:setSevFilter})),
              ...statusFilter.map(v=>({k:'Durum',v,set:setStatusFilter}))
            ].map(({k,v,set}) => (
              <Chip key={`${k}-${v}`} label={`${k}: ${typeLabel[v]||sevLabel[v]||statusInfo[v]?.label||v}`}
                size="small" onDelete={() => set((p:string[]) => p.filter(x=>x!==v))} sx={{ fontSize:11 }}/>
            ))}
          </Box>
        )}
      </Card>

      <Typography variant="caption" color="text.secondary" sx={{ mb:1, display:'block' }}>
        {filtered.length} olay gösteriliyor{data?.total !== filtered.length ? ` (toplam ${data?.total})` : ''}
      </Typography>

      {/* Tablo */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Başlık</strong></TableCell>
                <TableCell><strong>Tip</strong></TableCell>
                <TableCell align="center"><strong>Şiddet</strong></TableCell>
                <TableCell align="center"><strong>Durum</strong></TableCell>
                <TableCell><strong>Bildiren</strong></TableCell>
                <TableCell><strong>Atanan</strong></TableCell>
                <TableCell><strong>Tarih</strong></TableCell>
                {hasWrite && <TableCell align="center"><strong>İşlemler</strong></TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py:4 }}><CircularProgress/></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py:4 }}>
                  <Typography color="text.secondary">
                    {totalFilters > 0 ? 'Filtreyle eşleşen olay bulunamadı.' : 'Henüz olay kaydedilmemiş.'}
                  </Typography>
                </TableCell></TableRow>
              ) : filtered.map(inc => {
                const si = statusInfo[inc.status]
                return (
                  <TableRow key={inc.id} hover>
                    <TableCell>
                      <Box sx={{ display:'flex', alignItems:'center', gap:1 }}>
                        <Box sx={{ color:'text.secondary' }}>
                          {TYPE_OPTIONS.find(o=>o.value===inc.incident_type)?.icon}
                        </Box>
                        <Typography variant="body2" fontWeight={600}>{inc.title}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={typeLabel[inc.incident_type]??inc.incident_type} size="small" variant="outlined"/>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={sevLabel[inc.severity]} size="small" color={sevColor[inc.severity]}/>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={si?.label??inc.status} size="small"
                        sx={{ bgcolor:`${si?.color}22`, color:si?.color, border:`1px solid ${si?.color}44`, fontWeight:600 }}/>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{inc.reporter?.full_name||inc.reporter?.username||'—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{inc.assignee?.full_name||inc.assignee?.username||'—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize:12 }}>
                        {new Date(inc.created_at).toLocaleDateString('tr-TR')}
                      </Typography>
                    </TableCell>
                    {hasWrite && (
                      <TableCell align="center">
                        <Tooltip title="Düzenle">
                          <IconButton size="small" onClick={()=>openEdit(inc)}><Edit fontSize="small"/></IconButton>
                        </Tooltip>
                        {hasDelete && (
                          <Tooltip title="Sil">
                            <IconButton size="small" color="error"
                              onClick={()=>{ if(confirm(`"${inc.title}" silinsin mi?`)) deleteMut.mutate(inc.id) }}>
                              <Delete fontSize="small"/>
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Form Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          {editId ? 'Olay Düzenle' : 'Olay Bildir'}
          <IconButton onClick={closeDialog} size="small"><Close/></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2, pt:1 }}>
            <TextField label="Başlık *" fullWidth size="small" value={form.title}
              onChange={e=>setForm({...form,title:e.target.value})} sx={{ gridColumn:'1 / -1' }}/>
            <TextField select label="Olay Tipi *" fullWidth size="small" value={form.incident_type}
              onChange={e=>setForm({...form,incident_type:e.target.value})}>
              {TYPE_OPTIONS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>
            <TextField select label="Şiddet *" fullWidth size="small" value={form.severity}
              onChange={e=>setForm({...form,severity:e.target.value})}>
              {SEVERITY_OPTIONS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>
            <TextField select label="Durum" fullWidth size="small" value={form.status}
              onChange={e=>setForm({...form,status:e.target.value})}>
              {STATUS_OPTIONS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>
            <TextField label="Müdahale Ekibi" fullWidth size="small" value={form.response_team}
              placeholder="Ad Soyad, Ad Soyad..."
              onChange={e=>setForm({...form,response_team:e.target.value})}/>
            <TextField label="Açıklama" fullWidth size="small" multiline rows={3} value={form.description}
              onChange={e=>setForm({...form,description:e.target.value})} sx={{ gridColumn:'1 / -1' }}/>
            <TextField label="Çözüm Notları" fullWidth size="small" multiline rows={2} value={form.resolution_notes}
              onChange={e=>setForm({...form,resolution_notes:e.target.value})} sx={{ gridColumn:'1 / -1' }}/>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px:3, pb:2 }}>
          <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSaving}
            startIcon={isSaving?<CircularProgress size={16}/>:undefined}>
            {editId?'Güncelle':'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={()=>setSnack('')}
        anchorOrigin={{ vertical:'bottom', horizontal:'center' }}>
        <Alert severity={snackSev} onClose={()=>setSnack('')}>{snack}</Alert>
      </Snackbar>
    </Box>
  )
}
