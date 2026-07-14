'use client'

import { useState, useMemo } from 'react'
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, Snackbar, Tooltip,
} from '@mui/material'
import { Add, Edit, Delete, Refresh, Search, Close } from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { policyApi } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { canWrite, canDelete } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Policy {
  id: number
  // Yeni QDMS alanları — tablodaki sırayla
  no: string | null
  unit: string | null
  document_type: string | null
  qdms_code: string | null
  document_name: string | null
  qdms_owner: string | null
  qdms_document: string | null
  publish_rev_date: string | null
  distribution: string | null
  // Mevcut alanlar
  title: string
  description: string | null
  version: string
  status: string
  effective_date: string | null
  review_date: string | null
  created_at: string
  updated_at: string
}

// ---------------------------------------------------------------------------
// Sabitler
// ---------------------------------------------------------------------------
const STATUS_COLOR: Record<string, 'default'|'warning'|'success'|'error'> = {
  draft:'default', pending_approval:'warning', approved:'success', archived:'error',
}
const STATUS_LABEL: Record<string, string> = {
  draft:'Taslak', pending_approval:'Onay Bekliyor', approved:'Onaylandı', archived:'Arşivlendi',
}

// Tablo başlıkları — kullanıcının istediği sırayla
const TABLE_HEADERS = [
  { key:'no',               label:'No',                  width:80  },
  { key:'unit',             label:'Birim',               width:120 },
  { key:'document_type',    label:'Doküman Tipi',        width:130 },
  { key:'qdms_code',        label:'QDMS Kodu/Açıklama',  width:160 },
  { key:'document_name',    label:'Doküman Adı',         width:200 },
  { key:'qdms_owner',       label:'QDMS Sorumlusu',      width:140 },
  { key:'qdms_document',    label:'QDMS/Belge',          width:130 },
  { key:'publish_rev_date', label:'Yayım & Rev Tarihi',  width:140 },
  { key:'distribution',     label:'Dağıtım',             width:150 },
  // Ek bilgi kolonları
  { key:'status',           label:'Durum',               width:120 },
  { key:'effective_date',   label:'Yürürlük Tarihi',     width:130 },
]

const EMPTY_FORM: Partial<Policy> = {
  no:'', unit:'', document_type:'', qdms_code:'', document_name:'',
  qdms_owner:'', qdms_document:'', publish_rev_date:'', distribution:'',
  title:'', description:'', version:'1.0', status:'draft',
  effective_date:'', review_date:'',
}

// ---------------------------------------------------------------------------
// Ana bileşen
// ---------------------------------------------------------------------------
export default function PoliciesPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const hasWrite  = canWrite(user)
  const hasDelete = canDelete(user)

  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch]             = useState('')
  const [dialogOpen, setDialogOpen]     = useState(false)
  const [editId, setEditId]             = useState<number|null>(null)
  const [form, setForm]                 = useState<Partial<Policy>>({ ...EMPTY_FORM })
  const [snack, setSnack]               = useState('')
  const [snackSev, setSnackSev]         = useState<'success'|'error'|'info'>('info')

  const showSnack = (msg: string, sev: typeof snackSev = 'info') => { setSnack(msg); setSnackSev(sev) }

  const { data, isLoading, refetch } = useQuery<{ total: number; items: Policy[] }>({
    queryKey: ['policies', statusFilter],
    queryFn: () => policyApi.list({ status: statusFilter || undefined }).then(r => r.data),
  })

  const filtered = useMemo(() =>
    (data?.items ?? []).filter(p =>
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.document_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.qdms_code ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.no ?? '').toLowerCase().includes(search.toLowerCase())
    )
  , [data, search])

  const createMut = useMutation({
    mutationFn: (d: object) => policyApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey:['policies'] }); showSnack('Politika oluşturuldu','success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail||'Hata','error'),
  })
  const updateMut = useMutation({
    mutationFn: ({ id, d }: { id: number; d: object }) => policyApi.update(id, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey:['policies'] }); showSnack('Güncellendi','success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail||'Hata','error'),
  })
  const deleteMut = useMutation({
    mutationFn: (id: number) => policyApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey:['policies'] }); showSnack('Silindi','success') },
    onError: (e: any) => showSnack(e.response?.data?.detail||'Hata','error'),
  })

  const openCreate = () => { setForm({ ...EMPTY_FORM }); setEditId(null); setDialogOpen(true) }
  const openEdit   = (p: Policy) => { setForm({ ...p }); setEditId(p.id); setDialogOpen(true) }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (!form.title?.trim() && !form.document_name?.trim())
      return showSnack('Başlık veya Doküman Adı zorunludur','error')
    const payload = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v === '' ? null : v])
    )
    if (editId) updateMut.mutate({ id: editId, d: payload })
    else createMut.mutate(payload)
  }

  const F = (field: keyof Policy) => ({
    value: (form[field] ?? '') as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>) =>
      setForm(p => ({ ...p, [field]: e.target.value })),
  })

  const isSaving = createMut.isPending || updateMut.isPending
  const TOTAL_COLS = TABLE_HEADERS.length + 1 + (hasWrite ? 1 : 0)

  return (
    <Box>
      {/* Başlık */}
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Politika & Doküman Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">Kurumsal politika ve dokümanları yönetin</Typography>
        </Box>
        {hasWrite && <Button variant="contained" startIcon={<Add/>} onClick={openCreate}>Yeni Politika Ekle</Button>}
      </Box>

      {!hasWrite && <Alert severity="info" sx={{ mb:3 }}>Görüntüleyici rolündesiniz.</Alert>}

      {/* Filtreler */}
      <Card sx={{ p:2, mb:3 }}>
        <Box sx={{ display:'flex', gap:2, flexWrap:'wrap', alignItems:'center' }}>
          <TextField size="small" placeholder="Başlık, QDMS Kodu veya No ara..." value={search}
            onChange={e=>setSearch(e.target.value)}
            slotProps={{ input:{ startAdornment:<Search sx={{ color:'text.secondary', mr:1 }}/> } }}
            sx={{ minWidth:300 }}/>
          <TextField select size="small" label="Durum" value={statusFilter}
            onChange={e=>setStatusFilter(e.target.value)} sx={{ minWidth:150 }}>
            <MenuItem value="">Tümü</MenuItem>
            {['draft','pending_approval','approved','archived'].map(v=>(
              <MenuItem key={v} value={v}>{STATUS_LABEL[v]}</MenuItem>
            ))}
          </TextField>
          <IconButton onClick={()=>refetch()} color="primary"><Refresh/></IconButton>
          <Typography variant="caption" color="text.secondary" sx={{ ml:'auto' }}>
            {filtered.length} / {data?.total ?? 0} kayıt
          </Typography>
        </Box>
      </Card>

      {/* Tablo — yatay kaydırmalı */}
      <Card>
        <TableContainer sx={{ overflowX:'auto' }}>
          <Table size="small" sx={{ minWidth:1800 }}>
            <TableHead>
              <TableRow sx={{ '& th':{ whiteSpace:'nowrap', fontWeight:700, fontSize:11, py:1 } }}>
                <TableCell sx={{ width:48 }}>ID</TableCell>
                {TABLE_HEADERS.map(h => (
                  <TableCell key={h.key} sx={{ minWidth:h.width }}>{h.label}</TableCell>
                ))}
                {hasWrite && <TableCell align="center" sx={{ width:80 }}>İşlemler</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={TOTAL_COLS} align="center" sx={{ py:4 }}><CircularProgress/></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={TOTAL_COLS} align="center" sx={{ py:4 }}>
                  <Typography color="text.secondary">Kayıt bulunamadı</Typography>
                </TableCell></TableRow>
              ) : filtered.map(p => (
                <TableRow key={p.id} hover sx={{ '& td':{ fontSize:12, py:0.75 } }}>
                  <TableCell sx={{ color:'text.secondary' }}>{p.id}</TableCell>
                  <TableCell sx={{ whiteSpace:'nowrap' }}>{p.no||'—'}</TableCell>
                  <TableCell sx={{ whiteSpace:'nowrap' }}>{p.unit||'—'}</TableCell>
                  <TableCell sx={{ whiteSpace:'nowrap' }}>{p.document_type||'—'}</TableCell>
                  <TableCell sx={{ maxWidth:160 }}>
                    <Typography noWrap variant="body2" sx={{ fontSize:12 }} title={p.qdms_code||''}>
                      {p.qdms_code||'—'}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ maxWidth:200 }}>
                    <Typography noWrap variant="body2" fontWeight={600} sx={{ fontSize:12 }} title={p.document_name||p.title}>
                      {p.document_name || p.title}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace:'nowrap' }}>{p.qdms_owner||'—'}</TableCell>
                  <TableCell sx={{ whiteSpace:'nowrap' }}>{p.qdms_document||'—'}</TableCell>
                  <TableCell sx={{ whiteSpace:'nowrap' }}>{p.publish_rev_date||'—'}</TableCell>
                  <TableCell sx={{ maxWidth:150 }}>
                    <Typography noWrap variant="body2" sx={{ fontSize:12 }}>{p.distribution||'—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={STATUS_LABEL[p.status]||p.status} size="small" color={STATUS_COLOR[p.status]||'default'}/>
                  </TableCell>
                  <TableCell sx={{ whiteSpace:'nowrap' }}>
                    {p.effective_date ? new Date(p.effective_date).toLocaleDateString('tr-TR') : '—'}
                  </TableCell>
                  {hasWrite && (
                    <TableCell align="center">
                      <Tooltip title="Düzenle">
                        <IconButton size="small" onClick={()=>openEdit(p)}><Edit fontSize="small"/></IconButton>
                      </Tooltip>
                      {hasDelete && (
                        <Tooltip title="Sil">
                          <IconButton size="small" color="error"
                            onClick={()=>{ if(confirm(`"${p.document_name||p.title}" silinsin mi?`)) deleteMut.mutate(p.id) }}>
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
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          {editId ? 'Politika/Doküman Düzenle' : 'Yeni Politika/Doküman Ekle'}
          <IconButton onClick={closeDialog} size="small"><Close/></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:2, pt:1 }}>

            {/* Sıra 1: No, Birim, Doküman Tipi */}
            <TextField label="No"          size="small" {...F('no')}/>
            <TextField label="Birim"       size="small" {...F('unit')}/>
            <TextField label="Doküman Tipi" size="small" {...F('document_type')}/>

            {/* Sıra 2: QDMS Kodu, Doküman Adı, QDMS Sorumlusu */}
            <TextField label="QDMS Kodu / Açıklama" size="small" {...F('qdms_code')}/>
            <TextField label="Doküman Adı *"        size="small" {...F('document_name')} sx={{ gridColumn:'span 1' }}/>
            <TextField label="QDMS Sorumlusu"       size="small" {...F('qdms_owner')}/>

            {/* Sıra 3: QDMS/Belge, Yayım & Rev Tarihi, Dağıtım */}
            <TextField label="QDMS / Belge"        size="small" {...F('qdms_document')}/>
            <TextField label="Yayım & Rev Tarihi"  size="small" {...F('publish_rev_date')} placeholder="Ör: 01.01.2026 / Rev:2"/>
            <TextField label="Dağıtım"             size="small" {...F('distribution')}/>

            {/* Ayraç */}
            <Box sx={{ gridColumn:'1 / -1', borderTop:'1px solid rgba(255,255,255,0.08)', pt:1, mt:0.5 }}>
              <Typography variant="caption" color="text.secondary">Ek Bilgiler</Typography>
            </Box>

            {/* Başlık, Versiyon, Durum */}
            <TextField label="Başlık (iç referans)"  size="small" {...F('title')} sx={{ gridColumn:'span 2' }}/>
            <TextField label="Versiyon" size="small" {...F('version')} placeholder="1.0"/>

            <TextField select label="Durum" size="small" {...F('status')}>
              {['draft','pending_approval','approved','archived'].map(v=>(
                <MenuItem key={v} value={v}>{STATUS_LABEL[v]}</MenuItem>
              ))}
            </TextField>
            <TextField label="Yürürlük Tarihi" size="small" type="date"
              slotProps={{ inputLabel:{ shrink:true } }} {...F('effective_date')}/>
            <TextField label="Gözden Geçirme Tarihi" size="small" type="date"
              slotProps={{ inputLabel:{ shrink:true } }} {...F('review_date')}/>

            <TextField label="Açıklama" size="small" multiline rows={3}
              {...F('description')} sx={{ gridColumn:'1 / -1' }}/>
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
