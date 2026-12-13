import type { Metadata } from 'next'
import { AgentForgeBlog } from '@/components/agentforge/site'

export const metadata: Metadata = { title: 'Field notes', description: 'Ideas for building reliable AI agent systems.' }

export default function BlogPage() {
  return <AgentForgeBlog />
}
