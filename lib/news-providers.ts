import type { NewsCategory } from '@/lib/news'

export type ExternalNewsRecord = {
  title: string
  summary: string
  canonicalUrl: string
  sourceName: string
  sourceDomain: string
  publishedAt: string
  category: NewsCategory
  tags: string[]
  imageUrl: string | null
  score: number
}

export type NewsSourceStatus = {
  id: string
  label: string
  protocol: string
  configured: boolean
  queried: boolean
  fetched: number
  error: string | null
  refreshEverySeconds: number
}

type NewsCore = {
  normalizeCanonicalUrl: (url: string) => string
  categorizeNews: (title: string, summary: string, tags?: string[]) => NewsCategory
}

type JsonRecord = Record<string, unknown>
type Fetcher = typeof fetch
type NewsEnvironment = { DAILY_DEV_API_TOKEN?: string }
type CachedRequestInit = RequestInit & { next?: { revalidate: number } }

export const NEWS_REFRESH_SECONDS = {
  devTo: 5 * 60,
  hackerNews: 5 * 60,
  githubBlog: 15 * 60,
  stackOverflow: 15 * 60,
  dailyDev: 8 * 60 * 60,
} as const

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonRecord
    : null
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function asNumber(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(asString).filter(Boolean).slice(0, 12)
}

function safeHttpUrl(value: unknown): string | null {
  const raw = asString(value)
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (url.username || url.password) return null
    return url.toString()
  } catch {
    return null
  }
}

function safeDate(value: unknown): string {
  const raw = asString(value)
  const parsed = raw ? new Date(raw) : new Date()
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString()
}

function domainOf(url: string, fallback: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').slice(0, 100)
  } catch {
    return fallback
  }
}

function plainText(value: unknown, limit = 320): string {
  return asString(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit)
}

function requestInit(revalidateSeconds: number, headers?: Record<string, string>): CachedRequestInit {
  return {
    headers,
    signal: AbortSignal.timeout(6_000),
    cache: 'force-cache',
    next: { revalidate: revalidateSeconds },
  }
}

function sourceStatus(
  id: string,
  label: string,
  protocol: string,
  configured: boolean,
  refreshEverySeconds: number
): NewsSourceStatus {
  return {
    id,
    label,
    protocol,
    configured,
    queried: false,
    fetched: 0,
    error: null,
    refreshEverySeconds,
  }
}

export function mapDevToArticles(payload: unknown, core: NewsCore): ExternalNewsRecord[] {
  if (!Array.isArray(payload)) return []
  return payload.flatMap((raw) => {
    const article = asRecord(raw)
    if (!article) return []
    const title = asString(article.title).slice(0, 300)
    const url = safeHttpUrl(article.canonical_url) ?? safeHttpUrl(article.url)
    if (!title || !url) return []
    const tags = asStringArray(article.tag_list)
    const summary = plainText(article.description)
    return [{
      title,
      summary,
      canonicalUrl: core.normalizeCanonicalUrl(url),
      sourceName: 'DEV Community',
      sourceDomain: 'dev.to',
      publishedAt: safeDate(article.published_at),
      category: core.categorizeNews(title, summary, tags),
      tags,
      imageUrl: safeHttpUrl(article.cover_image) ?? safeHttpUrl(article.social_image),
      score: asNumber(article.positive_reactions_count),
    }]
  })
}

export function mapDailyDevPosts(payload: unknown, core: NewsCore): ExternalNewsRecord[] {
  const root = asRecord(payload)
  if (!root || !Array.isArray(root.data)) return []
  return root.data.flatMap((raw) => {
    const post = asRecord(raw)
    if (!post) return []
    const title = asString(post.title).slice(0, 300)
    const url = safeHttpUrl(post.url)
    if (!title || !url) return []
    const tags = asStringArray(post.tags)
    const summary = plainText(post.summary)
    const source = asRecord(post.source)
    return [{
      title,
      summary,
      canonicalUrl: core.normalizeCanonicalUrl(url),
      sourceName: asString(source?.name) ? 'daily.dev · ' + asString(source?.name) : 'daily.dev',
      sourceDomain: domainOf(url, 'daily.dev'),
      publishedAt: safeDate(post.createdAt ?? post.publishedAt),
      category: core.categorizeNews(title, summary, tags),
      tags,
      imageUrl: safeHttpUrl(post.image),
      score: asNumber(post.numUpvotes),
    }]
  })
}

export function mapStackOverflowQuestions(payload: unknown, core: NewsCore): ExternalNewsRecord[] {
  const root = asRecord(payload)
  if (!root || !Array.isArray(root.items)) return []
  return root.items.flatMap((raw) => {
    const question = asRecord(raw)
    if (!question) return []
    const title = asString(question.title).slice(0, 300)
    const url = safeHttpUrl(question.link)
    if (!title || !url) return []
    const tags = asStringArray(question.tags)
    const score = asNumber(question.score)
    const answers = asNumber(question.answer_count)
    const summary = 'Stack Overflow question · ' + score + ' votes · ' + answers + (answers === 1 ? ' answer.' : ' answers.')
    return [{
      title,
      summary,
      canonicalUrl: core.normalizeCanonicalUrl(url),
      sourceName: 'Stack Overflow',
      sourceDomain: 'stackoverflow.com',
      publishedAt: question.creation_date
        ? new Date(asNumber(question.creation_date) * 1000).toISOString()
        : new Date().toISOString(),
      category: core.categorizeNews(title, summary, tags),
      tags,
      imageUrl: null,
      score,
    }]
  })
}

export function mapHackerNewsItems(payload: unknown, core: NewsCore): ExternalNewsRecord[] {
  if (!Array.isArray(payload)) return []
  return payload.flatMap((raw) => {
    const item = asRecord(raw)
    if (!item || item.deleted === true || item.dead === true) return []
    const title = plainText(item.title, 300)
    const url = safeHttpUrl(item.url) ?? (item.id
      ? 'https://news.ycombinator.com/item?id=' + encodeURIComponent(String(item.id))
      : null)
    if (!title || !url) return []
    const score = asNumber(item.score)
    const comments = asNumber(item.descendants)
    const summary = 'Hacker News discussion · ' + score + ' points · ' + comments + ' comments.'
    return [{
      title,
      summary,
      canonicalUrl: core.normalizeCanonicalUrl(url),
      sourceName: 'Hacker News',
      sourceDomain: domainOf(url, 'news.ycombinator.com'),
      publishedAt: item.time
        ? new Date(asNumber(item.time) * 1000).toISOString()
        : new Date().toISOString(),
      category: core.categorizeNews(title, summary),
      tags: ['hacker-news', 'community'],
      imageUrl: null,
      score,
    }]
  })
}

function mapRss(xml: string, core: NewsCore): ExternalNewsRecord[] {
  const items: ExternalNewsRecord[] = []
  const blocks = xml.split(/<item[\s>]/i).slice(1)

  for (const block of blocks) {
    const item = block.split(/<\/item>/i)[0] ?? ''
    const readTag = (tag: string) => {
      const expression = new RegExp('<' + tag + '(?:\\s[^>]*)?>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/' + tag + '>', 'i')
      return item.match(expression)?.[1]?.trim() ?? ''
    }
    const title = plainText(readTag('title'), 300)
    const rawLink = readTag('link').replace(/<!\[CDATA\[|\]\]>/g, '').trim()
    const url = safeHttpUrl(rawLink)
    if (!title || !url) continue
    const summary = plainText(readTag('description'))
    items.push({
      title,
      summary,
      canonicalUrl: core.normalizeCanonicalUrl(url),
      sourceName: 'GitHub Engineering',
      sourceDomain: 'github.blog',
      publishedAt: safeDate(readTag('pubDate')),
      category: core.categorizeNews(title, summary),
      tags: [],
      imageUrl: null,
      score: 0,
    })
  }
  return items
}

async function runProvider(
  status: NewsSourceStatus,
  errors: string[],
  fetchItems: () => Promise<ExternalNewsRecord[]>
): Promise<ExternalNewsRecord[]> {
  if (!status.configured) return []
  status.queried = true
  try {
    const items = await fetchItems()
    status.fetched = items.length
    return items
  } catch {
    status.error = status.label + ' is temporarily unavailable.'
    errors.push(status.error)
    return []
  }
}

export function getDeveloperNewsSourceStatus(env: NewsEnvironment = process.env as unknown as NewsEnvironment): NewsSourceStatus[] {
  const dailyToken = env.DAILY_DEV_API_TOKEN?.trim() || ''
  return [
    sourceStatus('devto', 'DEV Community', 'REST API', true, NEWS_REFRESH_SECONDS.devTo),
    sourceStatus('github', 'GitHub Engineering', 'RSS', true, NEWS_REFRESH_SECONDS.githubBlog),
    sourceStatus('hackernews', 'Hacker News', 'Firebase API', true, NEWS_REFRESH_SECONDS.hackerNews),
    sourceStatus('stackoverflow', 'Stack Overflow', 'REST API', true, NEWS_REFRESH_SECONDS.stackOverflow),
    sourceStatus('dailydev', 'daily.dev', 'REST API', Boolean(dailyToken), NEWS_REFRESH_SECONDS.dailyDev),
  ]
}

export async function fetchExternalDeveloperNews(
  core: NewsCore,
  options: { env?: NewsEnvironment; fetcher?: Fetcher } = {}
): Promise<{
  items: ExternalNewsRecord[]
  sourcesQueried: number
  sources: NewsSourceStatus[]
  errors: string[]
  refreshedAt: string
}> {
  const env: NewsEnvironment = options.env ?? (process.env as unknown as NewsEnvironment)
  const fetcher = options.fetcher ?? globalThis.fetch
  const errors: string[] = []
  const dailyToken = env.DAILY_DEV_API_TOKEN?.trim() || ''
  const sources = getDeveloperNewsSourceStatus(env)

  const [devToItems, githubItems, hackerNewsItems, stackOverflowItems, dailyDevItems] = await Promise.all([
    runProvider(sources[0], errors, async () => {
      const response = await fetcher(
        'https://dev.to/api/articles?state=fresh&per_page=20',
        requestInit(NEWS_REFRESH_SECONDS.devTo, { 'User-Agent': 'Commun.dev-Intelligence/1.0', Accept: 'application/json' })
      )
      if (!response.ok) throw new Error('DEV Community request failed')
      return mapDevToArticles(await response.json(), core)
    }),
    runProvider(sources[1], errors, async () => {
      const response = await fetcher(
        'https://github.blog/feed/',
        requestInit(NEWS_REFRESH_SECONDS.githubBlog, { 'User-Agent': 'Commun.dev-Intelligence/1.0', Accept: 'application/rss+xml, application/xml, text/xml' })
      )
      if (!response.ok) throw new Error('GitHub RSS request failed')
      return mapRss(await response.text(), core)
    }),
    runProvider(sources[2], errors, async () => {
      const response = await fetcher(
        'https://hacker-news.firebaseio.com/v0/topstories.json',
        requestInit(NEWS_REFRESH_SECONDS.hackerNews)
      )
      if (!response.ok) throw new Error('Hacker News request failed')
      const ids = (await response.json() as unknown[]).slice(0, 12)
      const results = await Promise.all(ids.map(async (id) => {
        try {
          const itemResponse = await fetcher(
            'https://hacker-news.firebaseio.com/v0/item/' + encodeURIComponent(String(id)) + '.json',
            requestInit(NEWS_REFRESH_SECONDS.hackerNews)
          )
          return itemResponse.ok ? await itemResponse.json() : null
        } catch {
          return null
        }
      }))
      return mapHackerNewsItems(results, core)
    }),
    runProvider(sources[3], errors, async () => {
      const query = new URLSearchParams({
        order: 'desc',
        sort: 'activity',
        site: 'stackoverflow',
        pagesize: '12',
        filter: 'default',
      })
      const response = await fetcher(
        'https://api.stackexchange.com/2.3/questions?' + query.toString(),
        requestInit(NEWS_REFRESH_SECONDS.stackOverflow, { 'User-Agent': 'Commun.dev-Intelligence/1.0', Accept: 'application/json' })
      )
      if (!response.ok) throw new Error('Stack Exchange request failed')
      return mapStackOverflowQuestions(await response.json(), core)
    }),
    runProvider(sources[4], errors, async () => {
      const response = await fetcher(
        'https://api.daily.dev/public/v1/feeds/popular?limit=20',
        requestInit(NEWS_REFRESH_SECONDS.dailyDev, { Authorization: 'Bearer ' + dailyToken, Accept: 'application/json' })
      )
      if (!response.ok) throw new Error('daily.dev request failed')
      return mapDailyDevPosts(await response.json(), core)
    }),
  ])

  const seenUrls = new Set<string>()
  const uniqueItems = [
    ...devToItems,
    ...githubItems,
    ...hackerNewsItems,
    ...stackOverflowItems,
    ...dailyDevItems,
  ].filter((item) => {
    if (seenUrls.has(item.canonicalUrl)) return false
    seenUrls.add(item.canonicalUrl)
    return true
  }).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))

  return {
    items: uniqueItems,
    sourcesQueried: sources.filter((source) => source.queried).length,
    sources,
    errors,
    refreshedAt: new Date().toISOString(),
  }
}
