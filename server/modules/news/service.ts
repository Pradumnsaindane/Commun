import { timingSafeEqual } from 'node:crypto'
import { createAdminClient, requireAdmin } from '@/lib/admin'
import { logServer } from '@/lib/logger'
import { createClient } from '@/lib/supabase/server'
import { getDeveloperNews, ingestDeveloperNews, parseNewsQuery } from '@/lib/news'
import { failure, success } from '@/server/http/result'

export async function getNews(request: Request) {
  const parsed = parseNewsQuery(Object.fromEntries(new URL(request.url).searchParams))
  const supabase = await createClient().catch(() => undefined)
  const result = await getDeveloperNews({
    supabase,
    category: parsed.category,
    search: parsed.q || undefined,
    page: parsed.page,
    limit: parsed.limit,
  })
  return success(result, 200, { 'cache-control': 'public, max-age=60, stale-while-revalidate=300' })
}

function isCronRequestAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret) return false
  const expected = Buffer.from('Bearer ' + secret)
  const provided = Buffer.from(header ?? '')
  return provided.length === expected.length && timingSafeEqual(provided, expected)
}

export async function ingestNews(request: Request) {
  const isCronAuthorized = isCronRequestAuthorized(
    request.headers.get('authorization'),
    process.env.CRON_SECRET
  )

  if (!isCronAuthorized) {
    const { response } = await requireAdmin()
    if (response) {
      const body = await response.json().catch(() => null)
      return failure(
        typeof body?.error === 'string' ? body.error : 'Unauthorized or insufficient permissions.',
        response.status
      )
    }
  }

  try {
    const admin = createAdminClient()
    if (!admin) {
      return failure('Developer news ingestion requires SUPABASE_SERVICE_ROLE_KEY to be configured on the server.', 503)
    }

    const result = await ingestDeveloperNews(admin)
    return result.success ? success(result) : failure('Developer news ingestion failed.', 500)
  } catch (error) {
    logServer('error', 'news.ingest.failed', {
      message: error instanceof Error ? error.message.slice(0, 200) : 'unknown',
    })
    return failure('Developer news ingestion failed.', 500)
  }
}
