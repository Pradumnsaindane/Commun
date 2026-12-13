import { agentForgeContext, agentForgeDatabaseError, isUuid } from '@/server/agentforge/http'

export async function GET(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const workspaceId = new URL(request.url).searchParams.get('workspace_id')
  if (!isUuid(workspaceId)) return Response.json({ error: 'Choose a valid workspace.' }, { status: 400 })
  const { data: members, error } = await context!.supabase.from('agentforge_workspace_members').select('workspace_id,user_id,role,created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: true })
  if (error) return agentForgeDatabaseError(error, 'Workspace members could not be loaded.')
  const ids = (members ?? []).map((member) => member.user_id)
  const currentMember = (members ?? []).find((member) => member.user_id === context!.user!.id)
  const [{ data: profiles, error: profilesError }, { data: invites, error: invitesError }] = await Promise.all([
    ids.length ? context!.supabase.from('agentforge_profiles').select('user_id,display_name,company,avatar_path').in('user_id', ids) : Promise.resolve({ data: [], error: null }),
    currentMember && ['owner', 'admin'].includes(currentMember.role)
      ? context!.supabase.from('agentforge_workspace_invites').select('id,email,role,expires_at,accepted_at,created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: false }).limit(100)
      : Promise.resolve({ data: [], error: null }),
  ])
  if (profilesError || invitesError) return agentForgeDatabaseError(profilesError ?? invitesError, 'Team information could not be loaded.')
  const profileById = new Map((profiles ?? []).map((profile) => [profile.user_id, profile]))
  return Response.json({ members: (members ?? []).map((member) => ({ ...member, profile: profileById.get(member.user_id) ?? null })), invites: invites ?? [] })
}
