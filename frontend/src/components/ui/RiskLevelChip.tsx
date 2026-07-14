import { Chip } from '@mui/material'
import { RiskLevel } from '@/types'

const config: Record<RiskLevel, { label: string; color: 'error' | 'warning' | 'info' | 'success' }> = {
  critical: { label: 'Kritik',  color: 'error'   },
  high:     { label: 'Yüksek', color: 'warning'  },
  medium:   { label: 'Orta',   color: 'info'     },
  low:      { label: 'Düşük',  color: 'success'  },
}

export default function RiskLevelChip({ level }: { level: RiskLevel }) {
  const { label, color } = config[level] ?? { label: level, color: 'default' }
  return <Chip label={label} color={color} size="small" />
}
