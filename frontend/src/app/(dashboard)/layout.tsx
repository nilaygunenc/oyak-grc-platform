'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Box } from '@mui/material'
import Sidebar, { DRAWER_WIDTH } from '@/components/layout/Sidebar'
import Navbar from '@/components/layout/Navbar'
import { useAuth } from '@/context/AuthContext'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  // Guard: redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  if (isLoading || !user) return null

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Sidebar />
      <Navbar />
      <Box
  component="main"
  sx={{
    flexGrow: 1,  // Kalan tüm alanı otomatik doldurur
    // width: `calc(100% - ${DRAWER_WIDTH}px)`, // BUNA GEREK YOK (SİL)
    // ml: `${DRAWER_WIDTH}px`,                 // BOŞLUĞU YARATAN BU! (SİL)
    mt: '64px',   // Navbar için üstten boşluk (Kalsın)
    minHeight: 'calc(100vh - 64px)',
    overflow: 'auto',
    p: 3,
    boxSizing: 'border-box',
  }}
>
  {children}
</Box>
    </Box>
  )
}
