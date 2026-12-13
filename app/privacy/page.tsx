import type { Metadata } from 'next'
import { AgentForgeLegal } from '@/components/agentforge/site'

export const metadata: Metadata = { title: 'Privacy · draft' }

export default function PrivacyPage() {
  return <AgentForgeLegal kind="privacy" />
}
