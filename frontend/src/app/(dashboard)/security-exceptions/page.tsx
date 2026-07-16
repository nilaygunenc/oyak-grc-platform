'use client'

import { useState, useMemo } from 'react'
import {
  Box, Typography, Button, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, IconButton, TextField, MenuItem,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  Snackbar, Tooltip,
} from '@mui/material'
import { Add, Edit, Delete, Refresh, Search, Close, CheckCircle, Cancel } from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { securityExceptionApi } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { canWrite, canDelete } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface SecurityException {
  id: number
  title: string; description: string | null; exception_type: string
  affected_asset: string | null; affected_control: string | null
  status: string; risk_level: string | null
  owner_id: number | null; approver_id: number | null; approved_by_name: string | null
  residual_risk: string | null; compensating_controls: string | null
  request_date: string | null; approval_date: string | null
  expiry_date: string | null; review_date: string | null; closure_date: string | null
  approval_notes: string | null; review_notes: string | null
  owner: { id: number; username: string; full_name: string | null } | null
  approver: { id: number; username: string; full_name: string | null } | null
  created_at: string; updated_at: string
}
interface Summary {
  total: number; pending_approval: number; approved: number
  expired: number; due_review: number
  by_risk_level: Record<string, number>
}

// ---------------------------------------------------------------------------
// Sabitler
// ---------------------------------------------------------------------------
const TYPE_OPTS = [
  { value: 'policy_deviation',     label: 'Politika Sapması' },
  { value: 'control_waiver',       label: 'Kontrol Muafiyeti' },
  { value: 'temporary_workaround', label: 'Geçici Çözüm' },
  { value: 'risk_acceptance',      label: 'Risk Kabulü' },
]
const STATUS_OPTS = [
  { value: 'draft',             label: 'Taslak',         color: 'default'  as const },
  { value: 'pending_approval',  label: 'Onay Bekliyor',  color: 'warning'  as const },
  { value: 'approved',          label: 'Onaylandı',      color: 'success'  as const },
  { value: 'rejected',          label: 'Reddedildi',     color: 'error'    as const },
  { value: 'expired',           label: 'Süresi Doldu',   color: 'error'    as const },
  { value: 'closed',            label: 'Kapatıldı',      color: 'default'  as const },
]
const RISK_OPTS = [
  { value: 'critical', label: 'Kritik',   color: 'error'   as const },
  { value: 'high',     label: 'Yüksek',   color: 'warning' as const },
  { value: 'medium',   label: 'Orta',     color: 'info'    as const },
  { value: 'low',      label: 'Düşük',    color: 'default' as const },
]
const typeLabel  = Object.fromEntries(TYPE_OPTS.map(o=>[o.value,o.label]))
const statusInfo = Object.fromEntries(STATUS_OPTS.map(o=>[o.value,o]))
const riskInfo   = Object.fromEntries(RISK_OPTS.map(o=>[o.value,o]))

const EMPTY: Partial<SecurityException> = {
  title:'', description:'', exception_type:'policy_deviation',
  affected_asset:'', affected_control:'',
  status:'draft', risk_level:'medium',
  residual_risk:'', compensating_controls:'',
  request_date:'', expiry_date:'', review_date:'',
}

// ---------------------------------------------------------------------------
// Ana Sayfa
// ---------------------------------------------------------------------------
export default function SecurityExceptionsPage() {
  const queryClient = useQueryClient()
  const { user }    = useAuth()
  const hasWrite    = canWrite(user)
  const hasDelete   = canDelete(user)
  const isManager   = user?.role === 'admin' || user?.role === 'grc_manager'

  const [search, setSearch]         = useState('')
  const [statusF, setStatusF]       = useState('')
  const [riskF,   setRiskF]         = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId]         = useState<number|null>(null)
  const [form, setForm]             = useState<Partial<SecurityException>>({ ...EMPTY })
  const [snack, setSnack]           = useState('')
  const [snackSev, setSnackSev]     = useState<'success'|'error'|'info'>('info')
  const [approveDialog, setApproveDialog] = useState<{open:boolean;id:number|null;action:'approve'|'reject'}>({open:false,id:null,action:'approve'})
  const [approveNote, setApproveNote] = useState('')

  const show = (msg: string, sev: typeof snackSev = 'info') => { setSnack(msg); setSnackSev(sev) }

  const { data, isLoading, refetch } = useQuery<{ total: number; items: SecurityException[] }>({
    queryKey: ['security-exceptions', statusF, riskF],
    queryFn: () => securityExceptionApi.list({ status: statusF||undefined, risk_level: riskF||undefined }).then(r=>r.data),
  })
  const { data: summary } = useQuery<Summary>({
    queryKey: ['security-exceptions-summary'],
    queryFn: () => securityExceptionApi.getSummary().then(r=>r.data),
  })

  const filtered = useMemo(() =>
    (data?.items??[]).filter(e => !search || e.title.toLowerCase().includes(search.toLowerCase()))
  , [data, search])

  const createMut = useMutation({
    mutationFn: (d: object) => securityExceptionApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({queryKey:['security-exceptions']}); queryClient.invalidateQueries({queryKey:['security-exceptions-summary']}); show('Oluşturuldu','success'); closeDialog() },
    onError: (e:any) => show(e.response?.data?.detail||'Hata','error'),
  })
  const updateMut = useMutation({
    mutationFn: ({id,d}:{id:number;d:object}) => securityExceptionApi.update(id,d),
    onSuccess: () => { queryClient.invalidateQueries({queryKey:['security-exceptions']}); show('Güncellendi','success'); closeDialog() },
    onError: (e:any) => show(e.response?.data?.detail||'Hata','error'),
  })
  const approveMut = useMutation({
    mutationFn: ({id,notes,action}:{id:number;notes:string;action:'approve'|'reject'}) =>
      action==='approve' ? securityExceptionApi.approve(id,notes) : securityExceptionApi.reject(id,notes),
    onSuccess: (_,vars) => { queryClient.invalidateQueries({queryKey:['security-exceptions']}); queryClient.invalidateQueries({queryKey:['security-exceptions-summary']}); show(vars.action==='approve'?'Onaylandı':'Reddedildi','success'); setApproveDialog({open:false,id:null,action:'approve'}); setApproveNote('') },
    onError: (e:any) => show(e.response?.data?.detail||'Hata','error'),
  })
  const deleteMut = useMutation({
    mutationFn: (id:number) => securityExceptionApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({queryKey:['security-exceptions']}); queryClient.invalidateQueries({queryKey:['security-exceptions-summary']}); show('Silindi','success') },
    onError: (e:any) => show(e.response?.data?.detail||'Hata','error'),
  })

  const openCreate = () => { setForm({...EMPTY}); setEditId(null); setDialogOpen(true) }
  const openEdit   = (e: SecurityException) => { setForm({...e}); setEditId(e.id); setDialogOpen(true) }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (!form.title?.trim()) return show('Başlık zorunludur','error')
    const payload = Object.fromEntries(Object.entries(form).map(([k,v])=>[k,v===''?null:v]))
    if (editId) updateMut.mutate({id:editId,d:payload}); else createMut.mutate(payload)
  }
  const F = (f: keyof SecurityException) => ({
    value: (form[f]??'') as string,
    onChange: (e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>) => setForm(p=>({...p,[f]:e.target.value}))
  })
  const isSaving = createMut.isPending || updateMut.isPending

  return (
    <Box>
      {/* Başlık */}
      <Box sx={{display:'flex',justifyContent:'space-between',alignItems:'center',mb:3}}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Güvenlik İstisnaları</Typography>
          <Typography variant="body2" color="text.secondary">
            Belgelenmiş güvenlik istisnalarını onay iş akışıyla yönetin
          </Typography>
        </Box>
        {hasWrite && <Button variant="contained" startIcon={<Add/>} onClick={openCreate}>Yeni İstisna</Button>}
      </Box>

      {/* Özet Kartlar */}
      {summary && (
        <Box sx={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:2,mb:3}}>
          {[
            {label:'Toplam',          value:summary.total,            color:'#3b82f6'},
            {label:'Onay Bekliyor',   value:summary.pending_approval, color:'#f59e0b'},
            {label:'Onaylandı',       value:summary.approved,         color:'#22c55e'},
            {label:'Süresi Doldu',    value:summary.expired,          color:'#ef4444'},
            {label:'İnceleme Gerek.', value:summary.due_review,       color:'#8b5cf6'},
          ].map(c=>(
            <Card key={c.label}>
              <CardContent sx={{py:2}}>
                <Typography variant="caption" color="text.secondary">{c.label}</Typography>
                <Typography variant="h4" fontWeight={700} sx={{color:c.color,mt:0.5}}>{c.value}</Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {/* Filtreler */}
      <Card sx={{p:2,mb:3}}>
        <Box sx={{display:'flex',gap:2,flexWrap:'wrap',alignItems:'center'}}>
          <TextField size="small" placeholder="İstisna başlığı ara..." value={search}
            onChange={e=>setSearch(e.target.value)}
            slotProps={{input:{startAdornment:<Search sx={{color:'text.secondary',mr:1}}/>}}}
            sx={{minWidth:280}}/>
          <TextField select size="small" label="Durum" value={statusF} onChange={e=>setStatusF(e.target.value)} sx={{minWidth:150}}>
            <MenuItem value="">Tümü</MenuItem>
            {STATUS_OPTS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Risk Seviye" value={riskF} onChange={e=>setRiskF(e.target.value)} sx={{minWidth:140}}>
            <MenuItem value="">Tümü</MenuItem>
            {RISK_OPTS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
          </TextField>
          <IconButton onClick={()=>refetch()} color="primary"><Refresh/></IconButton>
          <Typography variant="caption" color="text.secondary" sx={{ml:'auto'}}>{filtered.length} / {data?.total??0}</Typography>
        </Box>
      </Card>

      {/* Tablo */}
      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{'& th':{fontWeight:700,fontSize:12}}}>
                <TableCell>Başlık</TableCell>
                <TableCell>Tip</TableCell>
                <TableCell>Etkilenen Varlık / Kontrol</TableCell>
                <TableCell align="center">Risk</TableCell>
                <TableCell align="center">Durum</TableCell>
                <TableCell>Onaylayan</TableCell>
                <TableCell>Bitiş Tarihi</TableCell>
                <TableCell>İnceleme Tarihi</TableCell>
                {(hasWrite||isManager) && <TableCell align="center">İşlemler</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} align="center" sx={{py:4}}><CircularProgress/></TableCell></TableRow>
              ) : filtered.length===0 ? (
                <TableRow><TableCell colSpan={9} align="center" sx={{py:4}}>
                  <Typography color="text.secondary">İstisna kaydı bulunamadı</Typography>
                </TableCell></TableRow>
              ) : filtered.map(e=>{
                const si = statusInfo[e.status]
                const ri = riskInfo[e.risk_level||'']
                return (
                  <TableRow key={e.id} hover sx={{'& td':{fontSize:12,py:0.75}}}>
                    <TableCell sx={{maxWidth:200}}>
                      <Typography variant="body2" fontWeight={600} noWrap>{e.title}</Typography>
                    </TableCell>
                    <TableCell><Chip label={typeLabel[e.exception_type]||e.exception_type} size="small" variant="outlined"/></TableCell>
                    <TableCell sx={{maxWidth:160}}>
                      <Typography variant="body2" noWrap color="text.secondary">
                        {[e.affected_asset,e.affected_control].filter(Boolean).join(' / ')||'—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      {ri ? <Chip label={ri.label} size="small" color={ri.color}/> : '—'}
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={si?.label||e.status} size="small" color={si?.color||'default'}/>
                    </TableCell>
                    <TableCell>{e.approved_by_name||e.approver?.full_name||e.approver?.username||'—'}</TableCell>
                    <TableCell sx={{whiteSpace:'nowrap'}}>
                      {e.expiry_date ? new Date(e.expiry_date).toLocaleDateString('tr-TR') : '—'}
                    </TableCell>
                    <TableCell sx={{whiteSpace:'nowrap'}}>
                      {e.review_date ? new Date(e.review_date).toLocaleDateString('tr-TR') : '—'}
                    </TableCell>
                    {(hasWrite||isManager) && (
                      <TableCell align="center" sx={{whiteSpace:'nowrap'}}>
                        {isManager && e.status==='pending_approval' && (
                          <>
                            <Tooltip title="Onayla">
                              <IconButton size="small" color="success"
                                onClick={()=>{setApproveDialog({open:true,id:e.id,action:'approve'});setApproveNote('')}}>
                                <CheckCircle fontSize="small"/>
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Reddet">
                              <IconButton size="small" color="error"
                                onClick={()=>{setApproveDialog({open:true,id:e.id,action:'reject'});setApproveNote('')}}>
                                <Cancel fontSize="small"/>
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        <Tooltip title="Düzenle">
                          <IconButton size="small" onClick={()=>openEdit(e)}>
                            <Edit fontSize="small"/>
                          </IconButton>
                        </Tooltip>
                        {hasDelete && (
                          <Tooltip title="Sil">
                            <IconButton size="small" color="error"
                              onClick={()=>{if(confirm(`"${e.title}" silinsin mi?`)) deleteMut.mutate(e.id)}}>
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
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          {editId ? 'İstisna Düzenle' : 'Yeni Güvenlik İstisnası'}
          <IconButton onClick={closeDialog} size="small"><Close/></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:2,pt:1}}>
            <TextField label="Başlık *" fullWidth size="small" {...F('title')} sx={{gridColumn:'1 / -1'}}/>

            <TextField select label="İstisna Tipi" fullWidth size="small" {...F('exception_type')}>
              {TYPE_OPTS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>
            <TextField select label="Risk Seviyesi" fullWidth size="small" {...F('risk_level')}>
              {RISK_OPTS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>

            <TextField label="Etkilenen Varlık / Sistem" fullWidth size="small" {...F('affected_asset')}/>
            <TextField label="Etkilenen Kontrol (Ör: A.8.1)" fullWidth size="small" {...F('affected_control')}/>

            <TextField label="Açıklama / Gerekçe" fullWidth size="small" multiline rows={3}
              {...F('description')} sx={{gridColumn:'1 / -1'}}/>
            <TextField label="Kalan Risk" fullWidth size="small" multiline rows={2}
              {...F('residual_risk')} sx={{gridColumn:'1 / -1'}}/>
            <TextField label="Telafi Edici Kontroller" fullWidth size="small" multiline rows={2}
              {...F('compensating_controls')} sx={{gridColumn:'1 / -1'}}/>

            <TextField select label="Durum" fullWidth size="small" {...F('status')}>
              {STATUS_OPTS.map(o=><MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
            </TextField>
            <TextField label="Talep Tarihi" fullWidth size="small" type="date"
              slotProps={{inputLabel:{shrink:true}}} {...F('request_date')}/>
            <TextField label="İstisna Bitiş Tarihi" fullWidth size="small" type="date"
              slotProps={{inputLabel:{shrink:true}}} {...F('expiry_date')}/>
            <TextField label="Planlı İnceleme Tarihi" fullWidth size="small" type="date"
              slotProps={{inputLabel:{shrink:true}}} {...F('review_date')}/>
          </Box>
        </DialogContent>
        <DialogActions sx={{px:3,pb:2}}>
          <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSaving}
            startIcon={isSaving?<CircularProgress size={16}/>:undefined}>
            {editId?'Güncelle':'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Onay / Red Dialog */}
      <Dialog open={approveDialog.open} onClose={()=>setApproveDialog(p=>({...p,open:false}))} maxWidth="sm" fullWidth>
        <DialogTitle>
          {approveDialog.action==='approve' ? '✅ İstisnayı Onayla' : '❌ İstisnayı Reddet'}
        </DialogTitle>
        <DialogContent dividers>
          <TextField label="Karar Notu" fullWidth size="small" multiline rows={3}
            value={approveNote} onChange={e=>setApproveNote(e.target.value)}
            placeholder="Onay / ret gerekçenizi yazın..."/>
        </DialogContent>
        <DialogActions sx={{px:3,pb:2}}>
          <Button onClick={()=>setApproveDialog(p=>({...p,open:false}))}>İptal</Button>
          <Button
            variant="contained"
            color={approveDialog.action==='approve'?'success':'error'}
            disabled={approveMut.isPending}
            startIcon={approveMut.isPending?<CircularProgress size={16}/>:undefined}
            onClick={()=>{ if(approveDialog.id) approveMut.mutate({id:approveDialog.id,notes:approveNote,action:approveDialog.action}) }}
          >
            {approveDialog.action==='approve' ? 'Onayla' : 'Reddet'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={()=>setSnack('')}
        anchorOrigin={{vertical:'bottom',horizontal:'center'}}>
        <Alert severity={snackSev} onClose={()=>setSnack('')}>{snack}</Alert>
      </Snackbar>
    </Box>
  )
}
