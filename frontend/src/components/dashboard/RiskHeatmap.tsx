'use client'

import { Box, Typography, Card, CardContent, CardHeader, Tooltip, Skeleton } from '@mui/material'
import { useRouter } from 'next/navigation'
import { HeatmapData, RiskLevel } from '@/types'

const CELL_SIZE = 64

const levelColors: Record<RiskLevel, string> = {
  low:      '#4CAF50',
  medium:   '#FF9800',
  high:     '#F44336',
  critical: '#B71C1C',
}

const getCellLevel = (impact: number, likelihood: number): RiskLevel => {
  const score = impact * likelihood
  if (score >= 20) return 'critical'
  if (score >= 12) return 'high'
  if (score >= 6)  return 'medium'
  return 'low'
}

interface Props {
  data?: HeatmapData
  loading?: boolean
}

export default function RiskHeatmap({ data, loading }: Props) {
  const router = useRouter()

  // Build lookup: "impact_likelihood" → count
  const cellMap: Record<string, number> = {}
  data?.cells.forEach((c) => {
    cellMap[`${c.impact}_${c.likelihood}`] = c.count
  })

  const handleCellClick = (impact: number, likelihood: number, count: number) => {
    if (count === 0) return
    const level = getCellLevel(impact, likelihood)
    router.push(`/risks?risk_level=${level}`)
  }

  return (
    <Card>
      <CardHeader
        title="Risk Heatmap"
        subheader="Etki × Olasılık matrisi (tıklayarak risklere gidin)"
        titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
      />
      <CardContent>
        {loading ? (
          <Skeleton variant="rectangular" height={340} />
        ) : (
          <Box>
            {/* Y-axis label */}
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              {/* Y axis */}
              <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', mr: 0.5 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                    height: CELL_SIZE * 5,
                    display: 'flex', alignItems: 'center',
                    letterSpacing: 1,
                  }}
                >
                  ETKİ (Impact)
                </Typography>
              </Box>

              {/* Grid */}
              <Box>
                {[5, 4, 3, 2, 1].map((impact) => (
                  <Box key={impact} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ width: 16, textAlign: 'right', fontWeight: 600 }}
                    >
                      {impact}
                    </Typography>
                    {[1, 2, 3, 4, 5].map((likelihood) => {
                      const count = cellMap[`${impact}_${likelihood}`] || 0
                      const level = getCellLevel(impact, likelihood)
                      const color = levelColors[level]
                      return (
                        <Tooltip
                          key={likelihood}
                          title={`Etki: ${impact}, Olasılık: ${likelihood} | Skor: ${impact * likelihood} (${level.toUpperCase()}) | ${count} Risk`}
                        >
                          <Box
                            onClick={() => handleCellClick(impact, likelihood, count)}
                            sx={{
                              width: CELL_SIZE,
                              height: CELL_SIZE,
                              bgcolor: count > 0 ? color : `${color}22`,
                              border: '2px solid',
                              borderColor: count > 0 ? color : `${color}44`,
                              borderRadius: 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: count > 0 ? 'pointer' : 'default',
                              transition: 'transform 0.15s, box-shadow 0.15s',
                              '&:hover': count > 0 ? {
                                transform: 'scale(1.08)',
                                boxShadow: `0 4px 12px ${color}66`,
                              } : {},
                            }}
                          >
                            {count > 0 && (
                              <Typography
                                variant="h6"
                                fontWeight={700}
                                sx={{ color: 'white', textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}
                              >
                                {count}
                              </Typography>
                            )}
                          </Box>
                        </Tooltip>
                      )
                    })}
                  </Box>
                ))}

                {/* X-axis labels */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5, ml: '22px' }}>
                  {[1, 2, 3, 4, 5].map((l) => (
                    <Typography
                      key={l}
                      variant="caption"
                      color="text.secondary"
                      sx={{ width: CELL_SIZE, textAlign: 'center', fontWeight: 600 }}
                    >
                      {l}
                    </Typography>
                  ))}
                </Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', textAlign: 'center', ml: '22px', mt: 0.5, letterSpacing: 1 }}
                >
                  OLASILIK (Likelihood)
                </Typography>
              </Box>
            </Box>

            {/* Legend */}
            <Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
              {(['low', 'medium', 'high', 'critical'] as RiskLevel[]).map((level) => (
                <Box key={level} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Box sx={{ width: 14, height: 14, borderRadius: 0.5, bgcolor: levelColors[level] }} />
                  <Typography variant="caption" textTransform="capitalize">{level}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}
