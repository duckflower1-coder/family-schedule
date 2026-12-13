import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '우리가족 일정',
  description: '가족 구성원의 캘린더를 한곳에서 함께 보는 일정표',
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#4f7cff' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
