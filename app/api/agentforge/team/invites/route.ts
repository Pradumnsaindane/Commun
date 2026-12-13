import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { readJson } from '@/server/http/response'
import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit, isUuid } from '@/server/agentforge/http'

const inviteSchema = z.object({ workspace_id: z.string().uuid(), email: z.string().trim().email().max(320), role: z.enum(['admin','member']) }).strict()

export async function POST(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'invite-create', 10)
  if (limited) return limited
  const parsed = inviteSchema.safeParse(await readJson(request, 4 * 1024))
  if (!parsed.success) return Response.json({ error: 'Enter a valid email and workspace role.' }, { status: 422 })
  const { data: member } = await context!.supabase.from('agentforge_workspace_members').select('role').eq('workspace_id', parsed.data.workspace_id).eq('user_id', context!.user!.id).maybeSingle()
  if (!member || !['owner','admin'].includes(member.role)) return Response.json({ error: 'Workspace owner or admin permission required.' }, { status: 403 })
  if (parsed.data.email.toLowerCase() === context!.user!.email?.toLowerCase()) return Response.json({ error: 'You already belong to this workspace.' }, { status: 409 })
  const admin = createAdminClient()
  if (!admin) return Response.json({ error: 'Invitation storage needs the server service-role key.' }, { status: 503 })
  const token = randomBytes(32).toString('base64url')
  const tokenHash = createHash('sha256').update(token).digest('hex')
  const { data, error } = await admin.from('agentforge_workspace_invites').insert({
    workspace_id: parsed.data.workspace_id,
    email: parsed.data.email.toLowerCase(),
    role: parsed.data.role,
    token_hash: tokenHash,
    invited_by: context!.user!.id,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  }).select('id,email,role,expires_at').single()
  if (error) return agentForgeDatabaseError(error, 'The invitation could not be created.')
  return Response.json({ invite: data, invitePath: `/app/team#invite=${encodeURIComponent(token)}`, delivery: 'copy_link' }, { status: 201 })
}

const acceptSchema = z.object({ token: z.string().min(32).max(100) }).strict()

export async function PUT(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'invite-accept', 10)
  if (limited) return limited
  const parsed = acceptSchema.safeParse(await readJson(request, 2 * 1024))
  if (!parsed.success || !context!.user!.email) return Response.json({ error: 'This invitation is invalid.' }, { status: 422 })
  const admin = createAdminClient()
  if (!admin) return Response.json({ error: 'Invitation acceptance needs the server service-role key.' }, { status: 503 })
  const tokenHash = createHash('sha256').update(parsed.data.token).digest('hex')
  const { data: invite, error } = await admin.from('agentforge_workspace_invites').select('id,workspace_id,email,role,expires_at,accepted_at').eq('token_hash', tokenHash).maybeSingle()
  if (error) return agentForgeDatabaseError(error, 'The invitation could not be verified.')
  if (!invite || invite.accepted_at || new Date(invite.expires_at).getTime() <= Date.now() || invite.email !== context!.user!.email.toLowerCase()) {
    return Response.json({ error: 'This invitation is expired, already used, or belongs to a different email.' }, { status: 403 })
  }
  const { error: memberError } = await admin.from('agentforge_workspace_members').upsert({ workspace_id: invite.workspace_id, user_id: context!.user!.id, role: invite.role }, { onConflict: 'workspace_id,user_id' })
  if (memberError) return agentForgeDatabaseError(memberError, 'You could not be added to this workspace.')
  const { error: acceptError } = await admin.from('agentforge_workspace_invites').update({ accepted_at: new Date().toISOString() }).eq('id', invite.id).is('accepted_at', null)
  if (acceptError) return agentForgeDatabaseError(acceptError, 'The invite was accepted but the invite record could not be updated.')
  return Response.json({ ok: true, workspace_id: invite.workspace_id })
}
