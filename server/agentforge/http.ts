import { getRequestContext } from '@/server/http/auth'
import { enforceRateLimit, requestKey } from '@/lib/rate-limit'

export async function agentForgeContext() {
  try {
    const context = await getRequestContext()
    if (!context.user) return { context: null, response: Response.json({ error: 'Sign in to continue.' }, { status: 401 }) }
    if (!context.user.email_confirmed_at) return { context: null, response: Response.json({ error: 'Verify your email first.' }, { status: 403 }) }
    const { data: account, error } = await context.supabase.from('profiles').select('status').eq('id', context.user.id).maybeSingle()
    if (error) return { context: null, response: Response.json({ error: 'Account access could not be verified.' }, { status: 503 }) }
    if (account && !['ACTIVE', 'PENDING_VERIFICATION'].includes(account.status)) {
      return { context: null, response: Response.json({ error: 'This account cannot use the AgentForge workspace.' }, { status: 403 }) }
    }
    return { context, response: null }
  } catch {
    return { context: null, response: Response.json({ error: 'Supabase is not configured for this environment.' }, { status: 503 }) }
  }
}

export function agentForgeDatabaseError(error: { code?: string; message?: string } | null, fallback: string) {
  if (error?.code === '42P01' || error?.code === 'PGRST205' || error?.code === 'PGRST204') {
    return Response.json({ error: 'AgentForge database migrations are not applied. Follow docs/agentforge-production-setup.md.' }, { status: 503 })
  }
  console.error('AgentForge database request failed', { code: error?.code ?? 'unknown' })
  return Response.json({ error: fallback }, { status: 500 })
}

export function isUuid(value: string | null): value is string {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value))
}

export async function agentForgeRateLimit(request: Request, userId: string, action: string, maximum = 30) {
  if (process.env.NODE_ENV === 'production' && !process.env.UPSTASH_REDIS_REST_URL && !process.env.KV_REST_API_URL) {
    return Response.json({ error: 'Shared rate-limit storage is not configured for production.' }, { status: 503, headers: { 'cache-control': 'private, no-store' } })
  }
  const result = await enforceRateLimit(requestKey(request, userId), `agentforge-${action}`, maximum, '1 m')
  if (result.success) return null
  return Response.json({ error: 'Too many requests. Try again shortly.' }, {
    status: 429,
    headers: { 'retry-after': String(result.retryAfter), 'cache-control': 'private, no-store' },
  })
}
