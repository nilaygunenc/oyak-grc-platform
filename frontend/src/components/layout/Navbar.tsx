'use client'

import {
  AppBar, Toolbar, Typography, Box, IconButton, Avatar,
  Menu, MenuItem, Tooltip, Chip, Divider,
} from '@mui/material'
import { Notifications, Logout, Person } from '@mui/icons-material'
import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { DRAWER_WIDTH } from './Sidebar'

const roleLabels: Record<string, { label: string; color: 'error' | 'warning' | 'info' | 'default' | 'success' }> = {
  admin:       { label: 'Admin',       color: 'error'   },
  grc_manager: { label: 'GRC Manager', color: 'warning' },
  auditor:     { label: 'Denetçi',     color: 'info'    },
  risk_owner:  { label: 'Risk Sahibi', color: 'default' },
  viewer:      { label: 'İzleyici',    color: 'success' },
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)

  const role = user?.role ?? 'viewer'
  const roleInfo = roleLabels[role] ?? { label: role, color: 'default' }

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        width: `calc(100% - ${DRAWER_WIDTH}px)`,
        ml: `${DRAWER_WIDTH}px`,
        bgcolor: '#0c1322',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between' }}>

        {/* Left: Page title area (filled by each page via context in future) */}
        <Box />

        {/* Right: Actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {/* Role badge */}
          <Chip
            label={roleInfo.label}
            color={roleInfo.color}
            size="small"
            variant="outlined"
          />

          {/* Notifications (placeholder) */}
          <Tooltip title="Bildirimler">
            <IconButton size="small">
              <Notifications fontSize="small" sx={{ color: '#8b95a7' }} />
            </IconButton>
          </Tooltip>

          {/* User avatar & menu */}
          <Tooltip title={user?.full_name || user?.username || ''}>
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small">
              <Avatar
                sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}
              >
                {(user?.full_name || user?.username || '?')[0].toUpperCase()}
              </Avatar>
            </IconButton>
          </Tooltip>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2" fontWeight={600}>
                {user?.full_name || user?.username}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user?.email}
              </Typography>
            </Box>
            <Divider />
            <MenuItem onClick={() => setAnchorEl(null)}>
              <Person fontSize="small" sx={{ mr: 1 }} /> Profilim
            </MenuItem>
            <MenuItem onClick={logout} sx={{ color: 'error.main' }}>
              <Logout fontSize="small" sx={{ mr: 1 }} /> Çıkış Yap
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  )
}
