import { apiRequest } from '@/features/api-client'
import type { NewsItem } from '@/lib/news'
import type { NewsSourceStatus } from '@/lib/news-providers'

export type DeveloperNewsResponse = {
  items: NewsItem[]
  total: number
  page: number
  limit: number
  lastSynchronizedAt: string | null
  sources: NewsSourceStatus[]
}

export function getDeveloperNews(options: {
  category?: string
  q?: string
  page?: number
  limit?: number
} = {}) {
  const query = new URLSearchParams()
  if (options.category && options.category !== 'All') query.set('category', options.category)
  if (options.q?.trim()) query.set('q', options.q.trim())
  if (options.page) query.set('page', String(options.page))
  if (options.limit) query.set('limit', String(options.limit))
  return apiRequest<DeveloperNewsResponse>('/news' + (query.size ? '?' + query.toString() : ''))
}
