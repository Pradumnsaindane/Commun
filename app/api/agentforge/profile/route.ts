import { readJson } from '@/server/http/response'
import { agentForgeContext, agentForgeDatabaseError, agentForgeRateLimit } from '@/server/agentforge/http'
import { isValidTimezone, profileUpdateSchema } from '@/lib/agentforge/validation'

export async function GET() {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const { data, error } = await context!.supabase.from('agentforge_profiles').select('user_id,display_name,avatar_path,company,biography,timezone,notification_preferences,created_at,updated_at').eq('user_id', context!.user!.id).maybeSingle()
  if (error) return agentForgeDatabaseError(error, 'Profile could not be loaded.')
  return Response.json({ profile: data })
}

export async function PATCH(request: Request) {
  const { context, response } = await agentForgeContext()
  if (response) return response
  const limited = await agentForgeRateLimit(request, context!.user!.id, 'profile-update', 20)
  if (limited) return limited
  const parsed = profileUpdateSchema.safeParse(await readJson(request, 8 * 1024))
  if (!parsed.success || !Object.keys(parsed.data ?? {}).length) return Response.json({ error: 'Review the profile fields and try again.' }, { status: 422 })
  if (parsed.data.timezone) {
    if (!isValidTimezone(parsed.data.timezone)) return Response.json({ error: 'Choose a valid timezone.' }, { status: 422 })
  }
  const { data, error } = await context!.supabase.from('agentforge_profiles').update(parsed.data).eq('user_id', context!.user!.id).select('user_id,display_name,avatar_path,company,biography,timezone,notification_preferences,created_at,updated_at').maybeSingle()
  if (error) return agentForgeDatabaseError(error, 'Profile could not be saved.')
  if (!data) return Response.json({ error: 'Profile not found. Sign out and sign in again.' }, { status: 404 })
  return Response.json({ profile: data })
}
