'use client'

import { useParams, useRouter } from 'next/navigation'
import {
  Box, Typography, Card, CardContent, CardHeader, Grid, Chip,
  Button, Divider, List, ListItem, ListItemText, ListItemIcon,
  Alert, CircularProgress,
} from '@mui/material'
import {
  ArrowBack, Edit, Article, Policy, Inventory,
  Warning, CheckCircle,
} from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { riskApi } from '@/lib/api'
import { RiskDetail } from '@/types'
import RiskLevelChip from '@/components/ui/RiskLevelChip'
import StatusChip from '@/components/ui/StatusChip'
import { useAuth } from '@/context/AuthContext'
import { isManagerOrAbove } from '@/lib/auth'

export default function RiskDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { user } = useAuth()

  const { data: risk, isLoading, error } = useQuery<RiskDetail>({
    queryKey: ['risk', id],
    queryFn: () => riskApi.get(Number(id)).then((r) => r.data),
  })

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    )
  }

  if (error || !risk) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        Risk bulunamadı veya erişim izniniz yok.
      </Alert>
    )
  }

  const scoreColor =
    risk.risk_score >= 20 ? '#D32F2F' :
    risk.risk_score >= 12 ? '#F57C00' :
    risk.risk_score >= 6  ? '#1976D2' : '#2E7D32'

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button startIcon={<ArrowBack />} onClick={() => router.push('/risks')} variant="text">
          Geri
        </Button>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" fontWeight={700}>
            #{risk.id} — {risk.title}
          </Typography>
        </Box>
        {isManagerOrAbove(user) && (
          <Button
            variant="contained"
            startIcon={<Edit />}
            onClick={() => router.push(`/risks/${risk.id}/edit`)}
          >
            Düzenle
          </Button>
        )}
      </Box>

      <Grid container spacing={3}>
        {/* Main info card */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardHeader
              title="Risk Bilgileri"
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
            />
            <CardContent>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Seviye</Typography>
                  <Box mt={0.5}><RiskLevelChip level={risk.risk_level} /></Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Durum</Typography>
                  <Box mt={0.5}><StatusChip status={risk.status} /></Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Sorumlu</Typography>
                  <Typography variant="body2" fontWeight={500} mt={0.5}>
                    {risk.owner?.full_name || risk.owner?.username || '—'}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Güncellenme</Typography>
                  <Typography variant="body2" mt={0.5}>
                    {new Date(risk.updated_at).toLocaleDateString('tr-TR')}
                  </Typography>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {risk.description && (
                <>
                  <Typography variant="subtitle2" gutterBottom>Açıklama</Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {risk.description}
                  </Typography>
                </>
              )}

              {risk.threat && (
                <>
                  <Typography variant="subtitle2" gutterBottom>Tehdit</Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {risk.threat}
                  </Typography>
                </>
              )}

              {risk.vulnerability && (
                <>
                  <Typography variant="subtitle2" gutterBottom>Zafiyet</Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {risk.vulnerability}
                  </Typography>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Score card */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                Risk Skoru (Etki × Olasılık)
              </Typography>
              <Typography
                variant="h1"
                fontWeight={900}
                sx={{ color: scoreColor, my: 1, fontSize: '4rem' }}
              >
                {risk.risk_score}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 1 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Etki</Typography>
                  <Typography variant="h5" fontWeight={700}>{risk.impact}</Typography>
                </Box>
                <Typography variant="h4" color="text.secondary" alignSelf="center">×</Typography>
                <Box>
                  <Typography variant="caption" color="text.secondary">Olasılık</Typography>
                  <Typography variant="h5" fontWeight={700}>{risk.likelihood}</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>

          {/* Mapped regulations count */}
          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>Bağlantı Özeti</Typography>
              {[
                { label: 'Mevzuat',    count: risk.regulations?.length || 0, icon: <Article fontSize="small" color="primary" /> },
                { label: 'Politika',   count: risk.policies?.length || 0,    icon: <Policy fontSize="small" color="secondary" /> },
                { label: 'Varlık',     count: risk.assets?.length || 0,      icon: <Inventory fontSize="small" color="action" /> },
              ].map((item) => (
                <Box key={item.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {item.icon}
                    <Typography variant="body2">{item.label}</Typography>
                  </Box>
                  <Chip label={item.count} size="small" />
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>

        {/* Mapped Regulations */}
        {(risk.regulations?.length || 0) > 0 && (
          <Grid item xs={12} md={4}>
            <Card>
              <CardHeader
                avatar={<Article color="primary" />}
                title="Bağlı Mevzuatlar"
                titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
              />
              <List dense>
                {risk.regulations.map((reg) => (
                  <ListItem key={reg.id}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <CheckCircle fontSize="small" color="primary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={`${reg.framework_name} — ${reg.article_number}`}
                      secondary={reg.title}
                      primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                    <StatusChip status={reg.compliance_status} />
                  </ListItem>
                ))}
              </List>
            </Card>
          </Grid>
        )}

        {/* Mapped Policies */}
        {(risk.policies?.length || 0) > 0 && (
          <Grid item xs={12} md={4}>
            <Card>
              <CardHeader
                avatar={<Policy color="secondary" />}
                title="Bağlı Politikalar"
                titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
              />
              <List dense>
                {risk.policies.map((pol) => (
                  <ListItem key={pol.id}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <Policy fontSize="small" color="secondary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={pol.title}
                      secondary={`v${pol.version}`}
                      primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                    />
                    <StatusChip status={pol.status} />
                  </ListItem>
                ))}
              </List>
            </Card>
          </Grid>
        )}

        {/* Mapped Assets */}
        {(risk.assets?.length || 0) > 0 && (
          <Grid item xs={12} md={4}>
            <Card>
              <CardHeader
                avatar={<Inventory />}
                title="Etkilenen Varlıklar"
                titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
              />
              <List dense>
                {risk.assets.map((asset) => (
                  <ListItem key={asset.id}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <Warning fontSize="small" color={asset.criticality === 'critical' ? 'error' : 'action'} />
                    </ListItemIcon>
                    <ListItemText
                      primary={asset.name}
                      secondary={`${asset.asset_type} • ${asset.criticality}`}
                      primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                    />
                  </ListItem>
                ))}
              </List>
            </Card>
          </Grid>
        )}
      </Grid>
    </Box>
  )
}
