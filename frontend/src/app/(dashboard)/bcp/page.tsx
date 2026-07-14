'use client'
import { Box, Typography, Card, CardContent, Chip } from '@mui/material'
import { HealthAndSafety } from '@mui/icons-material'

export default function BCPPage() {
  return (
    <Box>
      <Box sx={{ display:'flex', alignItems:'center', gap:2, mb:3 }}>
        <Typography variant="h5" fontWeight={700}>İş Sürekliliği (BCP/DR)</Typography>
        <Chip label="Faz 3" color="default" size="small"/>
      </Box>
      <Card>
        <CardContent sx={{ py:8, display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
          <HealthAndSafety sx={{ fontSize:64, color:'text.disabled' }}/>
          <Typography variant="h6" color="text.secondary">Bu modül yakında kullanıma açılacak</Typography>
          <Typography variant="body2" color="text.disabled" textAlign="center" maxWidth={400}>
            İş sürekliliği planları, kritik süreçler, RTO/RPO hedefleri ve felaket kurtarma testlerini bu modülden yönetebileceksiniz.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  )
}
