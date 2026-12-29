'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import type { FeedItem, FeedTab } from '@/lib/feed'
import type { NewsItem } from '@/lib/news'
import type { NewsSourceStatus } from '@/lib/news-providers'
import { getDeveloperNews, type DeveloperNewsResponse } from '@/features/news/api'
import { SocialFeed } from '@/components/feed/social-feed'

const newsCategories = [
  'All',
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

type Props = {
  initialSocialItems: FeedItem[]
  initialSocialCursor: string | null
  initialSocialTab: FeedTab
  initialSocialError?: string | null
  authenticated: boolean
  initialNews: DeveloperNewsResponse
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date)
}

function sourceSummary(source: NewsSourceStatus): string {
  if (!source.configured) return 'Optional · API token needed'
  if (source.error) return 'Temporarily unavailable'
  if (source.queried) return source.fetched + ' stories in this refresh'
  return 'Publisher feed · cached'
}

function ExternalStoryCard({ item }: { item: NewsItem }) {
  const discussionTitle = 'Thoughts on: ' + item.title
  const discussionBody = 'What did you take away from this story?\n\nSource: ' + item.canonicalUrl
  const discussionUrl =
    '/discussions/new?title=' + encodeURIComponent(discussionTitle) +
    '&content=' + encodeURIComponent(discussionBody)

  return (
    <article className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-sm bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">{item.sourceName}</span>
          <span className="font-mono text-[10px] text-muted">{item.category}</span>
        </div>
        <time dateTime={item.publishedAt} className="font-mono text-[10px] text-muted">{formatDate(item.publishedAt)}</time>
      </div>
      <h2 className="mt-3 text-lg font-semibold leading-snug tracking-tight text-foreground">{item.title}</h2>
      {item.summary && <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{item.summary}</p>}
      {item.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.tags.slice(0, 5).map((tag) => (
            <span key={tag} className="rounded-full border border-border px-2 py-1 font-mono text-[9px] text-subtle">#{tag}</span>
          ))}
        </div>
      )}
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
        <span className="font-mono text-[10px] text-muted">
          {item.sourceDomain}{item.score > 0 ? ' · ' + item.score + ' points' : ''}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={discussionUrl} className="rounded-md border border-border px-3 py-2 text-xs font-medium text-muted transition hover:border-accent hover:text-accent">
            Discuss on Commun
          </Link>
          <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer nofollow" className="rounded-md bg-accent px-3 py-2 text-xs font-semibold text-background transition hover:brightness-110">
            Read original ↗
          </a>
        </div>
      </footer>
    </article>
  )
}

export function CommunityFeed({
  initialSocialItems,
  initialSocialCursor,
  initialSocialTab,
  initialSocialError = null,
  authenticated,
  initialNews,
}: Props) {
  const [stream, setStream] = useState<'commun' | 'network'>('commun')
  const [news, setNews] = useState<NewsItem[]>(initialNews.items)
  const [sources, setSources] = useState<NewsSourceStatus[]>(initialNews.sources)
  const [total, setTotal] = useState(initialNews.total)
  const [page, setPage] = useState(initialNews.page)
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadNews(nextPage: number, nextCategory = category, nextQuery = query, append = false) {
    setLoading(true)
    setError(null)
    try {
      const result = await getDeveloperNews({
        category: nextCategory,
        q: nextQuery,
        page: nextPage,
        limit: 12,
      })
      setNews((current) => append
        ? [...current, ...result.items.filter((item) => !current.some((existing) => existing.canonicalUrl === item.canonicalUrl))]
        : result.items)
      setSources(result.sources)
      setTotal(result.total)
      setPage(result.page)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load external developer stories.')
    } finally {
      setLoading(false)
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void loadNews(1, category, query, false)
  }

  const hasMore = news.length < total

  return (
    <section className="space-y-5" aria-label="Commun developer streams">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choose a community stream">
          <button
            type="button"
            role="tab"
            aria-selected={stream === 'commun'}
            onClick={() => setStream('commun')}
            className={'min-h-10 rounded-lg px-4 text-sm font-semibold transition-colors ' + (stream === 'commun' ? 'bg-accent text-accent-foreground' : 'border border-border text-muted hover:text-foreground')}
          >
            Commun posts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={stream === 'network'}
            onClick={() => setStream('network')}
            className={'min-h-10 rounded-lg px-4 text-sm font-semibold transition-colors ' + (stream === 'network' ? 'bg-accent text-accent-foreground' : 'border border-border text-muted hover:text-foreground')}
          >
            Developer network
          </button>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-widest text-muted">
          {stream === 'commun' ? 'First-party community content' : 'External publishers · read only'}
        </span>
      </div>

      {stream === 'commun' ? (
        <SocialFeed
          initialItems={initialSocialItems}
          initialCursor={initialSocialCursor}
          initialTab={initialSocialTab}
          initialError={initialSocialError}
          authenticated={authenticated}
        />
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface/70 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Developer community signal</h2>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-muted">Read public articles and discussions from developer publishers in one place. External content is read-only, not reposted as Commun content, and keeps its original source and link.</p>
              </div>
              <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] text-muted">NEAR-REAL-TIME · CACHED</span>
            </div>
            <form onSubmit={submitSearch} className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
              <label className="sr-only" htmlFor="network-news-search">Search external developer stories</label>
              <input
                id="network-news-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search developer stories, tools, topics..."
                className="min-h-10 min-w-0 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-accent"
              />
              <label className="sr-only" htmlFor="network-news-category">Filter by topic</label>
              <select
                id="network-news-category"
                value={category}
                onChange={(event) => {
                  const nextCategory = event.target.value
                  setCategory(nextCategory)
                  void loadNews(1, nextCategory, query, false)
                }}
                className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
              >
                {newsCategories.map((item) => <option key={item} value={item}>{item === 'All' ? 'All topics' : item}</option>)}
              </select>
              <button type="submit" disabled={loading} className="min-h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground disabled:opacity-60">
                {loading ? 'Searching…' : 'Search'}
              </button>
            </form>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5" aria-label="External source availability">
            {sources.map((source) => (
              <div key={source.id} className="rounded-lg border border-border/80 bg-card px-3 py-2">
                <p className="text-xs font-semibold text-foreground">{source.label}</p>
                <p className={'mt-1 text-[10px] ' + (source.error ? 'text-red-600' : source.configured ? 'text-muted' : 'text-amber-700')}>
                  {sourceSummary(source)}
                </p>
                <p className="mt-1 font-mono text-[9px] text-subtle">Refresh window · {source.refreshEverySeconds >= 3600 ? Math.round(source.refreshEverySeconds / 3600) + 'h' : Math.round(source.refreshEverySeconds / 60) + 'm'}</p>
              </div>
            ))}
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700">
              <p className="font-semibold">The external feed could not be refreshed.</p>
              <p className="mt-1 text-xs">{error}</p>
              <button type="button" onClick={() => void loadNews(1, category, query, false)} className="mt-3 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold">Try again</button>
            </div>
          )}

          {loading && news.length === 0 && <div className="space-y-3" role="status" aria-label="Loading developer network">{[0, 1, 2].map((item) => <div key={item} className="h-44 animate-pulse rounded-xl border border-border bg-surface" />)}</div>}

          {!loading && news.length === 0 && !error && (
            <div className="rounded-xl border border-dashed border-border bg-surface/60 p-8 text-center">
              <h3 className="text-base font-semibold text-foreground">No external stories are available right now.</h3>
              <p className="mt-2 text-sm text-muted">Commun will keep the publisher links and original source visible when stories return.</p>
            </div>
          )}

          <div className="space-y-3" aria-busy={loading}>
            {news.map((item) => <ExternalStoryCard key={item.canonicalUrl} item={item} />)}
          </div>

          {news.length > 0 && hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => void loadNews(page + 1, category, query, true)}
                disabled={loading}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:border-accent/50 disabled:opacity-60"
              >
                {loading ? 'Loading…' : 'Load more stories'}
              </button>
            </div>
          )}
          <p className="text-center text-[10px] leading-5 text-muted">External stories are read-only. To interact with an idea, start a new Commun discussion and link back to the original publisher.</p>
        </div>
      )}
    </section>
  )
}
