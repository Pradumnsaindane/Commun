import { agentForgeContext, agentForgeDatabaseError, isUuid } from '@/server/agentforge/http'

export async function GET(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const workspaceId = new URL(request.url).searchParams.get('workspace_id')
  if (!isUuid(workspaceId)) return Response.json({ error: 'Choose a valid workspace.' }, { status: 400 })
  const { data, error } = await context!.supabase.from('agentforge_runs').select('id,workspace_id,agent_id,workflow_id,created_by,environment,status,input,output,logs,error_message,started_at,finished_at,created_at').eq('workspace_id', workspaceId).order('created_at', { ascending: false }).limit(100)
  if (error) return agentForgeDatabaseError(error, 'Run history could not be loaded.')
  return Response.json({ runs: data ?? [] })
}

export async function POST() {
  const { response } = await agentForgeContext()
  if (response) return response
  if (!process.env.AGENTFORGE_RUNTIME_URL || !process.env.AGENTFORGE_RUNTIME_SECRET) {
    return Response.json({ error: 'Agent execution is disabled until a trusted AgentForge runtime URL and server secret are configured.' }, { status: 503 })
  }
  return Response.json({ error: 'Execution adapter is not implemented for the configured runtime protocol.' }, { status: 503 })
}
