/**
 * Commun.dev Real Developer News Service
 * Ingestion, deduplication, categorization, and query retrieval from verified developer engineering sources.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { isSearchableTerm, orIlikeFilter, sanitizeSearchTerm } from '@/lib/search-query'
import { fetchExternalDeveloperNews, type ExternalNewsRecord, type NewsSourceStatus } from '@/lib/news-providers'

export const NEWS_CATEGORIES = [
  'Artificial Intelligence and Machine Learning',
  'Web Development',
  'JavaScript and TypeScript',
  'Frontend Engineering',
  'Backend Engineering',
  'Cloud Computing',
  'DevOps and Platform Engineering',
  'Cybersecurity',
  'Databases',
  'Open Source',
  'Developer Tools',
  'System Design',
  'Programming Languages',
  'Engineering Careers',
] as const

export type NewsCategory = (typeof NEWS_CATEGORIES)[number]

/**
 * One schema for the news query, shared by the RSC page and the versioned
 * API route. Invalid values fall back to safe defaults instead of reaching
 * Supabase: category is constrained to the known enum and search terms are
 * sanitised before they become a PostgREST `.or()` filter.
 */
export const newsQuerySchema = z.object({
  category: z.enum(['All', ...NEWS_CATEGORIES]).catch('All'),
  q: z.string().trim().max(120).catch(''),
  page: z.coerce.number().int().min(1).max(50).catch(1),
  limit: z.coerce.number().int().min(1).max(50).catch(20),
})

export type NewsQuery = z.infer<typeof newsQuerySchema>

export function parseNewsQuery(input: Record<string, string | string[] | undefined>): NewsQuery {
  return newsQuerySchema.parse({
    category: input.category,
    q: Array.isArray(input.q) ? input.q[0] : input.q,
    page: input.page,
    limit: input.limit,
  })
}

export interface NewsItem {
  id: string
  title: string
  summary: string
  canonicalUrl: string
  sourceName: string
  sourceDomain: string
  publishedAt: string
  ingestedAt: string
  category: NewsCategory
  tags: string[]
  imageUrl: string | null
  score: number
}

export interface IngestionResult {
  success: boolean
  sourcesQueried: number
  totalFetched: number
  newItemsInserted: number
  duplicatesSkipped: number
  lastSynchronizedAt: string
  errors: string[]
  sources: NewsSourceStatus[]
}

/**
 * Strips tracking parameters and normalizes a canonical URL.
 */
export function normalizeCanonicalUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    // Remove UTM parameters and common tracking query strings
    const trackingParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'ref',
      'fbclid',
      'gclid',
    ]
    trackingParams.forEach((param) => parsed.searchParams.delete(param))
    parsed.hash = ''
    return parsed.toString().replace(/\/+$/, '')
  } catch {
    return rawUrl.trim().replace(/\/+$/, '')
  }
}

/**
 * Categorizes an article into one of the 14 approved developer categories based on title, summary, and tags.
 */
export function categorizeNews(
  title: string,
  summary: string,
  tags: string[] = []
): NewsCategory {
  const combined = `${title} ${summary} ${tags.join(' ')}`.toLowerCase()

  if (
    /\b(ai|llm|llms|gpt|rag|genai|agi)\b/i.test(combined) ||
    combined.includes('artificial intelligence') ||
    combined.includes('machine learning') ||
    combined.includes('neural network') ||
    combined.includes('deep learning') ||
    combined.includes('transformer') ||
    combined.includes('deepseek') ||
    combined.includes('gemini') ||
    combined.includes('claude') ||
    combined.includes('diffusion model')
  ) {
    return 'Artificial Intelligence and Machine Learning'
  }

  if (
    combined.includes('security') ||
    combined.includes('vulnerability') ||
    combined.includes('cve') ||
    combined.includes('exploit') ||
    combined.includes('ransomware') ||
    combined.includes('malware') ||
    combined.includes('zero-day') ||
    combined.includes('audit') ||
    combined.includes('cryptography')
  ) {
    return 'Cybersecurity'
  }

  if (
    combined.includes('devops') ||
    combined.includes('kubernetes') ||
    combined.includes('docker') ||
    combined.includes('k8s') ||
    combined.includes('ci/cd') ||
    combined.includes('pipeline') ||
    combined.includes('terraform') ||
    combined.includes('ansible') ||
    combined.includes('observability')
  ) {
    return 'DevOps and Platform Engineering'
  }

  if (
    combined.includes('cloud') ||
    combined.includes('aws') ||
    combined.includes('azure') ||
    combined.includes('gcp') ||
    combined.includes('serverless') ||
    combined.includes('lambda') ||
    combined.includes('s3') ||
    combined.includes('ec2')
  ) {
    return 'Cloud Computing'
  }

  if (
    combined.includes('database') ||
    combined.includes('sql') ||
    combined.includes('postgres') ||
    combined.includes('postgresql') ||
    combined.includes('mysql') ||
    combined.includes('redis') ||
    combined.includes('mongodb') ||
    combined.includes('sqlite') ||
    combined.includes('prisma')
  ) {
    return 'Databases'
  }

  if (
    combined.includes('system design') ||
    combined.includes('microservices') ||
    combined.includes('distributed') ||
    combined.includes('scalability') ||
    combined.includes('concurrency') ||
    combined.includes('architecture')
  ) {
    return 'System Design'
  }

  if (
    combined.includes('typescript') ||
    combined.includes('javascript') ||
    combined.includes('ecmascript') ||
    combined.includes('node.js') ||
    combined.includes('bun') ||
    combined.includes('deno')
  ) {
    return 'JavaScript and TypeScript'
  }

  if (
    combined.includes('frontend') ||
    combined.includes('css') ||
    combined.includes('react') ||
    combined.includes('vue') ||
    combined.includes('svelte') ||
    combined.includes('tailwind') ||
    combined.includes('ui/ux') ||
    combined.includes('html')
  ) {
    return 'Frontend Engineering'
  }

  if (
    combined.includes('rust') ||
    combined.includes('golang') ||
    combined.includes('go lang') ||
    combined.includes('python') ||
    combined.includes('c++') ||
    combined.includes('c#') ||
    combined.includes('java') ||
    combined.includes('kotlin') ||
    combined.includes('swift')
  ) {
    return 'Programming Languages'
  }

  if (
    combined.includes('open source') ||
    combined.includes('oss') ||
    combined.includes('github') ||
    combined.includes('git') ||
    combined.includes('linux') ||
    combined.includes('kernel')
  ) {
    return 'Open Source'
  }

  if (
    combined.includes('backend') ||
    combined.includes('api') ||
    combined.includes('graphql') ||
    combined.includes('rest') ||
    combined.includes('grpc') ||
    combined.includes('server')
  ) {
    return 'Backend Engineering'
  }

  if (
    combined.includes('developer tools') ||
    combined.includes('cli') ||
    combined.includes('ide') ||
    combined.includes('editor') ||
    combined.includes('compiler') ||
    combined.includes('tooling') ||
    combined.includes('vim') ||
    combined.includes('neovim')
  ) {
    return 'Developer Tools'
  }

  if (
    combined.includes('career') ||
    combined.includes('interview') ||
    combined.includes('salary') ||
    combined.includes('staff engineer') ||
    combined.includes('engineering management') ||
    combined.includes('hiring')
  ) {
    return 'Engineering Careers'
  }

  return 'Web Development'
}

/**
 * Fetch external developer content through the shared provider adapters.
 *
 * Provider requests use independent Next.js revalidation windows, so the
 * dashboard, learning page, and social feed share cached upstream responses
 * rather than hitting every source on every render.
 */
export async function fetchNewsFromSources(options: {
  env?: NodeJS.ProcessEnv
  fetcher?: typeof fetch
} = {}): Promise<{
  items: ExternalNewsRecord[]
  sourcesQueried: number
  sources: NewsSourceStatus[]
  errors: string[]
}> {
  const result = await fetchExternalDeveloperNews({
    normalizeCanonicalUrl,
    categorizeNews,
  }, options)

  return {
    items: result.items,
    sourcesQueried: result.sourcesQueried,
    sources: result.sources,
    errors: result.errors,
  }
}

function externalToNewsItem(item: ExternalNewsRecord, ingestedAt: string): NewsItem {
  return {
    ...item,
    id: 'external:' + item.canonicalUrl,
    ingestedAt,
  }
}

function matchesNewsQuery(item: NewsItem | ExternalNewsRecord, category: string | undefined, term: string): boolean {
  if (category && category !== 'All' && item.category !== category) return false
  if (isSearchableTerm(term)) {
    const needle = term.toLowerCase()
    return item.title.toLowerCase().includes(needle) || item.summary.toLowerCase().includes(needle)
  }
  return true
}

/**
 * Ingest public-source metadata into Supabase. External articles stay linked to
 * their original publishers; Commun stores only the headline, short summary,
 * attribution, canonical URL, tags, and source metrics.
 */
export async function ingestDeveloperNews(supabase: SupabaseClient): Promise<IngestionResult> {
  const { items, sourcesQueried, sources, errors } = await fetchNewsFromSources()
  const now = new Date().toISOString()
  let inserted = 0
  let skipped = 0
  let databaseError: string | null = null

  const validItems = items.filter((item) => item.title.trim().length >= 3 && item.canonicalUrl.startsWith('https://'))

  if (validItems.length > 0) {
    const records = validItems.map((item) => ({
      title: item.title.slice(0, 300),
      summary: item.summary.slice(0, 1000),
      canonical_url: item.canonicalUrl,
      source_name: item.sourceName.slice(0, 100),
      source_domain: item.sourceDomain.slice(0, 100),
      published_at: item.publishedAt,
      ingested_at: now,
      category: item.category,
      tags: item.tags,
      image_url: item.imageUrl,
      score: item.score,
    }))

    try {
      const { data, error } = await supabase
        .from('developer_news')
        .upsert(records, { onConflict: 'canonical_url', ignoreDuplicates: true })
        .select('id')

      if (error) {
        databaseError = 'Supabase could not persist the external news records.'
      } else {
        inserted = data?.length ?? 0
        skipped = Math.max(0, validItems.length - inserted)
      }
    } catch {
      databaseError = 'Supabase could not persist the external news records.'
    }
  }

  if (databaseError) errors.push(databaseError)

  const everyConfiguredSourceFailed = sourcesQueried > 0 && items.length === 0 && errors.length >= sourcesQueried
  return {
    success: !databaseError && !everyConfiguredSourceFailed && sourcesQueried > 0,
    sourcesQueried,
    totalFetched: validItems.length,
    newItemsInserted: inserted,
    duplicatesSkipped: skipped,
    lastSynchronizedAt: now,
    errors,
    sources,
  }
}

/**
 * Merge the persisted index with the latest cached upstream responses.
 * Supabase provides durable history and deduplication; live provider reads make
 * new stories visible before the next scheduled ingestion run.
 */
export async function getDeveloperNews({
  supabase,
  category,
  search,
  page = 1,
  limit = 20,
  env,
  fetcher,
}: {
  supabase?: SupabaseClient
  category?: string
  search?: string
  page?: number
  limit?: number
  env?: NodeJS.ProcessEnv
  fetcher?: typeof fetch
}): Promise<{
  items: NewsItem[]
  total: number
  page: number
  limit: number
  lastSynchronizedAt: string | null
  sources: NewsSourceStatus[]
  sourceErrors: string[]
  databaseStatus: 'connected' | 'unavailable' | 'not_configured'
}> {
  const term = sanitizeSearchTerm(search, 80)
  const safePage = Math.min(50, Math.max(1, Math.floor(Number.isFinite(page) ? page : 1)))
  const safeLimit = Math.min(50, Math.max(1, Math.floor(Number.isFinite(limit) ? limit : 20)))
  const from = (safePage - 1) * safeLimit
  const live = await fetchNewsFromSources({ env, fetcher })
  const checkedAt = new Date().toISOString()

  let storedItems: NewsItem[] = []
  let storedCount = 0
  let databaseStatus: 'connected' | 'unavailable' | 'not_configured' = supabase ? 'connected' : 'not_configured'
  const sourceErrors = [...live.errors]

  if (supabase) {
    try {
      let query = supabase
        .from('developer_news')
        .select('*', { count: 'exact' })
        .order('published_at', { ascending: false })

      if (category && category !== 'All') query = query.eq('category', category)
      const orFilter = orIlikeFilter(['title', 'summary'], term)
      if (orFilter) query = query.or(orFilter)

      // Load the prefix through the requested page so sorting with live provider
      // items does not create empty pages. Both page and limit are bounded.
      const rowWindow = Math.min(2_500, from + safeLimit)
      const { data, count, error } = await query.limit(rowWindow)
      if (error) {
        databaseStatus = 'unavailable'
        sourceErrors.push('Supabase news storage is temporarily unavailable; showing live provider results.')
      } else {
        const rows = (data ?? []) as Record<string, unknown>[]
        storedCount = count ?? rows.length
        storedItems = rows.map((row) => ({
          id: String(row.id),
          title: String(row.title ?? ''),
          summary: String(row.summary ?? ''),
          canonicalUrl: String(row.canonical_url ?? ''),
          sourceName: String(row.source_name ?? ''),
          sourceDomain: String(row.source_domain ?? ''),
          publishedAt: String(row.published_at ?? ''),
          ingestedAt: String(row.ingested_at ?? checkedAt),
          category: row.category as NewsCategory,
          tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
          imageUrl: typeof row.image_url === 'string' ? row.image_url : null,
          score: typeof row.score === 'number' ? row.score : Number(row.score ?? 0),
        })).filter((item) => item.title && item.canonicalUrl && matchesNewsQuery(item, category, term))
      }
    } catch {
      databaseStatus = 'unavailable'
      sourceErrors.push('Supabase news storage is temporarily unavailable; showing live provider results.')
    }
  }

  const merged = new Map<string, NewsItem>()
  for (const item of storedItems) merged.set(item.canonicalUrl, item)

  let newLiveItems = 0
  for (const item of live.items) {
    if (!matchesNewsQuery(item, category, term)) continue
    const existing = merged.get(item.canonicalUrl)
    if (existing) {
      merged.set(item.canonicalUrl, {
        ...existing,
        title: item.title || existing.title,
        summary: item.summary || existing.summary,
        score: item.score || existing.score,
        tags: item.tags.length ? item.tags : existing.tags,
        imageUrl: item.imageUrl ?? existing.imageUrl,
      })
    } else {
      merged.set(item.canonicalUrl, externalToNewsItem(item, checkedAt))
      newLiveItems += 1
    }
  }

  const allItems = [...merged.values()].sort((a, b) => {
    const publishedDifference = Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
    return publishedDifference || b.score - a.score
  })
  const total = Math.max(storedCount, storedItems.length) + newLiveItems

  return {
    items: allItems.slice(from, from + safeLimit),
    total,
    page: safePage,
    limit: safeLimit,
    lastSynchronizedAt: checkedAt,
    sources: live.sources,
    sourceErrors,
    databaseStatus,
  }
}
