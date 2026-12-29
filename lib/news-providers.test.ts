import { describe, expect, it, vi } from 'vitest'
import { categorizeNews, normalizeCanonicalUrl } from '@/lib/news'
import {
  fetchExternalDeveloperNews,
  getDeveloperNewsSourceStatus,
  mapDailyDevPosts,
  mapDevToArticles,
  mapHackerNewsItems,
  mapStackOverflowQuestions,
  NEWS_REFRESH_SECONDS,
} from '@/lib/news-providers'

const core = { normalizeCanonicalUrl, categorizeNews }

describe('developer source adapters', () => {
  it('maps DEV Community articles and rejects unsafe links', () => {
    const records = mapDevToArticles([
      {
        title: 'Deploy a TypeScript service',
        canonical_url: 'https://dev.to/example/typescript-service?utm_source=feed',
        url: 'https://dev.to/example/typescript-service',
        description: 'A practical guide.',
        published_at: '2026-12-28T10:00:00Z',
        tag_list: ['typescript', 'backend'],
        positive_reactions_count: 12,
      },
      { title: 'Unsafe', url: 'javascript:alert(1)' },
    ], core)

    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({
      title: 'Deploy a TypeScript service',
      sourceName: 'DEV Community',
      sourceDomain: 'dev.to',
      score: 12,
      tags: ['typescript', 'backend'],
    })
    expect(records[0].canonicalUrl).toBe('https://dev.to/example/typescript-service')
  })

  it('maps daily.dev popular feed items while preserving publisher links', () => {
    const records = mapDailyDevPosts({
      data: [{
        title: 'Building secure APIs',
        url: 'https://example.dev/secure-apis',
        summary: 'A practical article.',
        createdAt: '2026-12-28T11:00:00Z',
        tags: ['security', 'api'],
        numUpvotes: 25,
        source: { name: 'Example Engineering' },
        image: 'https://example.dev/cover.png',
      }],
    }, core)

    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({
      sourceName: 'daily.dev · Example Engineering',
      sourceDomain: 'example.dev',
      score: 25,
      imageUrl: 'https://example.dev/cover.png',
    })
  })

  it('maps Stack Overflow questions with tags, votes, and answer counts', () => {
    const records = mapStackOverflowQuestions({
      items: [{
        title: 'How should I handle a PostgreSQL connection pool?',
        link: 'https://stackoverflow.com/questions/123/pool',
        tags: ['postgresql', 'node.js'],
        score: 8,
        answer_count: 2,
        creation_date: 1798452000,
      }],
    }, core)

    expect(records).toHaveLength(1)
    expect(records[0].sourceName).toBe('Stack Overflow')
    expect(records[0].summary).toContain('8 votes')
    expect(records[0].summary).toContain('2 answers')
  })

  it('maps Hacker News stories and omits deleted or dead submissions', () => {
    const records = mapHackerNewsItems([
      { id: 99, title: 'A new database engine', url: 'https://db.example/news', score: 30, descendants: 14, time: 1798452000 },
      { id: 100, title: 'Deleted story', deleted: true, url: 'https://example.dev/deleted' },
      { id: 101, title: 'Dead story', dead: true, url: 'https://example.dev/dead' },
    ], core)

    expect(records).toHaveLength(1)
    expect(records[0].sourceName).toBe('Hacker News')
    expect(records[0].score).toBe(30)
  })
})

describe('developer news source configuration', () => {
  it('keeps daily.dev disabled until a server-side token is configured', () => {
    const withoutToken = getDeveloperNewsSourceStatus({})
    const dailyDev = withoutToken.find((source) => source.id === 'dailydev')
    expect(dailyDev?.configured).toBe(false)
    expect(dailyDev?.refreshEverySeconds).toBe(8 * 60 * 60)

    const withToken = getDeveloperNewsSourceStatus({ DAILY_DEV_API_TOKEN: 'server-secret' })
    expect(withToken.find((source) => source.id === 'dailydev')?.configured).toBe(true)
    expect(JSON.stringify(withToken)).not.toContain('server-secret')
  })

  it('uses lower polling frequencies for quota-limited daily.dev', () => {
    expect(NEWS_REFRESH_SECONDS.dailyDev).toBeGreaterThan(NEWS_REFRESH_SECONDS.devTo)
    expect(NEWS_REFRESH_SECONDS.dailyDev).toBe(8 * 60 * 60)
  })

  it('reports only the four public providers when the optional daily.dev token is absent', async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError('offline')) as unknown as typeof fetch
    const result = await fetchExternalDeveloperNews(core, {
      env: {},
      fetcher,
    })

    expect(result.sourcesQueried).toBe(4)
    expect(result.sources.filter((source) => source.configured)).toHaveLength(4)
    expect(result.sources.find((source) => source.id === 'dailydev')?.queried).toBe(false)
    expect(result.errors).toHaveLength(4)
  })

  it('does not leak a daily.dev token into source status or error messages', async () => {
    const token = 'private-dailydev-token'
    const fetcher = vi.fn().mockRejectedValue(new TypeError('offline')) as unknown as typeof fetch
    const result = await fetchExternalDeveloperNews(core, {
      env: { DAILY_DEV_API_TOKEN: token },
      fetcher,
    })

    expect(result.sources.find((source) => source.id === 'dailydev')?.configured).toBe(true)
    expect(JSON.stringify(result.sources)).not.toContain(token)
    expect(result.errors.join(' ')).not.toContain(token)
  })
})
