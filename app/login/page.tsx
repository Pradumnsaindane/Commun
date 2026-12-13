import type { Metadata } from 'next'
import { AgentForgeAuth } from '@/components/agentforge/auth'

export const metadata: Metadata = { title: 'Sign in' }

export default function LoginPage() {
  return <AgentForgeAuth mode="login" />
}
