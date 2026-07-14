'use client'

import { useState, useRef, useMemo } from 'react'
import {
  Box, Typography, Button, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, Snackbar,
  Tooltip, Collapse, Checkbox, FormControlLabel, Popover, Paper,
} from '@mui/material'
import {
  Add, Edit, Delete, Refresh, Search, Close, FileDownload, FileUpload,
  CheckCircleOutline, KeyboardArrowDown, KeyboardArrowUp, ClearAll,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts'
import { backupApi } from '@/lib/api'
import { Backup, BackupLog } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { canWrite, canDelete } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Sabitler
// ---------------------------------------------------------------------------
const classificationColors: Record<number,'default'|'info'|'warning'|'error'> = {
  1:'default',2:'default',3:'info',4:'warning',5:'error',
}
const FREQUENCY_THRESHOLD_DAYS: Record<string,number> = {
  'Saatlik':0.1,'Günlük':1,'Haftalık':7,'Aylık':31,'Gerçek Zamanlı':0.04,
}
type DisplayStatus = 'Başarılı'|'Başarısız'|'Atlandı'|'Gecikmiş'|'Devam Ediyor'|'Bilinmiyor'

function resolveBackupStatus(b: Backup, lastLog?: BackupLog|null): DisplayStatus {
  if (!lastLog) return 'Gecikmiş'
  const diff = (Date.now()-new Date(lastLog.operation_date).getTime())/86400000
  const thr = FREQUENCY_THRESHOLD_DAYS[b.frequency]
  if (thr!==undefined && diff>thr && lastLog.status==='Başarılı') return 'Gecikmiş'
  return lastLog.status as DisplayStatus
}
const STATUS_CHIP: Record<DisplayStatus,{label:string;color:'success'|'error'|'warning'|'default'|'info';sx?:object}> = {
  'Başarılı':    {label:'Başarılı',    color:'success'},
  'Başarısız':   {label:'Başarısız',   color:'error'},
  'Atlandı':     {label:'Atlandı',     color:'warning'},
  'Gecikmiş':    {label:'Gecikmiş',    color:'error',sx:{bgcolor:'#7c3a00',color:'#ffb74d'}},
  'Devam Ediyor':{label:'Devam Ediyor',color:'info'},
  'Bilinmiyor':  {label:'Bilinmiyor',  color:'default'},
}
const LOG_STATUS_COLOR: Record<string,string> = {
  'Başarılı':'#22c55e','Başarısız':'#ef4444','Atlandı':'#f59e0b','Devam Ediyor':'#3b82f6',
}
const EMPTY_FORM = {
  classification_code:3,classification_name:'Orta',server_name:'',ip_address:'',
  backup_type:'Veeam Backup',backup_target_server:'',retention_period_days:30,
  frequency:'Günlük',location:'',responsible_person:'',description:'',
}

// Tüm filtre seçenekleri
const FILTER_OPTIONS = {
  classification_name: ['Düşük','Orta','Yüksek','Çok Yüksek'],
  backup_type: ['Azure Backup','Veeam Backup','Acronis Backup','Commvault','Veritas NetBackup','Diğer'],
  frequency: ['Saatlik','Günlük','Haftalık','Aylık','Gerçek Zamanlı'],
  status: ['Başarılı','Başarısız','Atlandı','Gecikmiş','Devam Ediyor'],
}
const FILTER_LABELS: Record<string,string> = {
  classification_name: 'Sınıflandırma',
  backup_type: 'Yedekleme Tipi',
  frequency: 'Sıklık',
  status: 'Durum',
}

// ---------------------------------------------------------------------------
// Dropdown Filtre Butonu
// ---------------------------------------------------------------------------
function FilterDropdown({
  filterKey, label, options, selected, onChange,
}: {
  filterKey: string
  label: string
  options: string[]
  selected: string[]
  onChange: (key: string, val: string, checked: boolean) => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement|null>(null)
  const open = Boolean(anchor)

  return (
    <>
      <Button
        variant={selected.length > 0 ? 'contained' : 'outlined'}
        size="small"
        endIcon={<KeyboardArrowDown sx={{ fontSize:'16px !important' }} />}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{
          borderRadius: 5,
          textTransform: 'none',
          fontSize: 13,
          px: 2,
          height: 34,
          ...(selected.length > 0 ? {} : { borderColor: 'rgba(255,255,255,0.2)', color: 'text.secondary' }),
        }}
      >
        {label}
        {selected.length > 0 && (
          <Chip label={selected.length} size="small"
            sx={{ ml:1, height:16, fontSize:10, bgcolor:'rgba(255,255,255,0.25)', color:'inherit' }} />
        )}
      </Button>

      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical:'bottom', horizontal:'left' }}
        transformOrigin={{ vertical:'top', horizontal:'left' }}
        PaperProps={{ sx:{ mt:0.5, minWidth:180, bgcolor:'background.paper', border:'1px solid rgba(255,255,255,0.1)' } }}
      >
        <Box sx={{ py:1 }}>
          {options.map(opt => (
            <FormControlLabel
              key={opt}
              control={
                <Checkbox
                  size="small"
                  checked={selected.includes(opt)}
                  onChange={(e) => onChange(filterKey, opt, e.target.checked)}
                  sx={{ py:0.5, pl:1.5 }}
                />
              }
              label={<Typography variant="body2" sx={{ fontSize:13 }}>{opt}</Typography>}
              sx={{ display:'flex', mx:0, pr:2 }}
            />
          ))}
        </Box>
      </Popover>
    </>
  )
}

// ---------------------------------------------------------------------------
// LogHistoryPanel
// ---------------------------------------------------------------------------
function LogHistoryPanel({ backupId, open }: { backupId: number; open: boolean }) {
  const { data, isLoading } = useQuery<{ total: number; items: BackupLog[] }>({
    queryKey: ['backup-logs-full', backupId],
    enabled: open,
    queryFn: () => backupApi.getLogs(backupId, { limit: 10 }).then((r) => r.data),
  })
  return (
    <Collapse in={open} timeout="auto" unmountOnExit>
      <Box sx={{ bgcolor:'rgba(255,255,255,0.03)', px:4, py:2, borderTop:'1px solid rgba(255,255,255,0.06)' }}>
        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform:'uppercase', letterSpacing:1 }}>
          Yedekleme Geçmişi
        </Typography>
        {isLoading ? (
          <Box sx={{ display:'flex', justifyContent:'center', py:2 }}><CircularProgress size={20}/></Box>
        ) : !data?.items.length ? (
          <Typography variant="body2" color="text.secondary" sx={{ py:1.5 }}>Henüz log kaydı yok.</Typography>
        ) : (
          <Table size="small" sx={{ mt:1 }}>
            <TableHead>
              <TableRow>
                {['Tarih','Durum','Teknisyen','Notlar'].map(h => (
                  <TableCell key={h} sx={{ fontSize:11, color:'text.secondary', py:0.75 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.items.map((log) => (
                <TableRow key={log.id} sx={{ '&:last-child td':{border:0} }}>
                  <TableCell sx={{ fontSize:12, py:0.75, whiteSpace:'nowrap' }}>
                    {new Date(log.operation_date).toLocaleString('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}
                  </TableCell>
                  <TableCell sx={{ py:0.75 }}>
                    <Box sx={{ display:'flex', alignItems:'center', gap:0.75 }}>
                      <Box sx={{ width:8, height:8, borderRadius:'50%', bgcolor:LOG_STATUS_COLOR[log.status]??'#8b95a7', flexShrink:0 }}/>
                      <Typography variant="caption" fontWeight={600}>{log.status}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ fontSize:12, py:0.75 }}>{log.technician_name??'—'}</TableCell>
                  <TableCell sx={{ fontSize:12, py:0.75, color:'text.secondary', maxWidth:300 }}>
                    <Typography variant="caption" noWrap>{log.notes??'—'}</Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>
    </Collapse>
  )
}

// ---------------------------------------------------------------------------
// Ana bileşen
// ---------------------------------------------------------------------------
export default function BackupsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const hasWritePermission = canWrite(user)
  const hasDeletePermission = canDelete(user)

  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState<Record<string, string[]>>({
    classification_name:[], backup_type:[], frequency:[], status:[],
  })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<number|null>(null)
  const [form, setForm] = useState({...EMPTY_FORM})
  const [snack, setSnack] = useState('')
  const [snackSeverity, setSnackSeverity] = useState<'info'|'success'|'error'|'warning'>('info')
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())
  const [logDialog, setLogDialog] = useState<{open:boolean;backupId:number|null;serverName:string}>(
    {open:false,backupId:null,serverName:''}
  )
  const [logForm, setLogForm] = useState({status:'Başarılı',notes:''})
  const [isSavingLog, setIsSavingLog] = useState(false)

  const toggleRow = (id: number) => setExpandedRows(prev => {
    const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next
  })

  const handleFilterChange = (key: string, val: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      [key]: checked ? [...(prev[key]??[]), val] : (prev[key]??[]).filter(v => v !== val),
    }))
  }
  const clearFilters = () => setFilters({classification_name:[],backup_type:[],frequency:[],status:[]})
  const totalActiveFilters = Object.values(filters).flat().length

  const showSnack = (msg: string, severity: typeof snackSeverity = 'info') => { setSnack(msg); setSnackSeverity(severity) }

  // Stats (grafik için)
  const { data: statsData } = useQuery<{
    labels: string[]; data: number[]; raw_counts: Record<string,number>; total: number
  }>({
    queryKey: ['backups-stats'],
    queryFn: () => backupApi.getStats().then(r => r.data),
    staleTime: 60_000,
  })

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const r = await backupApi.exportExcel()
      const url = window.URL.createObjectURL(new Blob([r.data]))
      const a = document.createElement('a'); a.href=url; a.setAttribute('download','oyak_grc_backups.xlsx')
      document.body.appendChild(a); a.click(); a.remove(); window.URL.revokeObjectURL(url)
      showSnack('Excel indirildi','success')
    } catch { showSnack('İndirme başarısız','error') }
    finally { setIsExporting(false) }
  }

  const handleImportClick = () => fileInputRef.current?.click()
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    if (!file.name.endsWith('.xlsx')) { showSnack('Sadece .xlsx kabul edilir','error'); return }
    setIsImporting(true)
    try {
      const r = await backupApi.importExcel(file)
      const { success_count, error_count } = r.data
      queryClient.invalidateQueries({ queryKey:['backups'] })
      showSnack(`${success_count} eklendi${error_count>0?`, ${error_count} hatalı`:''}`, error_count>0?'warning':'success')
    } catch (err: any) { showSnack(err.response?.data?.detail||'Yükleme başarısız','error') }
    finally { setIsImporting(false); if (fileInputRef.current) fileInputRef.current.value='' }
  }

  const { data, isLoading, refetch } = useQuery<{total:number;items:Backup[]}>({
    queryKey: ['backups'],
    queryFn: () => backupApi.list({}).then(r => r.data),
  })

  const backupIds = data?.items.map(b => b.id) ?? []
  const logsQueries = useQuery<Record<number,BackupLog|null>>({
    queryKey: ['backup-last-logs', backupIds],
    enabled: backupIds.length > 0,
    queryFn: async () => {
      const results = await Promise.allSettled(
        backupIds.map(id => backupApi.getLogs(id,{limit:1}).then(r => ({id,log:r.data.items?.[0]??null})))
      )
      return Object.fromEntries(
        results.filter((r): r is PromiseFulfilledResult<{id:number;log:BackupLog|null}> => r.status==='fulfilled')
          .map(r => [r.value.id, r.value.log])
      )
    },
  })
  const lastLogMap = logsQueries.data ?? {}

  // Filtrelenmiş liste
  const filtered = useMemo(() => {
    return (data?.items ?? []).filter(b => {
      if (searchTerm && !b.responsible_person?.toLowerCase().includes(searchTerm.toLowerCase())) return false
      if (filters.classification_name.length && !filters.classification_name.includes(b.classification_name)) return false
      if (filters.backup_type.length && !filters.backup_type.includes(b.backup_type)) return false
      if (filters.frequency.length && !filters.frequency.includes(b.frequency)) return false
      if (filters.status.length) {
        const ds = resolveBackupStatus(b, lastLogMap[b.id])
        if (!filters.status.includes(ds)) return false
      }
      return true
    })
  }, [data, searchTerm, filters, lastLogMap])

  const createMutation = useMutation({
    mutationFn: (d: object) => backupApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({queryKey:['backups']}); showSnack('Oluşturuldu','success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail||'Hata','error'),
  })
  const updateMutation = useMutation({
    mutationFn: ({id,d}:{id:number;d:object}) => backupApi.update(id,d),
    onSuccess: () => { queryClient.invalidateQueries({queryKey:['backups']}); showSnack('Güncellendi','success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail||'Hata','error'),
  })
  const deleteMutation = useMutation({
    mutationFn: (id: number) => backupApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({queryKey:['backups']}); showSnack('Silindi','success') },
    onError: (e: any) => showSnack(e.response?.data?.detail||'Hata','error'),
  })

  const openCreate = () => { setForm({...EMPTY_FORM}); setEditId(null); setDialogOpen(true) }
  const openEdit = (b: Backup) => {
    setForm({
      classification_code:b.classification_code, classification_name:b.classification_name,
      server_name:b.server_name, ip_address:b.ip_address||'', backup_type:b.backup_type,
      backup_target_server:b.backup_target_server||'', retention_period_days:b.retention_period_days||30,
      frequency:b.frequency, location:b.location||'', responsible_person:b.responsible_person||'',
      description:b.description||'',
    })
    setEditId(b.id); setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }
  const handleSubmit = () => {
    if (!form.server_name.trim()) return showSnack('Sunucu adı zorunludur','error')
    if (editId) updateMutation.mutate({id:editId,d:form}); else createMutation.mutate(form)
  }
  const handleDelete = (id: number, name: string) => {
    if (confirm(`"${name}" kaydını silmek istiyor musunuz?`)) deleteMutation.mutate(id)
  }
  const openLogDialog = (b: Backup) => { setLogForm({status:'Başarılı',notes:''}); setLogDialog({open:true,backupId:b.id,serverName:b.server_name}) }
  const closeLogDialog = () => setLogDialog({open:false,backupId:null,serverName:''})
  const handleSaveLog = async () => {
    if (!logDialog.backupId) return; setIsSavingLog(true)
    try {
      await backupApi.createLog(logDialog.backupId,{operation_date:new Date().toISOString(),status:logForm.status,notes:logForm.notes||undefined})
      queryClient.invalidateQueries({queryKey:['backup-last-logs']})
      queryClient.invalidateQueries({queryKey:['backup-logs-full',logDialog.backupId]})
      showSnack(`Kaydedildi: ${logForm.status}`,'success'); closeLogDialog()
    } catch (err: any) { showSnack(err.response?.data?.detail||'Hata','error') }
    finally { setIsSavingLog(false) }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending
  const TOTAL_COLS = hasWritePermission ? 16 : 15

  return (
    <Box>
      <input type="file" accept=".xlsx" ref={fileInputRef} style={{display:'none'}} onChange={handleFileChange}/>

      {/* Başlık */}
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Yedekleme Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">Sistem yedekleme kayıtlarını yönetin</Typography>
        </Box>
        <Box sx={{ display:'flex', gap:1.5 }}>
          <Tooltip title="Tüm kayıtları .xlsx olarak indir"><span>
            <Button variant="outlined" color="success" startIcon={isExporting?<CircularProgress size={16}/>:<FileDownload/>} onClick={handleExport} disabled={isExporting}>Excel İndir</Button>
          </span></Tooltip>
          {hasWritePermission && <Tooltip title=".xlsx dosyasından içe aktar"><span>
            <Button variant="outlined" color="primary" startIcon={isImporting?<CircularProgress size={16}/>:<FileUpload/>} onClick={handleImportClick} disabled={isImporting}>Excel Yükle</Button>
          </span></Tooltip>}
          {hasWritePermission && <Button variant="contained" startIcon={<Add/>} onClick={openCreate}>Yeni Yedekleme Kaydı</Button>}
        </Box>
      </Box>

      {!hasWritePermission && <Alert severity="info" sx={{mb:3}}>Görüntüleyici rolündesiniz.</Alert>}

      {/* GRAFİK KARTI */}
      {statsData && (
        <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2, mb:3 }}>

          {/* Halka Grafik */}
          <Card>
            <CardContent>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb:1 }}>
                Yedekleme Başarı Oranları
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Her sunucunun en güncel log durumu baz alınmıştır
              </Typography>
              <Box sx={{ height:220, mt:1 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statsData.labels.map((label, i) => ({
                        name: label,
                        value: statsData.data[i],
                        count: statsData.raw_counts[label],
                      }))}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statsData.labels.map((label) => (
                        <Cell
                          key={label}
                          fill={
                            label === 'Başarılı'     ? '#22c55e' :
                            label === 'Başarısız'    ? '#ef4444' :
                            label === 'Atlandı'      ? '#f59e0b' :
                            label === 'Devam Ediyor' ? '#3b82f6' :
                                                       '#8b95a7'
                          }
                        />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: number, name: string, props: any) =>
                        [`${value}%  (${props.payload.count} sunucu)`, name]
                      }
                      contentStyle={{
                        background: '#131c2e',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={10}
                      formatter={(value) => (
                        <span style={{ fontSize:12, color:'#8b95a7' }}>{value}</span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>

          {/* İstatistik Kartları */}
          <Card>
            <CardContent>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb:2 }}>
                Durum Özeti
              </Typography>
              <Box sx={{ display:'flex', flexDirection:'column', gap:1.5 }}>
                {statsData.labels.map((label, i) => {
                  const color =
                    label === 'Başarılı'     ? '#22c55e' :
                    label === 'Başarısız'    ? '#ef4444' :
                    label === 'Atlandı'      ? '#f59e0b' :
                    label === 'Devam Ediyor' ? '#3b82f6' : '#8b95a7'
                  const count   = statsData.raw_counts[label]
                  const percent = statsData.data[i]
                  return (
                    <Box key={label}>
                      <Box sx={{ display:'flex', justifyContent:'space-between', mb:0.4 }}>
                        <Box sx={{ display:'flex', alignItems:'center', gap:1 }}>
                          <Box sx={{ width:10, height:10, borderRadius:'50%', bgcolor:color, flexShrink:0 }}/>
                          <Typography variant="body2" sx={{ fontSize:13 }}>{label}</Typography>
                        </Box>
                        <Box sx={{ display:'flex', alignItems:'center', gap:1.5 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ fontSize:12 }}>
                            {count} sunucu
                          </Typography>
                          <Typography variant="body2" fontWeight={700} sx={{ fontSize:13, color, minWidth:40, textAlign:'right' }}>
                            %{percent}
                          </Typography>
                        </Box>
                      </Box>
                      {/* Progress bar */}
                      <Box sx={{ height:6, borderRadius:3, bgcolor:'rgba(255,255,255,0.07)', overflow:'hidden' }}>
                        <Box sx={{ height:'100%', width:`${percent}%`, bgcolor:color, borderRadius:3,
                          transition:'width 0.8s ease' }}/>
                      </Box>
                    </Box>
                  )
                })}
                <Box sx={{ mt:1, pt:1.5, borderTop:'1px solid rgba(255,255,255,0.08)', display:'flex', justifyContent:'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Toplam Sunucu</Typography>
                  <Typography variant="caption" fontWeight={700}>{statsData.total}</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>

        </Box>
      )}

      {/* FİLTRE + ARAMA BARI */}
      <Card sx={{ p:2, mb:3 }}>
        {/* Arama satırı */}
        <Box sx={{ display:'flex', gap:2, alignItems:'center', mb:1.5 }}>
          <TextField size="small" placeholder="Sorumlu kişi ara..." value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            slotProps={{ input:{ startAdornment:<Search sx={{color:'text.secondary',mr:1}}/> } }}
            sx={{ minWidth:260 }}/>
          <IconButton onClick={() => refetch()} color="primary"><Refresh/></IconButton>
          {totalActiveFilters > 0 && (
            <Tooltip title="Tüm filtreleri temizle">
              <Chip
                label={`${totalActiveFilters} filtre aktif`}
                onDelete={clearFilters}
                deleteIcon={<ClearAll/>}
                color="primary" variant="outlined" size="small"
              />
            </Tooltip>
          )}
        </Box>

        {/* Filtre dropdown butonları */}
        <Box sx={{ display:'flex', gap:1, flexWrap:'wrap' }}>
          {(Object.keys(FILTER_OPTIONS) as (keyof typeof FILTER_OPTIONS)[]).map(key => (
            <FilterDropdown
              key={key}
              filterKey={key}
              label={FILTER_LABELS[key]}
              options={FILTER_OPTIONS[key]}
              selected={filters[key] ?? []}
              onChange={handleFilterChange}
            />
          ))}
        </Box>

        {/* Aktif filtre chip'leri */}
        {totalActiveFilters > 0 && (
          <Box sx={{ display:'flex', gap:0.75, flexWrap:'wrap', mt:1.5, pt:1.5, borderTop:'1px solid rgba(255,255,255,0.07)' }}>
            {Object.entries(filters).flatMap(([key, vals]) =>
              vals.map(val => (
                <Chip
                  key={`${key}-${val}`}
                  label={`${FILTER_LABELS[key]}: ${val}`}
                  size="small"
                  onDelete={() => handleFilterChange(key, val, false)}
                  sx={{ fontSize:11 }}
                />
              ))
            )}
          </Box>
        )}
      </Card>

      {/* Sonuç sayısı */}
      <Typography variant="caption" color="text.secondary" sx={{ mb:1, display:'block' }}>
        {filtered.length} kayıt gösteriliyor{data?.total && data.total !== filtered.length ? ` (toplam ${data.total})` : ''}
      </Typography>

      {/* Tablo */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell width={48}/>
                <TableCell align="center"><strong>Kod</strong></TableCell>
                <TableCell><strong>Sınıflandırma</strong></TableCell>
                <TableCell><strong>Sunucu Adı</strong></TableCell>
                <TableCell><strong>IP</strong></TableCell>
                <TableCell><strong>Yedekleme Tipi</strong></TableCell>
                <TableCell><strong>Hedef Sunucu</strong></TableCell>
                <TableCell align="center"><strong>Saklama</strong></TableCell>
                <TableCell><strong>Sıklık</strong></TableCell>
                <TableCell><strong>Lokasyon</strong></TableCell>
                <TableCell><strong>Sorumlu</strong></TableCell>
                <TableCell align="center"><strong>Son İşlem</strong></TableCell>
                <TableCell align="center"><strong>Durum</strong></TableCell>
                <TableCell align="center"><strong>Son Güncelleme</strong></TableCell>
                {hasWritePermission && <TableCell align="center"><strong>İşlemler</strong></TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={TOTAL_COLS} align="center" sx={{py:4}}><CircularProgress/></TableCell></TableRow>
              ) : filtered.length===0 ? (
                <TableRow><TableCell colSpan={TOTAL_COLS} align="center" sx={{py:4}}>
                  <Typography color="text.secondary">
                    {totalActiveFilters > 0 ? 'Filtreyle eşleşen kayıt bulunamadı.' : 'Kayıt bulunamadı.'}
                  </Typography>
                </TableCell></TableRow>
              ) : filtered.map(b => {
                const isExpanded = expandedRows.has(b.id)
                const displayStatus = resolveBackupStatus(b, lastLogMap[b.id])
                const chip = STATUS_CHIP[displayStatus]
                return (
                  <>
                    <TableRow key={`row-${b.id}`} hover sx={{'& > td':{borderBottom:isExpanded?0:undefined}}}>
                      <TableCell sx={{py:0.5,px:1}}>
                        <Tooltip title={isExpanded?'Geçmişi gizle':'Geçmişi görüntüle'}>
                          <IconButton size="small" onClick={() => toggleRow(b.id)} sx={{color:'text.secondary'}}>
                            {isExpanded ? <KeyboardArrowUp fontSize="small"/> : <KeyboardArrowDown fontSize="small"/>}
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                      <TableCell align="center"><Typography variant="body2" fontWeight={600}>{b.classification_code}</Typography></TableCell>
                      <TableCell><Chip label={b.classification_name} size="small" variant="outlined" color={classificationColors[b.classification_code]}/></TableCell>
                      <TableCell><Typography variant="body2" fontWeight={600}>{b.server_name}</Typography></TableCell>
                      <TableCell><Typography variant="body2" color="text.secondary">{b.ip_address||'—'}</Typography></TableCell>
                      <TableCell><Chip label={b.backup_type} size="small" variant="outlined"/></TableCell>
                      <TableCell><Typography variant="body2">{b.backup_target_server||'—'}</Typography></TableCell>
                      <TableCell align="center"><Typography variant="body2">{b.retention_period_days?`${b.retention_period_days} gün`:'—'}</Typography></TableCell>
                      <TableCell><Chip label={b.frequency} size="small" variant="outlined" color="primary"/></TableCell>
                      <TableCell><Typography variant="body2" noWrap sx={{maxWidth:150}}>{b.location||'—'}</Typography></TableCell>
                      <TableCell><Typography variant="body2">{b.responsible_person||'—'}</Typography></TableCell>
                      <TableCell align="center">
                        {logsQueries.isLoading ? <CircularProgress size={14}/> : (
                          <Typography variant="body2" color="text.secondary" sx={{fontSize:12}}>
                            {lastLogMap[b.id] ? new Date(lastLogMap[b.id]!.operation_date).toLocaleDateString('tr-TR') : '—'}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        {logsQueries.isLoading ? <CircularProgress size={14}/> : (
                          <Chip label={chip.label} color={chip.color} size="small" sx={chip.sx}/>
                        )}
                      </TableCell>

                      {/* Son Güncelleme — sadece bugünün tarihi gösterilir */}
                      <TableCell align="center">
                        {logsQueries.isLoading ? <CircularProgress size={14}/> : (() => {
                          const log = lastLogMap[b.id]
                          if (!log) return <Typography variant="body2" color="text.disabled" sx={{fontSize:12}}>—</Typography>
                          const logDate  = new Date(log.operation_date)
                          const today    = new Date()
                          const isToday  =
                            logDate.getFullYear() === today.getFullYear() &&
                            logDate.getMonth()    === today.getMonth()    &&
                            logDate.getDate()     === today.getDate()
                          return isToday ? (
                            <Typography variant="body2" color="text.secondary" sx={{fontSize:12,whiteSpace:'nowrap'}}>
                              {logDate.toLocaleString('tr-TR',{ day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                            </Typography>
                          ) : (
                            <Typography variant="body2" color="text.disabled" sx={{fontSize:12}}>—</Typography>
                          )
                        })()}
                      </TableCell>

                      {hasWritePermission && (
                        <TableCell align="center">
                          <Tooltip title="Yedekleme durumu gir">
                            <IconButton size="small" color="success" onClick={() => openLogDialog(b)}><CheckCircleOutline fontSize="small"/></IconButton>
                          </Tooltip>
                          <IconButton size="small" onClick={() => openEdit(b)}><Edit fontSize="small"/></IconButton>
                          {hasDeletePermission && (
                            <IconButton size="small" color="error" onClick={() => handleDelete(b.id,b.server_name)}><Delete fontSize="small"/></IconButton>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                    <TableRow key={`expand-${b.id}`}>
                      <TableCell colSpan={TOTAL_COLS} sx={{p:0,border:isExpanded?undefined:0}}>
                        <LogHistoryPanel backupId={b.id} open={isExpanded}/>
                      </TableCell>
                    </TableRow>
                  </>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Kayıt Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          {editId?'Yedekleme Kaydını Düzenle':'Yeni Yedekleme Kaydı'}
          <IconButton onClick={closeDialog} size="small"><Close/></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:2,pt:1}}>
            <TextField label="Sunucu Adı *" fullWidth size="small" value={form.server_name} onChange={e => setForm({...form,server_name:e.target.value})}/>
            <TextField label="IP Adresi" fullWidth size="small" value={form.ip_address} onChange={e => setForm({...form,ip_address:e.target.value})}/>
            <TextField label="Sınıflandırma Kodu" fullWidth size="small" type="number" value={form.classification_code} onChange={e => setForm({...form,classification_code:Number(e.target.value)})}/>
            <TextField select label="Sınıflandırma Adı" fullWidth size="small" value={form.classification_name} onChange={e => setForm({...form,classification_name:e.target.value})}>
              {['Düşük','Orta','Yüksek','Çok Yüksek'].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </TextField>
            <TextField select label="Yedekleme Tipi" fullWidth size="small" value={form.backup_type} onChange={e => setForm({...form,backup_type:e.target.value})}>
              {['Azure Backup','Veeam Backup','Acronis Backup','Commvault','Veritas NetBackup','Diğer'].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </TextField>
            <TextField label="Yedeklendiği Sunucu" fullWidth size="small" value={form.backup_target_server} onChange={e => setForm({...form,backup_target_server:e.target.value})}/>
            <TextField label="Saklama Süresi (Gün)" fullWidth size="small" type="number" value={form.retention_period_days} onChange={e => setForm({...form,retention_period_days:Number(e.target.value)})}/>
            <TextField select label="Sıklık" fullWidth size="small" value={form.frequency} onChange={e => setForm({...form,frequency:e.target.value})}>
              {['Günlük','Haftalık','Aylık','Saatlik','Gerçek Zamanlı'].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
            </TextField>
            <TextField label="Lokasyon" fullWidth size="small" value={form.location} onChange={e => setForm({...form,location:e.target.value})}/>
            <TextField label="Sorumlu Kişi" fullWidth size="small" value={form.responsible_person} onChange={e => setForm({...form,responsible_person:e.target.value})}/>
            <TextField label="Açıklama" fullWidth size="small" multiline rows={2} value={form.description} onChange={e => setForm({...form,description:e.target.value})} sx={{gridColumn:'1 / -1'}}/>
          </Box>
        </DialogContent>
        <DialogActions sx={{px:3,pb:2}}>
          <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSaving} startIcon={isSaving?<CircularProgress size={16}/>:undefined}>
            {editId?'Güncelle':'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Onay Dialog */}
      <Dialog open={logDialog.open} onClose={closeLogDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>Yedekleme Durumu Gir</Typography>
            <Typography variant="body2" color="text.secondary">{logDialog.serverName} için yedekleme durumu</Typography>
          </Box>
          <IconButton onClick={closeLogDialog} size="small"><Close/></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{display:'flex',flexDirection:'column',gap:2,pt:1}}>
            <TextField select label="Durum *" fullWidth size="small" value={logForm.status} onChange={e => setLogForm({...logForm,status:e.target.value})}>
              {[{value:'Başarılı',color:'#22c55e'},{value:'Başarısız',color:'#ef4444'},{value:'Atlandı',color:'#f59e0b'},{value:'Devam Ediyor',color:'#3b82f6'}].map(opt=>(
                <MenuItem key={opt.value} value={opt.value}>
                  <Box sx={{display:'flex',alignItems:'center',gap:1}}>
                    <Box sx={{width:10,height:10,borderRadius:'50%',bgcolor:opt.color,flexShrink:0}}/>
                    {opt.value}
                  </Box>
                </MenuItem>
              ))}
            </TextField>
            <TextField label="Notlar (isteğe bağlı)" fullWidth size="small" multiline rows={3} value={logForm.notes} onChange={e => setLogForm({...logForm,notes:e.target.value})}/>
            <Alert severity="info" sx={{py:0.5}}>İşlem tarihi olarak <strong>şu anki zaman</strong> kullanılacak. Teknisyen adı oturumunuzdan otomatik alınacak.</Alert>
          </Box>
        </DialogContent>
        <DialogActions sx={{px:3,pb:2}}>
          <Button onClick={closeLogDialog} disabled={isSavingLog}>İptal</Button>
          <Button variant="contained"
            color={logForm.status==='Başarılı'?'success':logForm.status==='Başarısız'?'error':'primary'}
            onClick={handleSaveLog} disabled={isSavingLog}
            startIcon={isSavingLog?<CircularProgress size={16}/>:<CheckCircleOutline/>}>
            Kaydet
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={() => setSnack('')} anchorOrigin={{vertical:'bottom',horizontal:'center'}}>
        <Alert severity={snackSeverity} onClose={() => setSnack('')}>{snack}</Alert>
      </Snackbar>
    </Box>
  )
}
