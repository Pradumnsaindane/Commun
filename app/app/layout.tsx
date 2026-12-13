import { redirect } from 'next/navigation'
import { AgentForgeAppShell } from '@/components/agentforge/application'
import { ensureAgentForgeAccount } from '@/lib/agentforge/bootstrap'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AgentForgeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/app')
  if (!user.email_confirmed_at) redirect('/verify-email')

  const account = await ensureAgentForgeAccount(user)
  const { data: profile } = await supabase.from('agentforge_profiles').select('display_name').eq('user_id', user.id).maybeSingle()
  return <AgentForgeAppShell email={user.email ?? ''} displayName={profile?.display_name ?? user.user_metadata?.display_name ?? user.email?.split('@')[0] ?? 'Builder'} setupError={account.ok ? undefined : account.message}>{children}</AgentForgeAppShell>
}
