import type { Metadata } from 'next'
import { Rajdhani, Onest } from 'next/font/google'
import './globals.css'

const display = Rajdhani({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const body = Onest({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'IPL Auction AI — Bid. Build. Win.',
  description: 'Real-time IPL auction game powered by Google Gemini. Compete against 9 AI franchises.',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: 'any' }],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} antialiased`}>
        {children}
      </body>
    </html>
  )
}
