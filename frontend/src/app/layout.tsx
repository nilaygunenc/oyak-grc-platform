import type { Metadata } from 'next'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: 'GRC Platform — OYAK Çimento',
  description: 'Kurumsal GRC ve Siber Güvenlik Yönetim Platformu',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body style={{ margin: 0, padding: 0, fontFamily: 'Roboto, sans-serif', overflowX: 'hidden', boxSizing: 'border-box' }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
