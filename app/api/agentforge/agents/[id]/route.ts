import { readJson } from '@/server/http/response'
import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit, isUuid } from '@/server/agentforge/http'
import { agentUpdateSchema } from '@/lib/agentforge/validation'
import { z } from 'zod'

const actionSchema = z.object({ action: z.literal('archive') }).strict()

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'agent-write')
  if (limited) return limited
  const { id } = await params
  if (!isUuid(id)) return Response.json({ error: 'Choose a valid agent.' }, { status: 400 })
  const parsed = agentUpdateSchema.safeParse(await readJson(request, 24 * 1024))
  if (!parsed.success || !Object.keys(parsed.data ?? {}).length) return Response.json({ error: 'Check the agent fields.' }, { status: 422 })
  const { data, error } = await context!.supabase.from('agentforge_agents')
    .update(parsed.data)
    .eq('id', id).select('id,workspace_id,created_by,name,description,provider,model,instructions,tools,memory,environment,execution_limits,status,version,created_at,updated_at').maybeSingle()
  if (error) return agentForgeDatabaseError(error, 'The agent could not be updated.')
  if (!data) return Response.json({ error: 'Agent not found or permission denied.' }, { status: 404 })
  return Response.json({ agent: data })
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'agent-write')
  if (limited) return limited
  const { id } = await params
  if (!isUuid(id)) return Response.json({ error: 'Choose a valid agent.' }, { status: 400 })
  const body = actionSchema.safeParse(await readJson(request, 1024))
  if (!body.success) return Response.json({ error: 'Unsupported agent action.' }, { status: 422 })
  const { data, error } = await context!.supabase.rpc('agentforge_archive_agent', { target_agent: id })
  if (error) return agentForgeDatabaseError(error, 'The agent could not be archived.')
  if (!data) return Response.json({ error: 'Agent not found or owner/admin permission is required.' }, { status: 404 })
  return Response.json({ agent: data })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(_request, context!.user!.id, 'agent-write')
  if (limited) return limited
  const { id } = await params
  if (!isUuid(id)) return Response.json({ error: 'Choose a valid agent.' }, { status: 400 })
  const { data, error } = await context!.supabase.from('agentforge_agents').delete().eq('id', id).select('id').maybeSingle()
  if (error?.code === '23503') return Response.json({ error: 'This agent has historical runs. Archive it instead of deleting it.' }, { status: 409 })
  if (error) return agentForgeDatabaseError(error, 'The agent could not be deleted.')
  if (!data) return Response.json({ error: 'Agent not found or owner/admin permission is required.' }, { status: 404 })
  return Response.json({ ok: true })
}
