import { hasUpstashConfiguration, validateEnv } from '@/lib/env'
import { logServer } from '@/lib/logger'
import { checkRateLimitStore } from '@/lib/rate-limit'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

const headers = { 'cache-control': 'no-store' }

function healthResponse(
  status: number,
  body: {
    status: 'ok' | 'not_ready'
    checks: { configuration: 'ok' | 'unavailable'; database: 'ok' | 'unavailable' | 'not_checked'; rateLimit: 'ok' | 'unavailable' }
  }
) {
  return Response.json(body, { status, headers })
}

/**
 * Public readiness probe for the host's deployment checks. It returns only
 * dependency states; no environment values, database rows, or provider errors
 * are exposed. The database probe is a bounded, read-only HEAD request.
 */
export async function GET() {
  const configuration = validateEnv()
  const rateLimitReady = configuration.envName === 'local' || hasUpstashConfiguration()
  const configurationReady = configuration.problems.length === 0 && rateLimitReady

  if (!configurationReady) {
    return healthResponse(503, {
      status: 'not_ready',
      checks: {
        configuration: 'unavailable',
        database: 'not_checked',
        rateLimit: rateLimitReady ? 'ok' : 'unavailable',
      },
    })
  }

  const rateLimitProbe = checkRateLimitStore()
  const admin = createAdminClient()
  if (!admin) {
    const rateLimitReady = await rateLimitProbe
    return healthResponse(503, {
      status: 'not_ready',
      checks: { configuration: 'ok', database: 'unavailable', rateLimit: rateLimitReady ? 'ok' : 'unavailable' },
    })
  }

  try {
    const [databaseResult, rateLimitReady] = await Promise.all([
      admin
        .from('profiles')
        .select('id', { head: true })
        .limit(1)
        .abortSignal(AbortSignal.timeout(5_000)),
      rateLimitProbe,
    ])

    if (databaseResult.error || !rateLimitReady) {
      if (databaseResult.error) {
        logServer('error', 'health.database_unavailable', { code: databaseResult.error.code ?? null })
      }
      if (!rateLimitReady) logServer('error', 'health.rate_limit_unavailable')
      return healthResponse(503, {
        status: 'not_ready',
        checks: {
          configuration: 'ok',
          database: databaseResult.error ? 'unavailable' : 'ok',
          rateLimit: rateLimitReady ? 'ok' : 'unavailable',
        },
      })
    }

    return healthResponse(200, {
      status: 'ok',
      checks: { configuration: 'ok', database: 'ok', rateLimit: 'ok' },
    })
  } catch {
    logServer('error', 'health.database_probe_failed')
    return healthResponse(503, {
      status: 'not_ready',
      checks: { configuration: 'ok', database: 'unavailable', rateLimit: 'ok' },
    })
  }
}
