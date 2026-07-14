'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Box, Typography, Card, CardContent, CardHeader, Grid,
  TextField, Button, Select, MenuItem, FormControl, InputLabel,
  Slider, Alert, CircularProgress, Divider, Paper,
} from '@mui/material'
import { ArrowBack, Save } from '@mui/icons-material'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { riskApi } from '@/lib/api'
import { RiskCreate } from '@/types'
import RiskLevelChip from '@/components/ui/RiskLevelChip'

const schema = z.object({
  title: z.string().min(5, 'En az 5 karakter giriniz'),
  description: z.string().optional(),
  threat: z.string().optional(),
  vulnerability: z.string().optional(),
  impact: z.number().min(1).max(5),
  likelihood: z.number().min(1).max(5),
  status: z.enum(['open', 'mitigating', 'accepted', 'closed']),
})

type FormData = z.infer<typeof schema>

const getRiskLevel = (score: number) => {
  if (score >= 20) return 'critical'
  if (score >= 12) return 'high'
  if (score >= 6)  return 'medium'
  return 'low'
}

const impactLabels: Record<number, string> = {
  1: '1 — Minimal',
  2: '2 — Düşük',
  3: '3 — Orta',
  4: '4 — Yüksek',
  5: '5 — Felaket',
}

const likelihoodLabels: Record<number, string> = {
  1: '1 — Çok Nadir',
  2: '2 — Nadir',
  3: '3 — Mümkün',
  4: '4 — Muhtemel',
  5: '5 — Neredeyse Kesin',
}

export default function NewRiskPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const { control, register, watch, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { impact: 3, likelihood: 3, status: 'open' },
  })

  const impact = watch('impact', 3)
  const likelihood = watch('likelihood', 3)
  const riskScore = impact * likelihood
  const riskLevel = getRiskLevel(riskScore) as 'critical' | 'high' | 'medium' | 'low'

  const mutation = useMutation({
    mutationFn: (data: RiskCreate) => riskApi.create(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      router.push(`/risks/${res.data.id}`)
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { detail?: string } } }
      setSubmitError(e?.response?.data?.detail || 'Risk kaydedilemedi')
    },
  })

  const onSubmit = (data: FormData) => {
    setSubmitError(null)
    mutation.mutate(data as RiskCreate)
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button startIcon={<ArrowBack />} onClick={() => router.push('/risks')} variant="text">
          Geri
        </Button>
        <Typography variant="h5" fontWeight={700}>Yeni Risk Oluştur</Typography>
      </Box>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Grid container spacing={3}>
          {/* Form fields */}
          <Grid item xs={12} md={8}>
            <Card>
              <CardHeader title="Risk Bilgileri" titleTypographyProps={{ variant: 'h6', fontWeight: 600 }} />
              <CardContent>
                {submitError && (
                  <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSubmitError(null)}>
                    {submitError}
                  </Alert>
                )}

                <TextField
                  {...register('title')}
                  label="Risk Başlığı *"
                  fullWidth
                  margin="normal"
                  error={!!errors.title}
                  helperText={errors.title?.message}
                />

                <TextField
                  {...register('description')}
                  label="Açıklama"
                  fullWidth
                  margin="normal"
                  multiline
                  rows={3}
                />

                <Grid container spacing={2} sx={{ mt: 0 }}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      {...register('threat')}
                      label="Tehdit Kaynağı"
                      fullWidth
                      margin="normal"
                      placeholder="Örn: Siber saldırgan, İç kullanıcı"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      {...register('vulnerability')}
                      label="Zafiyet"
                      fullWidth
                      margin="normal"
                      placeholder="Örn: Zayıf şifre politikası"
                    />
                  </Grid>
                </Grid>

                <FormControl fullWidth margin="normal">
                  <InputLabel>Başlangıç Durumu</InputLabel>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <Select {...field} label="Başlangıç Durumu">
                        <MenuItem value="open">Açık</MenuItem>
                        <MenuItem value="mitigating">Azaltılıyor</MenuItem>
                        <MenuItem value="accepted">Kabul Edildi</MenuItem>
                      </Select>
                    )}
                  />
                </FormControl>
              </CardContent>
            </Card>
          </Grid>

          {/* Scoring panel */}
          <Grid item xs={12} md={4}>
            <Card sx={{ position: 'sticky', top: 88 }}>
              <CardHeader title="Risk Skoru" titleTypographyProps={{ variant: 'h6', fontWeight: 600 }} />
              <CardContent>
                {/* Impact slider */}
                <Typography variant="subtitle2" gutterBottom>
                  Etki (Impact): <strong>{impactLabels[impact]}</strong>
                </Typography>
                <Controller
                  name="impact"
                  control={control}
                  render={({ field }) => (
                    <Slider
                      {...field}
                      min={1} max={5} step={1}
                      marks={[1,2,3,4,5].map(v => ({ value: v, label: String(v) }))}
                      onChange={(_, val) => field.onChange(val)}
                      color={impact >= 4 ? 'error' : impact === 3 ? 'warning' : 'primary'}
                    />
                  )}
                />

                <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                  Olasılık (Likelihood): <strong>{likelihoodLabels[likelihood]}</strong>
                </Typography>
                <Controller
                  name="likelihood"
                  control={control}
                  render={({ field }) => (
                    <Slider
                      {...field}
                      min={1} max={5} step={1}
                      marks={[1,2,3,4,5].map(v => ({ value: v, label: String(v) }))}
                      onChange={(_, val) => field.onChange(val)}
                      color={likelihood >= 4 ? 'error' : likelihood === 3 ? 'warning' : 'primary'}
                    />
                  )}
                />

                <Divider sx={{ my: 2 }} />

                {/* Live score display */}
                <Paper
                  variant="outlined"
                  sx={{ p: 2, textAlign: 'center', bgcolor: 'grey.50' }}
                >
                  <Typography variant="caption" color="text.secondary">Hesaplanan Risk Skoru</Typography>
                  <Typography
                    variant="h2"
                    fontWeight={900}
                    color={
                      riskLevel === 'critical' ? 'error.main' :
                      riskLevel === 'high' ? 'warning.main' :
                      riskLevel === 'medium' ? 'info.main' : 'success.main'
                    }
                  >
                    {riskScore}
                  </Typography>
                  <Box sx={{ mt: 1 }}>
                    <RiskLevelChip level={riskLevel} />
                  </Box>
                  <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                    {impact} × {likelihood} = {riskScore}
                  </Typography>
                </Paper>

                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  size="large"
                  startIcon={mutation.isPending ? <CircularProgress size={18} color="inherit" /> : <Save />}
                  disabled={mutation.isPending}
                  sx={{ mt: 2 }}
                >
                  {mutation.isPending ? 'Kaydediliyor...' : 'Riski Kaydet'}
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </form>
    </Box>
  )
}
