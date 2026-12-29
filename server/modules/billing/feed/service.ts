import { clampFeedLimit, decodeCursor, fetchFeedPage, parseFeedTab } from '@/lib/feed'
import { getRequestContext } from '@/server/http/auth'
import { failure, success } from '@/server/http/result'

/** Cursor-paginated social feed read model. Latest posts are public; following is account-specific. */
export async function getFeed(request: Request) {
  const { supabase, user } = await getRequestContext()
  const url = new URL(request.url)
  const tab = parseFeedTab(url.searchParams.get('tab') ?? (user ? 'following' : 'latest'))

  if (!user && tab !== 'latest') {
    return failure('Sign in to see posts from developers you follow.', 401)
  }

  const cursor = decodeCursor(url.searchParams.get('cursor'))
  const limit = clampFeedLimit(Number(url.searchParams.get('limit')))
  const page = await fetchFeedPage(supabase, { tab, viewerId: user?.id ?? null, cursor, limit })
  if (page.error) return failure(page.error, 500)

  return success(
    { items: page.items, nextCursor: page.nextCursor, tab },
    200,
    { 'cache-control': user ? 'private, no-store' : 'public, max-age=30, stale-while-revalidate=60' }
  )
}
