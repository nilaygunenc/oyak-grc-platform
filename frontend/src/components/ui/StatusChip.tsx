import { Chip } from '@mui/material'

const STATUS_MAP: Record<string, { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info' }> = {
  // Risk statuses
  open:       { label: 'Açık',            color: 'error'   },
  mitigating: { label: 'Azaltılıyor',     color: 'warning' },
  accepted:   { label: 'Kabul Edildi',    color: 'info'    },
  closed:     { label: 'Kapalı',          color: 'success' },
  // Policy statuses
  draft:              { label: 'Taslak',        color: 'default' },
  pending_approval:   { label: 'Onay Bekliyor', color: 'warning' },
  approved:           { label: 'Onaylandı',     color: 'success' },
  archived:           { label: 'Arşivlendi',    color: 'default' },
  // Compliance statuses
  compliant:           { label: 'Uyumlu',          color: 'success' },
  partially_compliant: { label: 'Kısmen Uyumlu',   color: 'warning' },
  non_compliant:       { label: 'Uyumsuz',          color: 'error'   },
  // Finding statuses
  in_progress: { label: 'Devam Ediyor', color: 'primary' },
}

export default function StatusChip({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] ?? { label: status, color: 'default' }
  return <Chip label={cfg.label} color={cfg.color} size="small" />
}
