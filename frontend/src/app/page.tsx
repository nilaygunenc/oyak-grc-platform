'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { CircularProgress, Box } from '@mui/material'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to dashboard (layout guard handles auth check)
    router.push('/dashboard')
  }, [router])

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <CircularProgress />
    </Box>
  )
}
