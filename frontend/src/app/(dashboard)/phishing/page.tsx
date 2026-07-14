'use client'
import { Box, Typography, Card, CardContent, Chip } from '@mui/material'
import { PhishingOutlined } from '@mui/icons-material'

export default function PhishingPage() {
  return (
    <Box>
      <Box sx={{ display:'flex', alignItems:'center', gap:2, mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Phishing Testleri</Typography>
        <Chip label="Faz 3" color="default" size="small"/>
      </Box>
      <Card>
        <CardContent sx={{ py:8, display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
          <PhishingOutlined sx={{ fontSize:64, color:'text.disabled' }}/>
          <Typography variant="h6" color="text.secondary">Bu modül yakında kullanıma açılacak</Typography>
          <Typography variant="body2" color="text.disabled" textAlign="center" maxWidth={400}>
            Kimlik avı simülasyon kampanyaları, sonuç analizi ve farkındalık skorlarını bu modülden yönetebileceksiniz.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  )
}
