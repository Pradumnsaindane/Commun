import { readJson } from '@/server/http/response'
import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit, isUuid } from '@/server/agentforge/http'
import { agentCreateSchema } from '@/lib/agentforge/validation'

export async function GET(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const url = new URL(request.url)
  const workspaceId = url.searchParams.get('workspace_id')
  if (!isUuid(workspaceId)) return Response.json({ error: 'Choose a valid workspace.' }, { status: 400 })
  const { data, error } = await context!.supabase.from('agentforge_agents')
    .select('id,workspace_id,created_by,name,description,provider,model,instructions,tools,memory,environment,execution_limits,status,version,created_at,updated_at')
    .eq('workspace_id', workspaceId).order('updated_at', { ascending: false }).limit(100)
  if (error) return agentForgeDatabaseError(error, 'Agents could not be loaded.')
  return Response.json({ agents: data ?? [] })
}

export async function POST(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'agent-write')
  if (limited) return limited
  const parsed = agentCreateSchema.safeParse(await readJson(request, 24 * 1024))
  if (!parsed.success) return Response.json({ error: 'Check the agent name, provider, model settings, and execution limits.' }, { status: 422 })
  const { data, error } = await context!.supabase.from('agentforge_agents')
    .insert({ ...parsed.data, created_by: context!.user!.id })
    .select('id,workspace_id,created_by,name,description,provider,model,instructions,tools,memory,environment,execution_limits,status,version,created_at,updated_at').single()
  if (error) return agentForgeDatabaseError(error, 'The agent could not be saved.')
  return Response.json({ agent: data }, { status: 201 })
}
