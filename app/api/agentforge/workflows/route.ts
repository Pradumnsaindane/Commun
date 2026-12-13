import { readJson } from '@/server/http/response'
import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit, isUuid } from '@/server/agentforge/http'
import { workflowCreateSchema } from '@/lib/agentforge/validation'

export async function GET(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const workspaceId = new URL(request.url).searchParams.get('workspace_id')
  if (!isUuid(workspaceId)) return Response.json({ error: 'Choose a valid workspace.' }, { status: 400 })
  const [{ data: workflows, error }, { data: versions, error: versionError }] = await Promise.all([
    context!.supabase.from('agentforge_workflows').select('id,workspace_id,created_by,name,description,nodes,edges,status,version,created_at,updated_at').eq('workspace_id', workspaceId).order('updated_at', { ascending: false }).limit(100),
    context!.supabase.from('agentforge_workflow_versions').select('id,workflow_id,version,created_at').eq('workspace_id', workspaceId).order('version', { ascending: false }).limit(250),
  ])
  if (error || versionError) return agentForgeDatabaseError(error ?? versionError, 'Workflows could not be loaded.')
  return Response.json({ workflows: workflows ?? [], versions: versions ?? [] })
}

export async function POST(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'workflow-write')
  if (limited) return limited
  const parsed = workflowCreateSchema.safeParse(await readJson(request, 64 * 1024))
  if (!parsed.success) return Response.json({ error: 'Check the workflow title, nodes, and connections.' }, { status: 422 })
  const { data, error } = await context!.supabase.from('agentforge_workflows').insert({ ...parsed.data, created_by: context!.user!.id }).select('id,workspace_id,created_by,name,description,nodes,edges,status,version,created_at,updated_at').single()
  if (error) return agentForgeDatabaseError(error, 'The workflow draft could not be saved.')
  return Response.json({ workflow: data }, { status: 201 })
}
