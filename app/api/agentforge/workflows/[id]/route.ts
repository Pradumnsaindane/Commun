import { readJson } from '@/server/http/response'
import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit, isUuid } from '@/server/agentforge/http'
import { workflowUpdateSchema } from '@/lib/agentforge/validation'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'workflow-write')
  if (limited) return limited
  const { id } = await params
  if (!isUuid(id)) return Response.json({ error: 'Choose a valid workflow.' }, { status: 400 })
  const parsed = workflowUpdateSchema.safeParse(await readJson(request, 64 * 1024))
  if (!parsed.success || !Object.keys(parsed.data ?? {}).length) return Response.json({ error: 'Check the workflow fields.' }, { status: 422 })
  const { data, error } = await context!.supabase.from('agentforge_workflows').update(parsed.data).eq('id', id).select('id,workspace_id,created_by,name,description,nodes,edges,status,version,created_at,updated_at').maybeSingle()
  if (error) return agentForgeDatabaseError(error, 'The workflow draft could not be saved.')
  if (!data) return Response.json({ error: 'Workflow not found or permission denied.' }, { status: 404 })
  return Response.json({ workflow: data })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(_request, context!.user!.id, 'workflow-write')
  if (limited) return limited
  const { id } = await params
  if (!isUuid(id)) return Response.json({ error: 'Choose a valid workflow.' }, { status: 400 })
  const { data, error } = await context!.supabase.from('agentforge_workflows').delete().eq('id', id).select('id').maybeSingle()
  if (error?.code === '23503') return Response.json({ error: 'This workflow has historical runs. Archive it instead of deleting it.' }, { status: 409 })
  if (error) return agentForgeDatabaseError(error, 'The workflow could not be deleted.')
  if (!data) return Response.json({ error: 'Workflow not found or owner/admin permission is required.' }, { status: 404 })
  return Response.json({ ok: true })
}
