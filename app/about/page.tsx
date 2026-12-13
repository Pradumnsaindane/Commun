import type { Metadata } from 'next'
import { AgentForgeAbout } from '@/components/agentforge/site'

export const metadata: Metadata = { title: 'About us', description: 'The story, principles, and product direction behind AgentForge.' }

export default function AboutPage() {
  return <AgentForgeAbout />
}
