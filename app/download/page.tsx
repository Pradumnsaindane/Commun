import type { Metadata } from 'next'
import { AgentForgeDownload } from '@/components/agentforge/site'

export const metadata: Metadata = { title: 'Downloads' }

export default async function DownloadPage({ searchParams }: { searchParams: Promise<{ platform?: string }> }) {
  const { platform } = await searchParams
  return <AgentForgeDownload platform={platform === 'windows' ? 'windows' : 'mac'} />
}
