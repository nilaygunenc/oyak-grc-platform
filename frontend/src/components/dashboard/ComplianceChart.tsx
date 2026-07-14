'use client'

import { Card, CardContent, CardHeader, Skeleton, Box, Typography } from '@mui/material'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LabelList,
} from 'recharts'
import { ComplianceChartData } from '@/types'

interface Props {
  data?: ComplianceChartData
  loading?: boolean
}

const getBarColor = (pct: number) => {
  if (pct >= 80) return '#2E7D32'
  if (pct >= 50) return '#F57C00'
  return '#C62828'
}

export default function ComplianceChart({ data, loading }: Props) {
  const chartData = data?.frameworks.map((f) => ({
    name: f.framework_name,
    pct: f.compliance_percentage,
    compliant: f.compliant,
    total: f.total,
  })) || []

  return (
    <Card>
      <CardHeader
        title="Uyum Oranları"
        subheader="Mevzuata göre uyum yüzdesi"
        titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
      />
      <CardContent>
        {loading ? (
          <Skeleton variant="rectangular" height={250} />
        ) : chartData.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">Henüz mevzuat verisi yok</Typography>
          </Box>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value: number, _name: string, props) => [
                  `${value}% (${props.payload.compliant}/${props.payload.total} madde)`,
                  'Uyum Oranı',
                ]}
              />
              <Bar dataKey="pct" radius={[4, 4, 0, 0]} maxBarSize={80}>
                <LabelList dataKey="pct" position="top" formatter={(v: number) => `${v}%`} style={{ fontSize: 12, fontWeight: 600 }} />
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={getBarColor(entry.pct)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
