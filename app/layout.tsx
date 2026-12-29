import type { Metadata, Viewport } from 'next'
import './globals.css'
import './commun.css'
import './commun-workspace.css'
import './commun-classic.css'
import './commun-agentforge.css'
import { AppShell } from '@/components/layout/app-shell'
import { geistMono, geistSans } from '@/lib/fonts'

export const metadata: Metadata = {
  title: {
    default: 'Commun.dev — Make something. Learn out loud.',
    template: '%s — Commun.dev',
  },
  description: 'Share code, find your people, learn in public, and build together on Commun.dev.',
  openGraph: {
    type: 'website',
    siteName: 'Commun.dev',
    title: 'Commun.dev — Make something. Learn out loud.',
    description: 'A community for developers to share code, find collaborators, and learn together.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Commun.dev — A community for people who build',
    description: 'Share what you are building and learn alongside other developers.',
  },
}

export const viewport: Viewport = {
  themeColor: '#EDE7DE',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
