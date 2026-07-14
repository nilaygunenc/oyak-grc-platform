'use client'

import { useState } from 'react'
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, TextField, MenuItem, CircularProgress,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, Snackbar, Tooltip,
} from '@mui/material'
import { Add, Edit, PersonOff, PersonAdd, Close, Refresh, Search } from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { userApi } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

interface UserItem {
  id: number; username: string; email: string; full_name: string | null
  role: string; is_active: boolean; last_login_at: string | null; created_at: string
}

const ROLE_OPTIONS = [
  { value: 'admin',       label: 'Admin',        color: 'error'   as const },
  { value: 'grc_manager', label: 'GRC Manager',  color: 'warning' as const },
  { value: 'auditor',     label: 'Denetçi',      color: 'info'    as const },
  { value: 'risk_owner',  label: 'Risk Sahibi',  color: 'default' as const },
  { value: 'viewer',      label: 'İzleyici',     color: 'success' as const },
]
const roleInfo = Object.fromEntries(ROLE_OPTIONS.map(r => [r.value, r]))

const EMPTY_FORM = { username:'', email:'', full_name:'', password:'', role:'viewer' }

export default function IAMPage() {
  const queryClient = useQueryClient()
  const { user: me } = useAuth()
  const isAdmin = me?.role === 'admin'

  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<number|null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [snack, setSnack] = useState('')
  const [snackSev, setSnackSev] = useState<'success'|'error'|'info'|'warning'>('info')

  const showSnack = (msg: string, sev: typeof snackSev = 'info') => { setSnack(msg); setSnackSev(sev) }

  const { data, isLoading, refetch } = useQuery<{ total: number; items: UserItem[] }>({
    queryKey: ['users'],
    queryFn: () => userApi.list({}).then(r => r.data),
    enabled: isAdmin,
  })

  const createMut = useMutation({
    mutationFn: (d: object) => userApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); showSnack('Kullanıcı oluşturuldu', 'success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const roleMut = useMutation({
    mutationFn: ({ id, role }: { id: number; role: string }) => userApi.updateRole(id, role),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); showSnack('Rol güncellendi', 'success'); closeDialog() },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })
  const deactivateMut = useMutation({
    mutationFn: (id: number) => userApi.deactivate(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); showSnack('Kullanıcı devre dışı bırakıldı', 'success') },
    onError: (e: any) => showSnack(e.response?.data?.detail || 'Hata', 'error'),
  })

  const filtered = (data?.items ?? []).filter(u =>
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    (u.full_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const openCreate = () => { setForm({ ...EMPTY_FORM }); setEditId(null); setDialogOpen(true) }
  const openEdit = (u: UserItem) => {
    setForm({ username: u.username, email: u.email, full_name: u.full_name || '', password: '', role: u.role })
    setEditId(u.id); setDialogOpen(true)
  }
  const closeDialog = () => { setDialogOpen(false); setEditId(null) }

  const handleSubmit = () => {
    if (editId) {
      roleMut.mutate({ id: editId, role: form.role })
    } else {
      if (!form.username || !form.email || !form.password)
        return showSnack('Kullanıcı adı, e-posta ve şifre zorunludur', 'error')
      createMut.mutate(form)
    }
  }

  if (!isAdmin) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="warning">Bu sayfaya erişim yalnızca Admin rolü ile mümkündür.</Alert>
      </Box>
    )
  }

  const isSaving = createMut.isPending || roleMut.isPending

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Kimlik & Erişim Yönetimi</Typography>
          <Typography variant="body2" color="text.secondary">Kullanıcıları ve rollerini yönetin</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add/>} onClick={openCreate}>Yeni Kullanıcı</Button>
      </Box>

      {/* İstatistik kartları */}
      <Box sx={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:2, mb:3 }}>
        {ROLE_OPTIONS.map(r => {
          const count = (data?.items ?? []).filter(u => u.role === r.value && u.is_active).length
          return (
            <Card key={r.value}>
              <Box sx={{ p:2 }}>
                <Typography variant="caption" color="text.secondary">{r.label}</Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt:0.5 }}>{isLoading ? '—' : count}</Typography>
              </Box>
            </Card>
          )
        })}
      </Box>

      <Card sx={{ p:2, mb:3 }}>
        <Box sx={{ display:'flex', gap:2, alignItems:'center' }}>
          <TextField size="small" placeholder="Kullanıcı adı, ad veya e-posta ara..." value={search}
            onChange={e => setSearch(e.target.value)}
            slotProps={{ input:{ startAdornment:<Search sx={{ color:'text.secondary', mr:1 }}/> } }}
            sx={{ minWidth:320 }}/>
          <IconButton onClick={() => refetch()} color="primary"><Refresh/></IconButton>
          <Typography variant="caption" color="text.secondary" sx={{ ml:'auto' }}>
            {filtered.length} kullanıcı
          </Typography>
        </Box>
      </Card>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Kullanıcı Adı</strong></TableCell>
                <TableCell><strong>Ad Soyad</strong></TableCell>
                <TableCell><strong>E-posta</strong></TableCell>
                <TableCell align="center"><strong>Rol</strong></TableCell>
                <TableCell align="center"><strong>Durum</strong></TableCell>
                <TableCell><strong>Son Giriş</strong></TableCell>
                <TableCell align="center"><strong>İşlemler</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py:4 }}><CircularProgress/></TableCell></TableRow>
              ) : filtered.map(u => {
                const ri = roleInfo[u.role]
                const isMe = me?.id === u.id
                return (
                  <TableRow key={u.id} hover sx={{ opacity: u.is_active ? 1 : 0.5 }}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{u.username}</Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2">{u.full_name || '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{u.email}</Typography></TableCell>
                    <TableCell align="center">
                      <Chip label={ri?.label ?? u.role} size="small" color={ri?.color ?? 'default'}/>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={u.is_active ? 'Aktif' : 'Pasif'} size="small"
                        color={u.is_active ? 'success' : 'default'} variant="outlined"/>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize:12 }}>
                        {u.last_login_at ? new Date(u.last_login_at).toLocaleDateString('tr-TR') : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Rol Değiştir">
                        <IconButton size="small" onClick={() => openEdit(u)}><Edit fontSize="small"/></IconButton>
                      </Tooltip>
                      {!isMe && u.is_active && (
                        <Tooltip title="Devre Dışı Bırak">
                          <IconButton size="small" color="warning"
                            onClick={() => { if(confirm(`"${u.username}" devre dışı bırakılsın mı?`)) deactivateMut.mutate(u.id) }}>
                            <PersonOff fontSize="small"/>
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          {editId ? 'Rol Güncelle' : 'Yeni Kullanıcı'}
          <IconButton onClick={closeDialog} size="small"><Close/></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2, pt:1 }}>
            {!editId && <>
              <TextField label="Kullanıcı Adı *" fullWidth size="small" value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}/>
              <TextField label="E-posta *" fullWidth size="small" type="email" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}/>
              <TextField label="Ad Soyad" fullWidth size="small" value={form.full_name}
                onChange={e => setForm({ ...form, full_name: e.target.value })}/>
              <TextField label="Şifre *" fullWidth size="small" type="password" value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}/>
            </>}
            <TextField select label="Rol" fullWidth size="small" value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value })} sx={{ gridColumn: editId ? '1 / -1' : undefined }}>
              {ROLE_OPTIONS.map(r => <MenuItem key={r.value} value={r.value}>{r.label}</MenuItem>)}
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px:3, pb:2 }}>
          <Button onClick={closeDialog} disabled={isSaving}>İptal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSaving}
            startIcon={isSaving ? <CircularProgress size={16}/> : <PersonAdd/>}>
            {editId ? 'Rolü Güncelle' : 'Kullanıcı Oluştur'}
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
