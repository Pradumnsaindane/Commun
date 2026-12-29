import { describe, expect, it } from 'vitest'
import { categorizeNews, normalizeCanonicalUrl } from './news'
import {
  fetchExternalDeveloperNews,
  mapDailyDevPosts,
  mapDevToArticles,
  mapHackerNewsItems,
  mapStackOverflowQuestions,
} from './news-providers'

const core = { normalizeCanonicalUrl, categorizeNews }

describe('external developer source adapters', () => {
  it('maps public DEV articles while preserving the original URL and attribution', () => {
    const [item] = mapDevToArticles([{
      title: 'TypeScript patterns for safer APIs',
      description: '<p>Small patterns for reliable <strong>API</strong> code.</p>',
      canonical_url: 'https://dev.to/example/typescript-api?utm_source=feed',
      published_at: '2026-12-28T10:00:00Z',
      tag_list: ['typescript', 'api'],
      positive_reactions_count: 31,
      cover_image: 'https://media.example.dev/cover.png',
    }], core)

    expect(item).toMatchObject({
      title: 'TypeScript patterns for safer APIs',
      summary: 'Small patterns for reliable API code.',
      canonicalUrl: 'https://dev.to/example/typescript-api',
      sourceName: 'DEV Community',
      sourceDomain: 'dev.to',
      category: 'JavaScript and TypeScript',
      score: 31,
    })
  })

  it('maps the public daily.dev community feed into attributed records', () => {
    const [item] = mapDailyDevPosts({ data: [{
      title: 'Kubernetes rollouts without downtime',
      summary: 'A practical deployment walkthrough.',
      url: 'https://engineering.example.dev/kubernetes-rollouts',
      createdAt: '2026-12-27T09:00:00Z',
      tags: ['kubernetes', 'devops'],
      numUpvotes: 18,
      source: { name: 'Example Engineering' },
      image: 'https://cdn.example.dev/story.png',
    }] }, core)

    expect(item).toMatchObject({
      sourceName: 'Example Engineering',
      sourceDomain: 'engineering.example.dev',
      category: 'DevOps and Platform Engineering',
      score: 18,
      tags: ['kubernetes', 'devops'],
    })
  })

  it('maps Stack Exchange questions and Hacker News story records', () => {
    const [question] = mapStackOverflowQuestions({ items: [{
      title: 'How should I index a PostgreSQL event table?',
      link: 'https://stackoverflow.com/questions/12345',
      tags: ['postgresql', 'indexing'],
      score: 9,
      answer_count: 2,
      creation_date: 1798454400,
    }] }, core)
    const [story] = mapHackerNewsItems([{
      id: 987,
      title: 'A new approach to distributed tracing',
      time: 1798454400,
      score: 44,
      descendants: 12,
      url: 'https://example.dev/tracing',
    }], core)

    expect(question?.sourceName).toBe('Stack Overflow')
    expect(question?.category).toBe('Databases')
    expect(story?.canonicalUrl).toBe('https://example.dev/tracing')
    expect(story?.score).toBe(44)
  })

  it('isolates provider failures and does not require the optional daily.dev token', async () => {
    const fetcher: typeof fetch = async () => { throw new Error('offline') }
    const result = await fetchExternalDeveloperNews(core, { env: { NODE_ENV: 'test' }, fetcher })

    expect(result.sourcesQueried).toBe(4)
    expect(result.sources.find((source) => source.id === 'dailydev')).toMatchObject({
      configured: false,
      queried: false,
      error: null,
    })
    expect(result.errors).toHaveLength(4)
    expect(result.items).toEqual([])
  })

  it('uses the public daily.dev popular feed only when a server token is configured', async () => {
    const calls: Array<{ url: string; authorization: string | null }> = []
    const fetcher: typeof fetch = async (input, init) => {
      const url = String(input)
      const authorization = new Headers(init?.headers).get('Authorization')
      calls.push({ url, authorization })

      if (url.includes('dev.to/api/articles')) {
        return Response.json([{
          title: 'Fresh TypeScript article',
          description: 'Current language guidance.',
          canonical_url: 'https://dev.to/example/fresh-typescript',
          published_at: '2026-12-28T10:00:00Z',
          tag_list: ['typescript'],
        }])
      }
      if (url.includes('github.blog/feed')) {
        return new Response('<rss><channel><item><title>GitHub engineering note</title><link>https://github.blog/example</link><pubDate>Sun, 28 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>')
      }
      if (url.includes('topstories.json')) return Response.json([123])
      if (url.includes('/item/123.json')) return Response.json({ id: 123, title: 'Hacker News story', time: 1798454400, score: 5, descendants: 2, url: 'https://example.dev/hn-story' })
      if (url.includes('stackexchange.com')) return Response.json({ items: [] })
      if (url.includes('api.daily.dev')) return Response.json({ data: [{
        title: 'Popular daily.dev story',
        summary: 'Shared by the community.',
        url: 'https://example.dev/daily-story',
        createdAt: '2026-12-28T10:00:00Z',
        tags: ['community'],
        numUpvotes: 7,
        source: { name: 'Example' },
      }] })
      return new Response(null, { status: 404 })
    }

    const result = await fetchExternalDeveloperNews(core, {
      env: { NODE_ENV: 'test', DAILY_DEV_API_TOKEN: 'server-only-test-token' },
      fetcher,
    })

    expect(result.sourcesQueried).toBe(5)
    expect(result.sources.find((source) => source.id === 'dailydev')).toMatchObject({ configured: true, fetched: 1 })
    expect(calls.find((call) => call.url.includes('api.daily.dev'))?.authorization).toBe('Bearer server-only-test-token')
    expect(result.items.some((item) => item.sourceName === 'daily.dev' || item.title === 'Popular daily.dev story')).toBe(true)
  })
})
