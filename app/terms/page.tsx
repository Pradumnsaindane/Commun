import type { Metadata } from 'next'
import { AgentForgeLegal } from '@/components/agentforge/site'

export const metadata: Metadata = { title: 'Terms · draft' }

export default function TermsPage() {
  return <AgentForgeLegal kind="terms" />
}
