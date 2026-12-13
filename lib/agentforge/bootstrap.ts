import type { User } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'

export async function ensureAgentForgeAccount(user: User) {
  if (!user.email_confirmed_at) return { ok: false as const, message: 'Verify your email before opening a workspace.' }
  const admin = createAdminClient()
  if (!admin) return { ok: false as const, message: 'Server database credentials are not configured.' }

  const { data: existing, error: profileError } = await admin
    .from('profiles')
    .select('id,status')
    .eq('id', user.id)
    .maybeSingle()
  if (profileError) return { ok: false as const, message: 'The account profile could not be loaded.' }
  if (existing && !['ACTIVE', 'PENDING_VERIFICATION'].includes(existing.status)) {
    return { ok: false as const, message: 'This account is not allowed to open a workspace.' }
  }

  if (!existing) {
    const displayName = String(user.user_metadata?.display_name ?? user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'AgentForge builder').slice(0, 100)
    const { error } = await admin.from('profiles').insert({
      id: user.id,
      display_name: displayName.length >= 2 ? displayName : 'AgentForge builder',
      role: 'USER',
      status: 'ACTIVE',
      onboarding_completed: true,
    })
    if (error && error.code !== '23505') return { ok: false as const, message: 'The account profile could not be created.' }
  } else if (existing.status === 'PENDING_VERIFICATION') {
    const { error } = await admin.from('profiles').update({ status: 'ACTIVE', onboarding_completed: true, updated_at: new Date().toISOString() }).eq('id', user.id)
    if (error) return { ok: false as const, message: 'The verified account could not be activated.' }
  }

  const displayName = String(user.user_metadata?.display_name ?? user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'AgentForge builder').slice(0, 100)
  const { error: agentProfileError } = await admin.from('agentforge_profiles').upsert(
    { user_id: user.id, display_name: displayName.length >= 2 ? displayName : 'AgentForge builder' },
    { onConflict: 'user_id', ignoreDuplicates: true }
  )
  if (agentProfileError) return { ok: false as const, message: 'The workspace profile could not be prepared.' }
  return { ok: true as const }
}
