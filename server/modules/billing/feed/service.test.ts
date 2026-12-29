import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getRequestContext: vi.fn(),
  fetchFeedPage: vi.fn(),
}))

vi.mock('@/server/http/auth', () => ({
  getRequestContext: mocks.getRequestContext,
}))

vi.mock('@/lib/feed', () => ({
  clampFeedLimit: () => 10,
  decodeCursor: () => null,
  parseFeedTab: (value: string | null) => value === 'latest' ? 'latest' : 'following',
  fetchFeedPage: mocks.fetchFeedPage,
}))

import { getFeed } from './service'

const supabase = {}
const user = { id: '11111111-1111-4111-8111-111111111111' }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getRequestContext.mockResolvedValue({ supabase, user: null })
  mocks.fetchFeedPage.mockResolvedValue({ items: [], nextCursor: null, error: null })
})

describe('public latest social feed access', () => {
  it('allows anonymous readers to fetch the latest public posts', async () => {
    const result = await getFeed(new Request('http://localhost/api/v1/feed?tab=latest'))

    expect(result).toMatchObject({ ok: true, status: 200 })
    expect(mocks.fetchFeedPage).toHaveBeenCalledWith(supabase, {
      tab: 'latest',
      viewerId: null,
      cursor: null,
      limit: 10,
    })
  })

  it('requires a session for the following feed', async () => {
    const result = await getFeed(new Request('http://localhost/api/v1/feed?tab=following'))

    expect(result).toMatchObject({ ok: false, status: 401 })
    expect(mocks.fetchFeedPage).not.toHaveBeenCalled()
  })

  it('keeps following feed scoped to the authenticated viewer', async () => {
    mocks.getRequestContext.mockResolvedValueOnce({ supabase, user })
    const result = await getFeed(new Request('http://localhost/api/v1/feed?tab=following'))

    expect(result).toMatchObject({ ok: true, status: 200 })
    expect(mocks.fetchFeedPage).toHaveBeenCalledWith(supabase, {
      tab: 'following',
      viewerId: user.id,
      cursor: null,
      limit: 10,
    })
  })
})
