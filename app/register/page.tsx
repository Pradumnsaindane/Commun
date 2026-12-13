import type { Metadata } from 'next'
import { AgentForgeAuth } from '@/components/agentforge/auth'

export const metadata: Metadata = { title: 'Create an account' }

export default function RegisterPage() {
  return <AgentForgeAuth mode="register" />
}
