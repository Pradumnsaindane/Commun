'use client'

import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import type { FeedItem, FeedTab } from '@/lib/feed'
import type { NewsItem, NewsCategory } from '@/lib/news'
import type { NewsSourceStatus } from '@/lib/news-providers'
import { getFeed } from '@/features/posts/api'
import { getDeveloperNews } from '@/features/news/api'
import { FeedCard } from './feed-card'

type Props = {
  initialItems: FeedItem[]
  initialCursor: string | null
  initialTab: FeedTab
  initialError?: string | null
  canInteract: boolean
  initialNews: NewsItem[]
  initialNewsTotal: number
  initialNewsSources: NewsSourceStatus[]
  initialNewsError?: string | null
  lastNewsCheckedAt: string | null
}

type ViewTab = FeedTab | 'network'

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Recently' : new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date)
}

function ExternalNewsCard({ item }: { item: NewsItem }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/40">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-sm bg-accent/10 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">{item.sourceName}</span>
        <time dateTime={item.publishedAt} className="font-mono text-[10px] text-muted">{formatDate(item.publishedAt)}</time>
      </header>
      <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer nofollow" className="group mt-3 block">
        <h2 className="text-lg font-semibold leading-snug tracking-tight text-foreground group-hover:text-accent">{item.title} <span aria-hidden="true" className="text-xs text-muted">↗</span></h2>
        {item.summary && <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{item.summary}</p>}
      </a>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
        <span className="font-mono text-[10px] text-muted">{item.sourceDomain}</span>
        <span aria-hidden="true" className="text-muted">·</span>
        <span className="font-mono text-[10px] text-muted">{item.category as NewsCategory}</span>
        {item.score > 0 && <span className="ml-auto font-mono text-[10px] text-muted">{item.score} community points</span>}
      </div>
      {item.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{item.tags.slice(0, 4).map((tag) => <span key={tag} className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-subtle">#{tag}</span>)}</div>}
    </article>
  )
}

export function SocialFeed(props: Props) {
  const { initialItems, initialCursor, initialTab, initialError, canInteract, initialNews, initialNewsTotal, initialNewsSources, initialNewsError, lastNewsCheckedAt } = props
  const [tab, setTab] = useState<ViewTab>(initialTab)
  const [items, setItems] = useState<FeedItem[]>(initialItems)
  const [cursor, setCursor] = useState<string | null>(initialCursor)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(initialError ?? null)
  const [news, setNews] = useState<NewsItem[]>(initialNews)
  const [newsTotal, setNewsTotal] = useState(initialNewsTotal)
  const [newsPage, setNewsPage] = useState(1)
  const [newsSources, setNewsSources] = useState<NewsSourceStatus[]>(initialNewsSources)
  const [newsError, setNewsError] = useState<string | null>(initialNewsError ?? null)
  const [newsLoading, setNewsLoading] = useState(false)
  const [newsCheckedAt, setNewsCheckedAt] = useState(lastNewsCheckedAt)
  const [category, setCategory] = useState<'All' | NewsCategory>('All')
  const requestId = useRef(0)

  const loadFeed = useCallback(async (nextTab: FeedTab, nextCursor: string | null) => {
    const id = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const payload = await getFeed({ tab: nextTab, cursor: nextCursor })
      if (id !== requestId.current) return
      const incoming = payload.items as FeedItem[]
      setItems((current) => nextCursor
        ? [...current, ...incoming.filter((item) => !current.some((existing) => existing.id === item.id))]
        : incoming)
      setCursor(payload.nextCursor)
    } catch (loadError) {
      if (id === requestId.current) setError(loadError instanceof Error ? loadError.message : 'Unable to load the feed.')
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [])

  const loadNews = useCallback(async (nextPage: number, append: boolean, selectedCategory: string) => {
    setNewsLoading(true)
    setNewsError(null)
    try {
      const payload = await getDeveloperNews({ page: nextPage, limit: 20, category: selectedCategory })
      setNews((current) => append
        ? [...current, ...payload.items.filter((item) => !current.some((existing) => existing.canonicalUrl === item.canonicalUrl))]
        : payload.items)
      setNewsTotal(payload.total)
      setNewsSources(payload.sources)
      setNewsCheckedAt(payload.lastSynchronizedAt)
      setNewsPage(nextPage)
    } catch (loadError) {
      setNewsError(loadError instanceof Error ? loadError.message : 'Developer sources are temporarily unavailable.')
    } finally {
      setNewsLoading(false)
    }
  }, [])

  function changeTab(nextTab: ViewTab) {
    if (nextTab === tab) return
    setTab(nextTab)
    if (nextTab !== 'network') {
      setItems([])
      setCursor(null)
      void loadFeed(nextTab, null)
    }
  }

  const categories: Array<'All' | NewsCategory> = [
    'All', 'Artificial Intelligence and Machine Learning', 'Web Development',
    'JavaScript and TypeScript', 'Frontend Engineering', 'Backend Engineering',
    'Cloud Computing', 'DevOps and Platform Engineering', 'Cybersecurity', 'Databases',
    'Open Source', 'Developer Tools', 'System Design', 'Programming Languages', 'Engineering Careers',
  ]
  const tabClass = (active: boolean) => 'min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors ' +
    (active ? 'bg-accent text-accent-foreground' : 'text-muted hover:bg-surface hover:text-foreground')

  return (
    <section className="space-y-4" aria-label="Social feed">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Feed filters">
          <button type="button" role="tab" aria-selected={tab === 'following'} disabled={!canInteract} onClick={() => changeTab('following')} title={!canInteract ? 'Sign in to see posts from developers you follow' : undefined} className={tabClass(tab === 'following') + ' disabled:cursor-not-allowed disabled:opacity-45'}>Following</button>
          <button type="button" role="tab" aria-selected={tab === 'latest'} onClick={() => changeTab('latest')} className={tabClass(tab === 'latest')}>Commun latest</button>
          <button type="button" role="tab" aria-selected={tab === 'network'} onClick={() => changeTab('network')} className={tabClass(tab === 'network')}>Developer network</button>
        </div>
        {tab !== 'network' && canInteract && <Link href="/compose" className="text-xs font-semibold text-accent hover:underline">New post →</Link>}
      </div>

      {tab !== 'network' && <>
        {!canInteract && tab === 'following' && <p className="rounded-lg border border-border bg-surface p-3 text-xs text-muted">Sign in to see your following feed. Public posts and developer sources remain open. <Link href="/login?next=/feed" className="font-semibold text-accent hover:underline">Sign in →</Link></p>}
        {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700"><p className="font-semibold">The feed could not load.</p><p className="mt-1 text-xs">{error}</p><button type="button" onClick={() => void loadFeed(tab as FeedTab, null)} className="mt-3 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold">Try again</button></div>}
        {loading && items.length === 0 && <div className="space-y-3" role="status" aria-label="Loading feed">{[0, 1, 2].map((key) => <div key={key} className="h-40 animate-pulse rounded-xl border border-border bg-surface" />)}</div>}
        {!loading && !error && items.length === 0 && <div className="rounded-xl border border-dashed border-border bg-surface/60 p-8 text-center"><h2 className="text-base font-semibold">{tab === 'following' ? 'Your following feed is quiet.' : 'No published Commun posts yet.'}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{tab === 'following' ? 'Follow developers from Explore, or publish a post to start your feed.' : 'Open Developer network to explore external community stories.'}</p>{canInteract && <Link href="/compose" className="mt-5 inline-flex rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">Write a post</Link>}</div>}
        <div className="space-y-3" aria-busy={loading}>{items.map((item) => <FeedCard key={item.id} item={item} canInteract={canInteract} />)}</div>
        {cursor && !error && <div className="flex justify-center pt-2"><button type="button" onClick={() => void loadFeed(tab as FeedTab, cursor)} disabled={loading} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:border-accent/50 disabled:opacity-60">{loading ? 'Loading…' : 'Load more'}</button></div>}
      </>}

      {tab === 'network' && <div className="space-y-5">
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-[10px] uppercase tracking-[.16em] text-accent">Independent developer publishers</p><p className="mt-1 text-sm text-muted">Short previews and attribution; every story opens at its original publisher.</p></div><button type="button" onClick={() => void loadNews(1, false, category)} disabled={newsLoading} className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:border-accent/50 disabled:opacity-50">{newsLoading ? 'Checking…' : 'Refresh'}</button></div>
          <SourceStatusPlaceholder sources={newsSources} />
          <div className="flex flex-wrap justify-between gap-2 text-[10px] text-muted"><span>{newsTotal.toLocaleString()} stories indexed</span>{newsCheckedAt && <span>Last checked {formatDate(newsCheckedAt)}</span>}</div>
        </div>
        <label className="flex flex-wrap items-center gap-2 text-xs text-muted">Filter by topic<select value={category} onChange={(event) => { const next = event.target.value as typeof category; setCategory(next); void loadNews(1, false, next) }} className="min-h-9 max-w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground">{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        {newsError && <div role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-muted">{newsError}</div>}
        {news.length === 0 && !newsLoading && <div className="rounded-xl border border-dashed border-border p-8 text-center"><h2 className="font-semibold">No external stories are available right now.</h2><p className="mt-2 text-sm text-muted">The local Commun posts feed remains separate. Public sources will be retried on refresh.</p></div>}
        <div className="space-y-3" aria-busy={newsLoading}>{news.map((item) => <ExternalNewsCard key={item.canonicalUrl} item={item} />)}</div>
        {news.length < newsTotal && !newsError && <div className="flex justify-center"><button type="button" onClick={() => void loadNews(newsPage + 1, true, category)} disabled={newsLoading} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:border-accent/50 disabled:opacity-50">{newsLoading ? 'Loading…' : 'Load more stories'}</button></div>}
      </div>}
    </section>
  )
}

function SourceStatusPlaceholder({ sources }: { sources: NewsSourceStatus[] }) {
  return <div className="flex flex-wrap gap-2" aria-label="External source status">{sources.map((source) => <span key={source.id} title={source.error ?? (source.configured ? 'Public source connector' : 'Add DAILY_DEV_API_TOKEN to enable this source')} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[10px] text-muted"><span aria-hidden="true" className={'size-1.5 rounded-full ' + (source.error ? 'bg-amber-500' : source.configured ? 'bg-emerald-500' : 'bg-muted')} />{source.label}{!source.configured && <span className="text-subtle">· token needed</span>}</span>)}</div>
}
