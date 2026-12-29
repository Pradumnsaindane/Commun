import { apiRequest } from '@/features/api-client'
import type { NewsItem } from '@/lib/news'
import type { NewsSourceStatus } from '@/lib/news-providers'

export type DeveloperNewsPage = {
  items: NewsItem[]
  total: number
  page: number
  limit: number
  lastSynchronizedAt: string | null
  sources: NewsSourceStatus[]
  sourceErrors: string[]
  databaseStatus: 'connected' | 'unavailable' | 'not_configured'
}

export function getDeveloperNews(params: { page?: number; limit?: number; category?: string } = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.category && params.category !== 'All') query.set('category', params.category)
  return apiRequest<DeveloperNewsPage>('/news?' + query.toString(), { cache: 'no-store' })
}
