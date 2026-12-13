import { ensureAgentForgeAccount } from '@/lib/agentforge/bootstrap'
import { agentForgeContext } from '@/server/agentforge/http'

export async function POST() {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const result = await ensureAgentForgeAccount(context!.user!)
  return result.ok ? Response.json({ ok: true }) : Response.json({ error: result.message }, { status: 503 })
}
