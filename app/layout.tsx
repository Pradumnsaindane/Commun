import type { Metadata, Viewport } from 'next'
import './globals.css'
import './agentforge.css'
import { AppShell } from '@/components/layout/app-shell'
import { geistMono, geistSans } from '@/lib/fonts'

export const metadata: Metadata = {
  title: {
    default: 'AgentForge — The Code Editor for AI Agents',
    template: '%s — AgentForge',
  },
  description: 'Build, orchestrate, and deploy intelligent AI agents from a unified developer workspace.',
  openGraph: {
    type: 'website',
    siteName: 'AgentForge',
    title: 'AgentForge — The Code Editor for AI Agents',
    description: 'Build, orchestrate, and deploy intelligent AI agents from one developer workspace.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AgentForge — The Code Editor for AI Agents',
    description: 'A product preview for the AI agent developer workspace.',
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
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
