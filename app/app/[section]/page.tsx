import { notFound } from 'next/navigation'
import { AgentForgeWorkspacePage } from '@/components/agentforge/application'
import { createClient } from '@/lib/supabase/server'

const sections = ['overview', 'agents', 'workflows', 'runs', 'analytics', 'integrations', 'team', 'billing', 'settings', 'profile']

export default async function AgentForgeSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  if (!sections.includes(section)) notFound()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()
  const { data: profile } = await supabase.from('agentforge_profiles').select('display_name').eq('user_id', user.id).maybeSingle()
  return <AgentForgeWorkspacePage section={section} email={user.email ?? ''} displayName={profile?.display_name ?? user.user_metadata?.display_name ?? 'Builder'} />
}
