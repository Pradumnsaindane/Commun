/**
 * Commun.dev Real Developer News Service
 * Ingestion, deduplication, categorization, and query retrieval from verified developer engineering sources.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { isSearchableTerm, orIlikeFilter, sanitizeSearchTerm } from '@/lib/search-query'
import { fetchExternalDeveloperNews, getDeveloperNewsSourceStatus, type NewsSourceStatus } from '@/lib/news-providers'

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
  page: z.coerce.number().int().min(1).catch(1),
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
 * Fetch public metadata from developer publishers. Each provider uses the
 * framework data cache with its own refresh interval.
 */
export async function fetchNewsFromSources(): Promise<{
  items: Omit<NewsItem, 'id' | 'ingestedAt'>[]
  sourcesQueried: number
  sources: NewsSourceStatus[]
  errors: string[]
  refreshedAt: string
}> {
  return fetchExternalDeveloperNews({
    normalizeCanonicalUrl,
    categorizeNews,
  })
}

// In-memory fallback cache when database table is not provisioned or during local runs
let memoryCache: { items: NewsItem[]; lastSync: string } | null = null

/**
 * Ingest news items into Supabase PostgreSQL database table `developer_news`.
 */
export async function ingestDeveloperNews(supabase: SupabaseClient): Promise<IngestionResult> {
  const { items, sourcesQueried, sources, errors, refreshedAt } = await fetchNewsFromSources()
  const now = new Date().toISOString()
  let inserted = 0
  let skipped = 0

  if (items.length > 0) {
    const records = items.map((item) => ({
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
      const existingResult = await supabase
        .from('developer_news')
        .select('canonical_url')
        .in('canonical_url', records.map((record) => record.canonical_url))

      if (existingResult.error) {
        errors.push('Unable to check existing developer news records.')
      } else {
        const existingUrls = new Set(
          ((existingResult.data ?? []) as { canonical_url: string }[]).map((row) => row.canonical_url)
        )
        const upsertResult = await supabase
          .from('developer_news')
          .upsert(records, { onConflict: 'canonical_url', ignoreDuplicates: false })

        if (upsertResult.error) {
          errors.push('Unable to refresh developer news records.')
        } else {
          inserted = records.filter((record) => !existingUrls.has(record.canonical_url)).length
          skipped = records.length - inserted
        }
      }
    } catch {
      errors.push('Developer news could not be persisted to Supabase.')
    }
  } else if (sourcesQueried === 0) {
    errors.push('No external developer news sources are configured.')
  }

  memoryCache = {
    items: items.map((item, index) => ({
      ...item,
      id: 'live-' + item.sourceDomain + '-' + index,
      ingestedAt: now,
    })),
    lastSync: now,
  }

  return {
    success: items.length > 0 && errors.length < sources.filter((source) => source.configured).length,
    sourcesQueried,
    totalFetched: items.length,
    newItemsInserted: inserted,
    duplicatesSkipped: skipped,
    lastSynchronizedAt: refreshedAt,
    errors,
    sources,
  }
}

/**
 * Retrieve developer news records with category filtering, search, and pagination.
 */
export async function getDeveloperNews({
  supabase,
  category,
  search,
  page = 1,
  limit = 20,
}: {
  supabase?: SupabaseClient
  category?: string
  search?: string
  page?: number
  limit?: number
}): Promise<{
  items: NewsItem[]
  total: number
  page: number
  limit: number
  lastSynchronizedAt: string | null
  sources: NewsSourceStatus[]
}> {
  const safePage = Math.max(1, Math.floor(page))
  const safeLimit = Math.min(50, Math.max(1, Math.floor(limit)))
  const term = sanitizeSearchTerm(search, 80)
  const searchable = isSearchableTerm(term)
  let storedItems: NewsItem[] = []
  let storedTotal = 0
  let storedSync: string | null = null
  let storedQuerySucceeded = false

  if (supabase) {
    try {
      let query = supabase
        .from('developer_news')
        .select('*', { count: 'exact' })
        .order('published_at', { ascending: false })

      if (category && category !== 'All') query = query.eq('category', category)
      const orFilter = orIlikeFilter(['title', 'summary'], term)
      if (orFilter) query = query.or(orFilter)

      const from = (safePage - 1) * safeLimit
      const result = await query.range(from, from + safeLimit - 1)
      if (!result.error) {
        storedQuerySucceeded = true
        storedTotal = result.count ?? 0
        storedItems = (result.data ?? []).map((row: any) => ({
          id: row.id,
          title: row.title,
          summary: row.summary,
          canonicalUrl: row.canonical_url,
          sourceName: row.source_name,
          sourceDomain: row.source_domain,
          publishedAt: row.published_at,
          ingestedAt: row.ingested_at,
          category: row.category,
          tags: row.tags ?? [],
          imageUrl: row.image_url,
          score: row.score ?? 0,
        }))
        storedSync = storedItems[0]?.ingestedAt ?? null
      }
    } catch {
      storedQuerySucceeded = false
    }
  }

  const storeIsFresh = Boolean(storedSync && Date.now() - Date.parse(storedSync) < 5 * 60 * 1000)
  if (storedQuerySucceeded && storeIsFresh) {
    const sources = getDeveloperNewsSourceStatus().map((source) => ({
      ...source,
      fetched: storedItems.filter((item) => item.sourceName === source.label || (source.id === 'dailydev' && item.sourceName.startsWith('daily.dev ·'))).length,
    }))
    return {
      items: storedItems,
      total: storedTotal,
      page: safePage,
      limit: safeLimit,
      lastSynchronizedAt: storedSync,
      sources,
    }
  }

  const external = await fetchNewsFromSources()
  const liveItems: NewsItem[] = external.items.map((item, index) => ({
    ...item,
    id: 'external-' + item.sourceDomain + '-' + index,
    ingestedAt: external.refreshedAt,
  }))
  const filteredLive = liveItems.filter((item) => {
    if (category && category !== 'All' && item.category !== category) return false
    if (searchable && !item.title.toLowerCase().includes(term.toLowerCase()) && !item.summary.toLowerCase().includes(term.toLowerCase())) return false
    return true
  })

  if (filteredLive.length > 0) {
    const from = (safePage - 1) * safeLimit
    return {
      items: filteredLive.slice(from, from + safeLimit),
      total: filteredLive.length,
      page: safePage,
      limit: safeLimit,
      lastSynchronizedAt: external.refreshedAt,
      sources: external.sources,
    }
  }

  if (storedQuerySucceeded) {
    return {
      items: storedItems,
      total: storedTotal,
      page: safePage,
      limit: safeLimit,
      lastSynchronizedAt: storedSync,
      sources: external.sources,
    }
  }

  if (!memoryCache || Date.now() - Date.parse(memoryCache.lastSync) > 10 * 60 * 1000) {
    memoryCache = { items: liveItems, lastSync: external.refreshedAt }
  }

  const filteredCache = memoryCache.items.filter((item) => {
    if (category && category !== 'All' && item.category !== category) return false
    if (searchable && !item.title.toLowerCase().includes(term.toLowerCase()) && !item.summary.toLowerCase().includes(term.toLowerCase())) return false
    return true
  })
  const from = (safePage - 1) * safeLimit
  return {
    items: filteredCache.slice(from, from + safeLimit),
    total: filteredCache.length,
    page: safePage,
    limit: safeLimit,
    lastSynchronizedAt: memoryCache.lastSync,
    sources: external.sources,
  }
}
