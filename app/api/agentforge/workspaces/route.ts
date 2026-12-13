import { z } from 'zod'
import { readJson } from '@/server/http/response'
import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit } from '@/server/agentforge/http'

const createSchema = z.object({ name: z.string().trim().min(2).max(100) }).strict()

export async function GET() {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const { data: memberships, error: memberError } = await context!.supabase
    .from('agentforge_workspace_members').select('workspace_id,role').eq('user_id', context!.user!.id)
  if (memberError) return agentForgeDatabaseError(memberError, 'Workspaces could not be loaded.')
  const ids = (memberships ?? []).map((item) => item.workspace_id)
  if (!ids.length) return Response.json({ workspaces: [] })
  const { data, error } = await context!.supabase.from('agentforge_workspaces').select('id,name,created_by,created_at,updated_at').in('id', ids).order('created_at', { ascending: true })
  if (error) return agentForgeDatabaseError(error, 'Workspaces could not be loaded.')
  const roles = new Map((memberships ?? []).map((item) => [item.workspace_id, item.role]))
  return Response.json({ workspaces: (data ?? []).map((workspace) => ({ ...workspace, role: roles.get(workspace.id) ?? 'member' })) })
}

export async function POST(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'workspace-create', 5)
  if (limited) return limited
  const parsed = createSchema.safeParse(await readJson(request))
  if (!parsed.success) return Response.json({ error: 'Workspace names must be between 2 and 100 characters.' }, { status: 422 })
  const { data, error } = await context!.supabase.from('agentforge_workspaces')
    .insert({ name: parsed.data.name, created_by: context!.user!.id })
    .select('id,name,created_by,created_at,updated_at').single()
  if (error) return agentForgeDatabaseError(error, 'The workspace could not be created.')
  return Response.json({ workspace: { ...data, role: 'owner' } }, { status: 201 })
}
