'use client'
import { Box, Typography, Card, CardContent, Chip } from '@mui/material'
import { LocalShipping } from '@mui/icons-material'

export default function VendorsPage() {
  return (
    <Box>
      <Box sx={{ display:'flex', alignItems:'center', gap:2, mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Tedarikçi Güvenliği</Typography>
        <Chip label="Faz 3" color="default" size="small"/>
      </Box>
      <Card>
        <CardContent sx={{ py:8, display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
          <LocalShipping sx={{ fontSize:64, color:'text.disabled' }}/>
          <Typography variant="h6" color="text.secondary">Bu modül yakında kullanıma açılacak</Typography>
          <Typography variant="body2" color="text.disabled" textAlign="center" maxWidth={400}>
            Tedarikçi risk değerlendirmeleri, sözleşme takibi ve güvenlik anketlerini bu modülden yönetebileceksiniz.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  )
}
