'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Toolbar, Typography, Box, Chip, Divider,
} from '@mui/material'
import {
  Dashboard, Warning, VerifiedUser, Policy, FindInPage,
  Inventory, People, BugReport, Business, FactCheck,
  LocalShipping, HealthAndSafety, School, PhishingOutlined,
  AssignmentTurnedIn, Insights, AccountTree,
} from '@mui/icons-material'

export const DRAWER_WIDTH = 260

const navItems = [
  { label: 'Dashboard',               path: '/dashboard',    icon: <Dashboard />,        badge: null },
  { label: 'Risk Yönetimi',           path: '/risks',        icon: <Warning />,           badge: 'Faz 1' },
  { label: 'Uyum Yönetimi',           path: '/compliance',   icon: <VerifiedUser />,      badge: 'Faz 1' },
  { label: 'Politika & Doküman',       path: '/policies',     icon: <Policy />,            badge: 'Faz 1' },
  { label: 'Denetim & Bulgular',       path: '/findings',     icon: <FindInPage />,        badge: 'Faz 2' },
  { label: 'BGYS Organizasyon Bağlamı', path: '/isms/organizational-context', icon: <AccountTree />, badge: 'Yeni' },
  { label: 'İç Denetim Programı',      path: '/isms/audit-program', icon: <AssignmentTurnedIn />, badge: 'Yeni' },
  { label: 'Uygulama Bildirisi (SoA)', path: '/isms/soa',     icon: <FactCheck />,         badge: 'Yeni' },
  { label: 'Hedefler & KPI\'lar',      path: '/isms/objectives', icon: <Insights />,       badge: 'Yeni' },
  { label: 'Varlık Yönetimi',         path: '/assets',       icon: <Inventory />,         badge: 'Faz 2' },
  { label: 'Kimlik & Erişim (IAM)',    path: '/iam',          icon: <People />,            badge: 'Faz 1' },
  { label: 'Güvenlik İstisnaları',    path: '/security-exceptions', icon: <FactCheck />,         badge: 'Yeni' },
  { label: 'Olay Yönetimi',           path: '/incidents',    icon: <BugReport />,         badge: 'Faz 2' },
  { label: 'Yedekleme Yönetimi',      path: '/backups',      icon: <HealthAndSafety />,   badge: 'Yeni' },
  { label: 'Sanal Makine Yönetimi',   path: '/vms',          icon: <Inventory />,         badge: 'Yeni' },
  { label: 'Kurumsal Yönetişim',      path: '/governance',   icon: <Business />,          badge: 'Faz 3' },
  { label: 'Tedarikçi Güvenliği',     path: '/vendors',      icon: <LocalShipping />,     badge: 'Faz 3' },
  { label: 'İş Sürekliliği (BCP/DR)', path: '/bcp',          icon: <HealthAndSafety />,   badge: 'Faz 3' },
  { label: 'Eğitim & Farkındalık',   path: '/training',     icon: <School />,            badge: 'Faz 3' },
  { label: 'Phishing Testleri',       path: '/phishing',     icon: <PhishingOutlined />,  badge: 'Faz 3' },
]

const badgeColor: Record<string, 'success' | 'warning' | 'default' | 'info'> = {
  'Faz 1': 'success',
  'Faz 2': 'warning',
  'Faz 3': 'default',
  'Yeni': 'info',
}

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
          bgcolor: '#0c1322',
          color: 'white',
          borderRight: '1px solid rgba(255,255,255,0.07)',
        },
      }}
    >
      {/* Header */}
      <Toolbar sx={{ px: 2, py: 1.5 }}>
        <Box>
          <Typography variant="h6" fontWeight={700} color="white" lineHeight={1.2}>
            GRC Platform
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
            OYAK Çimento
          </Typography>
        </Box>
      </Toolbar>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

      {/* Navigation */}
      <List sx={{ pt: 1, px: 1 }}>
        {navItems.map((item) => {
          const isActive = pathname === item.path || pathname.startsWith(item.path + '/')
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.25 }}>
              <ListItemButton
                component={Link}
                href={item.path}
                selected={isActive}
                sx={{
                  borderRadius: 1.5,
                  py: 0.9,
                  '&.Mui-selected': {
                    bgcolor: 'rgba(255,255,255,0.12)',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' },
                  },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.07)' },
                }}
              >
                <ListItemIcon
                  sx={{
                    color: isActive ? '#90CAF9' : 'rgba(255,255,255,0.6)',
                    minWidth: 38,
                    '& .MuiSvgIcon-root': { fontSize: 20 },
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: 13,
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? 'white' : 'rgba(255,255,255,0.75)',
                  }}
                />
                {item.badge && (
                  <Chip
                    label={item.badge}
                    size="small"
                    color={badgeColor[item.badge]}
                    sx={{ height: 18, fontSize: 10, ml: 0.5 }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          )
        })}
      </List>
    </Drawer>
  )
}
