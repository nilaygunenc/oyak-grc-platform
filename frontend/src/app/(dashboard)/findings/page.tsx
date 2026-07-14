'use client'

import { useState, useMemo } from 'react'
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, Snackbar,
  Tooltip, Tabs, Tab, LinearProgress, Checkbox, FormControlLabel,
  Popover, Divider, Badge,
} from '@mui/material'
import {
  Add, Edit, Delete, Refresh, Search, Close,
  ViewColumn, SelectAll, DeselectOutlined,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { findingApi } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { canWrite, canDelete } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Tüm 25 seçilebilir kolon — backend whitelist ile birebir eşleşmeli
// ---------------------------------------------------------------------------
interface ColumnDef { field: string; label: string; minWidth?: number }

const ALL_COLUMNS: ColumnDef[] = [
  { field: 'audit',                  label: 'Denetim',                 minWidth: 100 },
  { field: 'code',                   label: 'Kod',                     minWidth: 90  },
  { field: 'record_key',             label: 'Kayıt Anahtarı',          minWidth: 120 },
  { field: 'it_category',            label: 'IT Kategori',             minWidth: 120 },
  { field: 'finding_category',       label: 'Bulgu Kategori',          minWidth: 130 },
  { field: 'finding_risk',           label: 'Bulgu / Risk',            minWidth: 180 },
  { field: 'recommendation',         label: 'Öneri / Hedef',           minWidth: 180 },
  { field: 'action',                 label: 'Aksiyon',                 minWidth: 180 },
  { field: 'risk_level',             label: 'Risk Seviye',             minWidth: 110 },
  { field: 'deadline_group',         label: 'Vade Grubu',              minWidth: 110 },
  { field: 'last_audit_period',      label: 'Son Denetim Dönemi',      minWidth: 140 },
  { field: 'closure_deadline',       label: 'Termin',                  minWidth: 100 },
  { field: 'risk_action_owner',      label: 'Risk/Aksiyon Sorumlusu',  minWidth: 160 },
  { field: 'record_app_status',      label: 'Kayıt Uygulama Durumu',   minWidth: 150 },
  { field: 'completion_status',      label: 'Tamamlanma Durumu',       minWidth: 140 },
  { field: 'completion_rate',        label: 'Tamamlanma %',            minWidth: 120 },
  { field: 'completion_date',        label: 'Tamamlanma Tarihi',       minWidth: 130 },
  { field: 'related_jira',           label: 'İlgili Jira',             minWidth: 110 },
  { field: 'other_stakeholders',     label: 'Diğer İlgililer',         minWidth: 150 },
  { field: 'it_team_comments',       label: 'BT Ekip Yorumları',       minWidth: 150 },
  { field: 'meeting_notes',          label: 'Toplantı Notları',        minWidth: 150 },
  { field: 'previous_notes',         label: 'Önceki Notlar',           minWidth: 150 },
  { field: 'business_unit_comments', label: 'İş Birimi Yorumları',     minWidth: 150 },
  { field: 'related_unit',           label: 'İlgili Birim',            minWidth: 120 },
  { field: 'deadline_day_perf',      label: 'Termin Günü Performansı', minWidth: 160 },
]

const ALL_FIELDS = ALL_COLUMNS.map(c => c.field)
const FIELD_TO_LABEL = Object.fromEntries(ALL_COLUMNS.map(c => [c.field, c.label]))

// ---------------------------------------------------------------------------
// Sabitler
// ---------------------------------------------------------------------------
const SEV_COLOR: Record<string, 'error'|'warning'|'info'|'default'> = {
  critical:'error', high:'warning', medium:'info', low:'default',
}
const SEV_LABEL: Record<string, string> = { critical:'Kritik', high:'Yüksek', medium:'Orta', low:'Düşük' }
const STATUS_COLOR: Record<string,'error'|'warning'|'success'|'default'> = {
  open:'error', in_progress:'warning', closed:'success',
}
const STATUS_LABEL: Record<string, string> = { open:'Açık', in_progress:'Devam Ediyor', closed:'Kapalı' }
const AUDIT_LABEL:  Record<string, string> = { internal:'İç Denetim', external:'Dış Denetim' }

const TABS = ['Genel Bilgi', 'Kategori & Risk', 'Aksiyon & Sorumluluk', 'Durum & Tamamlanma', 'Notlar & Yorumlar']

const EMPTY_FORM: Record<string, any> = {
  pgadmin_no:'', audit:'', code:'', record_key:'', audit_type:'internal',
  it_category:'', finding_category:'', finding_risk:'', recommendation:'', action:'',
  severity:'high', risk_level:'', deadline_group:'', last_audit_period:'',
  closure_deadline:'', risk_action_owner:'', record_app_status:'',
  status:'open', completion_status:'', completion_rate: undefined, completion_date:'',
  related_jira:'', other_stakeholders:'', it_team_comments:'', meeting_notes:'',
  previous_notes:'', business_unit_comments:'', related_unit:'', deadline_day_perf:'',
  title:'', description:'', closure_date:'', closure_evidence:'',
}

// ---------------------------------------------------------------------------
// Sütun Seçici Bileşen
// ---------------------------------------------------------------------------
function ColumnSelector({
  selected, onChange,
}: {
  selected: string[]
  onChange: (cols: string[]) => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const open = Boolean(anchor)
  const hiddenCount = ALL_FIELDS.length - selected.length

  const toggle = (field: string) => {
    onChange(
      selected.includes(field)
        ? selected.filter(f => f !== field)
        : [...selected, field]
    )
  }

  return (
    <>
      <Tooltip title="Görünür sütunları seç">
        <Badge badgeContent={hiddenCount > 0 ? hiddenCount : undefined} color="primary">
          <Button
            variant="outlined" size="small"
            startIcon={<ViewColumn />}
            onClick={e => setAnchor(e.currentTarget)}
            sx={{ textTransform:'none' }}
          >
            Sütunlar
          </Button>
        </Badge>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical:'bottom', horizontal:'left' }}
        PaperProps={{ sx: { width: 320, maxHeight: 520, display:'flex', flexDirection:'column', bgcolor:'background.paper', border:'1px solid rgba(255,255,255,0.1)' } }}
      >
        {/* Başlık */}
        <Box sx={{ px:2, py:1.5, display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="subtitle2" fontWeight={700}>Sütun Görünürlüğü</Typography>
          <Box sx={{ display:'flex', gap:0.5 }}>
            <Tooltip title="Tümünü seç">
              <IconButton size="small" onClick={() => onChange([...ALL_FIELDS])}>
                <SelectAll fontSize="small"/>
              </IconButton>
            </Tooltip>
            <Tooltip title="Tümünü kaldır">
              <IconButton size="small" onClick={() => onChange([])}>
                <DeselectOutlined fontSize="small"/>
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Seçenek listesi */}
        <Box sx={{ overflowY:'auto', px:1, py:0.5 }}>
          {ALL_COLUMNS.map(col => (
            <FormControlLabel
              key={col.field}
              control={
                <Checkbox
                  size="small"
                  checked={selected.includes(col.field)}
                  onChange={() => toggle(col.field)}
                  sx={{ py:0.4 }}
                />
              }
              label={<Typography variant="body2" sx={{ fontSize:13 }}>{col.label}</Typography>}
              sx={{ display:'flex', mx:0, px:1 }}
            />
          ))}
        </Box>

        <Divider/>
        <Box sx={{ px:2, py:1, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <Typography variant="caption" color="text.secondary">
            {selected.length} / {ALL_FIELDS.length} sütun görünür
          </Typography>
          <Button size="small" variant="contained" onClick={() => setAnchor(null)}>
            Uygula
          </Button>
        </Box>
      </Popover>
    </>
  )
}

// ---------------------------------------------------------------------------
// Hücre render yardımcısı
// ---------------------------------------------------------------------------
function CellValue({ field, value }: { field: string; value: any }) {
  if (value == null || value === '') return <Typography variant="body2" color="text.disabled">—</Typography>

  if (field === 'risk_level' || field === 'severity')
    return <Chip label={SEV_LABEL[value] ?? value} size="small" color={SEV_COLOR[value] ?? 'default'}/>

  if (field === 'status')
    return <Chip label={STATUS_LABEL[value] ?? value} size="small" color={STATUS_COLOR[value] ?? 'default'}/>

  if (field === 'audit_type')
    return <Chip label={AUDIT_LABEL[value] ?? value} size="small" variant="outlined" color="primary"/>

  if (field === 'completion_rate')
    return (
      <Box sx={{ display:'flex', alignItems:'center', gap:0.5, minWidth:90 }}>
        <LinearProgress variant="determinate" value={Math.min(Number(value), 100)}
          sx={{ flexGrow:1, height:6, borderRadius:3 }}
          color={Number(value) >= 100 ? 'success' : Number(value) >= 50 ? 'warning' : 'error'}/>
        <Typography variant="caption">{value}%</Typography>
      </Box>
    )

  if (field === 'closure_deadline' || field === 'completion_date')
    return <Typography variant="body2" sx={{ fontSize:12, whiteSpace:'nowrap' }}>
      {new Date(value).toLocaleDateString('tr-TR')}
    </Typography>

  return (
    <Typography variant="body2" noWrap sx={{ fontSize:12, maxWidth:180 }} title={String(value)}>
      {String(value)}
    </Typography>
  )
}

// ---------------------------------------------------------------------------
// Ana sayfa
// ---------------------------------------------------------------------------
export default function FindingsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const hasWrite  = canWrite(user)
  const hasDelete = canDelete(user)

  // Filtreler
  const [search,     setSearch]     = useState('')
  const [sevFilter,  setSevFilter]  = useState('')
  const [statFilter, setStatFilter] = useState('')

  // Görünür sütunlar — varsayılan: tümü
  const [visibleCols, setVisibleCols] = useState<string[]>([...ALL_FIELDS])

  // Form dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId,     setEditId]     = useState<number | null>(null)
  const [form,       setForm]       = useState<Record<string, any>>({ ...EMPTY_FORM })
  const [tabIdx,     setTabIdx]     = useState(0)
  const [snack,      setSnack]      = useState('')
  const [snackSev,   setSnackSev]   = useState<'success'|'error'|'info'>('info')

  const showSnack = (msg: string, sev: typeof snackSev = 'info') => {
    setSnack(msg); setSnackSev(sev)
  }

  // Backend'e sadece seçili sütunları gönder
  const columnsParam = visibleCols.length === ALL_FIELDS.length
    ? undefined                          // tümü seçiliyse parametre gönderme
    : visibleCols.join(',')

  const { data, isLoading, refetch } = useQuery<{
    total: number
    columns: string[]
    items: Record<string, any>[]
  }>({
    queryKey: ['findings', sevFilter, statFilter, columnsParam],
    queryFn: () =>
      findingApi.list({
        severity:  sevFilter   || undefined,
        status:    statFilter  || undefined,
        columns:   columnsParam,
      } as any).then(r => r.data),
  })

  const filtered = useMemo(() =>
    (data?.items ?? []).filter(f =>
      !search ||
      String(f.title  ?? '').toLowerCase().includes(search.toLowerCase()) ||
      String(f.code   ?? '').toLowerCase().includes(search.toLowerCase()) ||
      String(f.audit  ?? '').toLowerCase().includes(search.toLowerCase())
    )
  , [data, search])

  // Mutations
  const createMut = useMutation({
    mutationFn: (d: object) => findingApi.create(d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['findings'] })
      showSnack('Bulgu oluşturuldu', 'success')
      closeDialog()
    },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const updateMut = useMutation({
    mutationFn: ({ id, d }: { id: number; d: object }) => findingApi.update(id, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['findings'] })
      showSnack('Güncellendi', 'success')
      closeDialog()
    },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const deleteMut = useMutation({
    mutationFn: (id: number) => findingApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['findings'] })
      showSnack('Silindi', 'success')
    },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })

  const openCreate = () => {
    setForm({ ...EMPTY_FORM }); setTabIdx(0); setEditId(null); setDialogOpen(true)
  }
  const openEdit = (f: Record<string, any>) => {
    setForm({ ...EMPTY_FORM, ...f }); setTabIdx(0); setEditId(f.id); setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (!form.title?.trim() && !form.code?.trim())
      return showSnack('Başlık veya Kod zorunludur', 'error')
    const payload = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v === '' ? null : v])
    )
    if (editId) updateMut.mutate({ id: editId, d: payload })
    else createMut.mutate(payload)
  }

  const F = (field: string) => ({
    value: form[field] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(p => ({ ...p, [field]: e.target.value })),
  })

  const isSaving   = createMut.isPending || updateMut.isPending
  const activeCols = ALL_COLUMNS.filter(c => visibleCols.includes(c.field))
  const totalCols  = 1 + activeCols.length + (hasWrite ? 1 : 0) // id + seçili + işlemler

  return (
    <Box>
      {/* Başlık */}
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Denetim & Bulgular</Typography>
          <Typography variant="body2" color="text.secondary">
            Denetim bulgularını ve iyileştirme aksiyonlarını takip edin
          </Typography>
        </Box>
        {hasWrite && (
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
            Yeni Bulgu Ekle
          </Button>
        )}
      </Box>

      {!hasWrite && <Alert severity="info" sx={{ mb:3 }}>Görüntüleyici rolündesiniz.</Alert>}

      {/* Araç çubuğu */}
      <Card sx={{ p:2, mb:3 }}>
        <Box sx={{ display:'flex', gap:2, flexWrap:'wrap', alignItems:'center' }}>
          <TextField
            size="small" placeholder="Başlık, Kod veya Denetim ara..." value={search}
            onChange={e => setSearch(e.target.value)}
            slotProps={{ input:{ startAdornment:<Search sx={{ color:'text.secondary', mr:1 }}/> } }}
            sx={{ minWidth:280 }}
          />
          <TextField select size="small" label="Risk Seviye" value={sevFilter}
            onChange={e => setSevFilter(e.target.value)} sx={{ minWidth:130 }}>
            <MenuItem value="">Tümü</MenuItem>
            {['critical','high','medium','low'].map(v => (
              <MenuItem key={v} value={v}>{SEV_LABEL[v]}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Durum" value={statFilter}
            onChange={e => setStatFilter(e.target.value)} sx={{ minWidth:130 }}>
            <MenuItem value="">Tümü</MenuItem>
            {['open','in_progress','closed'].map(v => (
              <MenuItem key={v} value={v}>{STATUS_LABEL[v]}</MenuItem>
            ))}
          </TextField>

          <IconButton onClick={() => refetch()} color="primary"><Refresh /></IconButton>

          {/* Sütun seçici */}
          <Box sx={{ ml:'auto' }}>
            <ColumnSelector selected={visibleCols} onChange={setVisibleCols} />
          </Box>

          <Typography variant="caption" color="text.secondary">
            {filtered.length} / {data?.total ?? 0} bulgu
            &nbsp;·&nbsp;
            {visibleCols.length} sütun
          </Typography>
        </Box>
      </Card>

      {/* Tablo */}
      <Card>
        <TableContainer sx={{ overflowX:'auto' }}>
          <Table size="small" sx={{ minWidth: activeCols.reduce((s, c) => s + (c.minWidth ?? 120), 200) }}>
            <TableHead>
              <TableRow sx={{ '& th':{ whiteSpace:'nowrap', fontWeight:700, fontSize:11, py:1 } }}>
                <TableCell sx={{ width:48 }}>ID</TableCell>
                {activeCols.map(c => (
                  <TableCell key={c.field} sx={{ minWidth: c.minWidth }}>{c.label}</TableCell>
                ))}
                {hasWrite && <TableCell align="center" sx={{ width:80 }}>İşlemler</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={totalCols} align="center" sx={{ py:4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={totalCols} align="center" sx={{ py:4 }}>
                    <Typography color="text.secondary">Bulgu bulunamadı</Typography>
                  </TableCell>
                </TableRow>
              ) : filtered.map(f => (
                <TableRow key={f.id} hover sx={{ '& td':{ py:0.75 } }}>
                  <TableCell sx={{ fontSize:12, color:'text.secondary' }}>{f.id}</TableCell>
                  {activeCols.map(c => (
                    <TableCell key={c.field}>
                      <CellValue field={c.field} value={f[c.field]} />
                    </TableCell>
                  ))}
                  {hasWrite && (
                    <TableCell align="center">
                      <Tooltip title="Düzenle">
                        <IconButton size="small" onClick={() => openEdit(f)}>
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {hasDelete && (
                        <Tooltip title="Sil">
                          <IconButton size="small" color="error"
                            onClick={() => { if (confirm('Bulgu silinsin mi?')) deleteMut.mutate(f.id) }}>
                            <Delete fontSize="small" />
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

      {/* ------------------------------------------------------------------ */}
      {/* FORM DİALOG                                                          */}
      {/* ------------------------------------------------------------------ */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', pb:0 }}>
          {editId ? 'Bulguyu Düzenle' : 'Yeni Bulgu Ekle'}
          <IconButton onClick={closeDialog} size="small"><Close /></IconButton>
        </DialogTitle>

        <Tabs value={tabIdx} onChange={(_, v) => setTabIdx(v)}
          sx={{ px:3, borderBottom:1, borderColor:'divider' }}>
          {TABS.map((t, i) => <Tab key={i} label={t} sx={{ fontSize:12 }} />)}
        </Tabs>

        <DialogContent dividers sx={{ pt:2 }}>

          {/* Sekme 0: Genel Bilgi */}
          {tabIdx === 0 && (
            <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:2 }}>
              <TextField label="No (PGAdmin No)"   size="small" {...F('pgadmin_no')} />
              <TextField label="Denetim"            size="small" {...F('audit')} />
              <TextField label="Kod"                size="small" {...F('code')} />
              <TextField label="Kayıt Anahtarı"     size="small" {...F('record_key')} />
              <TextField select label="Denetim Tipi" size="small" {...F('audit_type')}>
                <MenuItem value="internal">İç Denetim</MenuItem>
                <MenuItem value="external">Dış Denetim</MenuItem>
              </TextField>
              <TextField label="Son Denetim Dönemi" size="small" {...F('last_audit_period')} />
              <TextField label="Başlık"              size="small" {...F('title')} sx={{ gridColumn:'1 / -1' }} />
              <TextField label="Açıklama"            size="small" multiline rows={3} {...F('description')} sx={{ gridColumn:'1 / -1' }} />
              <TextField label="Termin"              size="small" type="date"
                slotProps={{ inputLabel:{ shrink:true } }} {...F('closure_deadline')} />
              <TextField label="Termin Günü Performansı" size="small" {...F('deadline_day_perf')} />
              <TextField label="Vade Grubu"          size="small" {...F('deadline_group')} />
            </Box>
          )}

          {/* Sekme 1: Kategori & Risk */}
          {tabIdx === 1 && (
            <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2 }}>
              <TextField label="IT Kategori"        size="small" {...F('it_category')} />
              <TextField label="Bulgu Kategorisi"   size="small" {...F('finding_category')} />
              <TextField label="Bulgu / Risk"        size="small" multiline rows={4} {...F('finding_risk')} sx={{ gridColumn:'1 / -1' }} />
              <TextField label="Öneri / Hedef"       size="small" multiline rows={4} {...F('recommendation')} sx={{ gridColumn:'1 / -1' }} />
              <TextField select label="Risk Seviye (Önem)" size="small" {...F('severity')}>
                {['critical','high','medium','low'].map(v => (
                  <MenuItem key={v} value={v}>{SEV_LABEL[v]}</MenuItem>
                ))}
              </TextField>
              <TextField label="Risk Seviye (Label)" size="small" {...F('risk_level')} placeholder="Ör: Kritik" />
            </Box>
          )}

          {/* Sekme 2: Aksiyon & Sorumluluk */}
          {tabIdx === 2 && (
            <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2 }}>
              <TextField label="Aksiyon"                      size="small" multiline rows={4} {...F('action')} sx={{ gridColumn:'1 / -1' }} />
              <TextField label="Risk / Aksiyon Sorumlusu"     size="small" {...F('risk_action_owner')} />
              <TextField label="İlgili Birim"                 size="small" {...F('related_unit')} />
              <TextField label="Diğer İlgililer / Sorumlular" size="small" multiline rows={3} {...F('other_stakeholders')} sx={{ gridColumn:'1 / -1' }} />
              <TextField label="İlgili Jira"                  size="small" placeholder="PROJ-1234" {...F('related_jira')} sx={{ gridColumn:'1 / -1' }} />
            </Box>
          )}

          {/* Sekme 3: Durum & Tamamlanma */}
          {tabIdx === 3 && (
            <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:2 }}>
              <TextField label="Kayıt Uygulama Durumu"     size="small" {...F('record_app_status')} />
              <TextField select label="Durum"               size="small" {...F('status')}>
                <MenuItem value="open">Açık</MenuItem>
                <MenuItem value="in_progress">Devam Ediyor</MenuItem>
                <MenuItem value="closed">Kapalı</MenuItem>
              </TextField>
              <TextField label="Tamamlanma Durumu (Label)"  size="small" {...F('completion_status')} />
              <TextField
                label="Tamamlanma Oranı (%)" size="small" type="number"
                value={form.completion_rate ?? ''}
                onChange={e => setForm(p => ({ ...p, completion_rate: e.target.value === '' ? undefined : Number(e.target.value) }))}
                slotProps={{ htmlInput:{ min:0, max:100 } }}
              />
              <TextField label="Tamamlanma Tarihi" size="small" type="date"
                slotProps={{ inputLabel:{ shrink:true } }} {...F('completion_date')} />
              <TextField label="Kapanış Tarihi"    size="small" type="date"
                slotProps={{ inputLabel:{ shrink:true } }} {...F('closure_date')} />
              <TextField label="Kapanış Kanıtı"    size="small" multiline rows={3}
                {...F('closure_evidence')} sx={{ gridColumn:'1 / -1' }} />
            </Box>
          )}

          {/* Sekme 4: Notlar & Yorumlar */}
          {tabIdx === 4 && (
            <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2 }}>
              <TextField label="BT Ekip Yorumları"          size="small" multiline rows={4} {...F('it_team_comments')} />
              <TextField label="İş Birimi Yorumları"         size="small" multiline rows={4} {...F('business_unit_comments')} />
              <TextField label="Toplantı Kararları / Notlar" size="small" multiline rows={4} {...F('meeting_notes')} sx={{ gridColumn:'1 / -1' }} />
              <TextField label="Önceki Notlar"               size="small" multiline rows={4} {...F('previous_notes')} sx={{ gridColumn:'1 / -1' }} />
            </Box>
          )}

        </DialogContent>

        <DialogActions sx={{ px:3, pb:2, justifyContent:'space-between' }}>
          <Box sx={{ display:'flex', gap:1 }}>
            <Button size="small" disabled={tabIdx === 0}           onClick={() => setTabIdx(t => t - 1)}>← Önceki</Button>
            <Button size="small" disabled={tabIdx === TABS.length - 1} onClick={() => setTabIdx(t => t + 1)}>Sonraki →</Button>
          </Box>
          <Box sx={{ display:'flex', gap:1 }}>
            <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
            <Button variant="contained" onClick={handleSubmit} disabled={isSaving}
              startIcon={isSaving ? <CircularProgress size={16} /> : undefined}>
              {editId ? 'Güncelle' : 'Kaydet'}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={() => setSnack('')}
        anchorOrigin={{ vertical:'bottom', horizontal:'center' }}>
        <Alert severity={snackSev} onClose={() => setSnack('')}>{snack}</Alert>
      </Snackbar>
    </Box>
  )
}
