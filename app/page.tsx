import type { Metadata } from 'next'
import { AgentForgeHome } from '@/components/agentforge/site'

/**
 * Public homepage: the developer-social marketing experience.
 *
 * The previous temporary maintenance page remains intact in
 * components/site/maintenance-page.tsx for rollback. To restore it, render
 * <MaintenancePage /> here instead.
 */
export const metadata: Metadata = {
  title: { absolute: 'AgentForge — The Code Editor for AI Agents' },
  description: 'Build, orchestrate, and deploy intelligent AI agents from a unified developer workspace.',
}

export default function HomePage() {
  return <AgentForgeHome />
}
