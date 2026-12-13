import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit, isUuid } from '@/server/agentforge/http'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(_request, context!.user!.id, 'workflow-publish', 10)
  if (limited) return limited
  const { id } = await params
  if (!isUuid(id)) return Response.json({ error: 'Choose a valid workflow.' }, { status: 400 })
  const { data, error } = await context!.supabase.rpc('agentforge_publish_workflow', { target_workflow: id })
  if (error) {
    if (error.code === '42501') return Response.json({ error: 'Only workspace owners and admins can publish workflows.' }, { status: 403 })
    if (error.code === '22023') return Response.json({ error: 'Add workflow steps before publishing.' }, { status: 422 })
    return agentForgeDatabaseError(error, 'The workflow could not be published.')
  }
  return Response.json({ workflow: data })
}
