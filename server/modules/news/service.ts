import { createAdminClient, requireAdmin } from '@/lib/admin'
import { logServer } from '@/lib/logger'
import { createClient } from '@/lib/supabase/server'
import { getDeveloperNews, ingestDeveloperNews, parseNewsQuery } from '@/lib/news'
import { failure, success } from '@/server/http/result'

export async function getNews(request: Request) {
  const parsed = parseNewsQuery(Object.fromEntries(new URL(request.url).searchParams))
  let supabase

  try {
    supabase = await createClient()
  } catch {
    // Public provider feeds remain readable when the database is not configured.
  }

  const result = await getDeveloperNews({
    supabase,
    category: parsed.category,
    search: parsed.q || undefined,
    page: parsed.page,
    limit: parsed.limit,
  })

  return success(result, 200, {
    'cache-control': 'public, s-maxage=60, stale-while-revalidate=300',
  })
}
export async function ingestNews(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')
  const isCronAuthorized =
    typeof cronSecret === 'string' &&
    cronSecret.length > 0 &&
    authHeader === `Bearer ${cronSecret}`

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

  const supabase = createAdminClient()
  if (!supabase) {
    return failure('News ingestion requires a configured Supabase service-role key.', 503)
  }

  try {
    const result = await ingestDeveloperNews(supabase)
    return result.success ? success(result) : failure('Developer news ingestion failed.', 502)
  } catch (error) {
    logServer('error', 'news.ingest.failed', {
      message: error instanceof Error ? error.message.slice(0, 200) : 'unknown',
    })
    return failure('Developer news ingestion failed.', 500)
  }
}
