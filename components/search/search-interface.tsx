'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { searchCommun, type SearchType } from '@/features/search/api'
import type {
  SearchArticle,
  SearchDeveloper,
  SearchDiscussion,
  SearchResponse as SearchData,
  SearchTopic,
} from '@shared/index'

type SearchResultItem = SearchDeveloper | SearchArticle | SearchDiscussion | SearchTopic

const tabs: { label: string; value: SearchType }[] = [{ label: 'All', value: 'all' }, { label: 'Developers', value: 'developers' }, { label: 'Articles', value: 'articles' }, { label: 'Discussions', value: 'discussions' }, { label: 'Topics', value: 'topics' }]
const emptyCopy: Record<SearchType, string> = { all: 'Try a broader keyword or explore what the community has already published.', developers: 'No active developer profiles matched that search.', articles: 'No published articles matched that search.', discussions: 'No open discussions matched that search.', topics: 'No topics matched that search.' }

export function SearchInterface() {
  const router = useRouter(); const pathname = usePathname(); const params = useSearchParams(); const query = params.get('q') ?? ''; const type = (params.get('type') as SearchType) || 'all'; const page = Math.max(1, Number(params.get('page')) || 1)
  const [input, setInput] = useState(query); const [data, setData] = useState<SearchData | null>(null); const [error, setError] = useState(''); const [loadedKey, setLoadedKey] = useState('')
  const requestKey = `${query}|${type}|${page}`
  const loading = loadedKey !== requestKey
  useEffect(() => {
    let ignore = false
    void searchCommun({ q: query, type, page, limit: 12 })
      .then((result) => { if (!ignore) { setData(result); setError(''); setLoadedKey(requestKey) } })
      .catch(() => { if (!ignore) { setError('Search is temporarily unavailable.'); setLoadedKey(requestKey) } })
    return () => { ignore = true }
  }, [query, type, page, requestKey])
  function update(next: Partial<{ q: string; type: SearchType; page: number }>) { const nextParams = new URLSearchParams(params.toString()); if (next.q !== undefined) next.q ? nextParams.set('q', next.q) : nextParams.delete('q'); if (next.type !== undefined) next.type === 'all' ? nextParams.delete('type') : nextParams.set('type', next.type); nextParams.set('page', String(next.page ?? 1)); router.push(`${pathname}?${nextParams.toString()}`) }
  function submit(event: React.FormEvent) { event.preventDefault(); update({ q: input.trim(), page: 1 }) }
  const total = data ? data.developers.total + data.articles.total + data.discussions.total + data.topics.total : 0
  const activeBucket = type === 'developers' ? data?.developers : type === 'articles' ? data?.articles : type === 'discussions' ? data?.discussions : type === 'topics' ? data?.topics : null
  return <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 lg:px-10"><header className="border-b border-border pb-8"><p className="font-mono text-[10px] uppercase tracking-[.2em] text-accent">Search Commun</p><h1 className="mt-3 text-3xl font-semibold tracking-[-.04em] sm:text-4xl">Find useful signal.</h1><form key={`${query}-${type}-${page}`} onSubmit={submit} className="mt-6 flex max-w-2xl gap-2" role="search"><label htmlFor="global-search" className="sr-only">Search Commun</label><input id="global-search" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Search developers, articles, discussions, topics" className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-4 py-3 text-sm outline-hidden focus:border-accent" /><button className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-background">Search</button></form></header><nav aria-label="Search filters" className="flex gap-2 overflow-x-auto border-b border-border py-4">{tabs.map((tab) => <button key={tab.value} type="button" onClick={() => update({ type: tab.value, page: 1 })} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium ${type === tab.value ? 'bg-accent text-background' : 'text-muted hover:bg-surface hover:text-foreground'}`}>{tab.label}</button>)}</nav>{loading ? <div role="status" className="py-16 text-center text-sm text-muted">Searching real Commun content…</div> : error ? <div role="alert" className="py-16 text-center text-sm text-red-600">{error}</div> : !query ? <div className="grid gap-4 py-8 md:grid-cols-3"><SearchPrompt title="Find developers" description="Search profiles by name, username, bio, or interests." type="developers" onChoose={update} /><SearchPrompt title="Read articles" description="Look through published writing and practical notes." type="articles" onChoose={update} /><SearchPrompt title="Join discussions" description="Find open conversations and questions from the community." type="discussions" onChoose={update} /></div> : <div className="py-8"><p className="mb-6 text-sm text-muted">{total} result{total === 1 ? '' : 's'} for <span className="text-foreground">“{query}”</span></p>{type === 'all' ? <AllResults data={data!} /> : activeBucket?.items.length ? <ResultSection type={type} items={activeBucket.items} /> : <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted">{emptyCopy[type]}</div>}{type !== 'all' && activeBucket && activeBucket.total > activeBucket.limit && <Pagination page={page} hasNextPage={activeBucket.hasNextPage} onChange={(nextPage) => update({ page: nextPage })} />}</div>}</div>
}

function SearchPrompt({ title, description, type, onChoose }: { title: string; description: string; type: SearchType; onChoose: (next: { type: SearchType; page: number }) => void }) { return <button type="button" onClick={() => onChoose({ type, page: 1 })} className="rounded-xl border border-border bg-surface p-5 text-left transition hover:-translate-y-0.5 hover:border-accent/50"><p className="text-sm font-semibold">{title}</p><p className="mt-2 text-sm leading-6 text-muted">{description}</p><span className="mt-5 block text-xs font-semibold text-accent">Start exploring →</span></button> }
function AllResults({ data }: { data: SearchData }) { return <div className="space-y-10"><ResultSection type="developers" items={data.developers.items.slice(0, 4)} /><ResultSection type="articles" items={data.articles.items.slice(0, 4)} /><ResultSection type="discussions" items={data.discussions.items.slice(0, 4)} /><ResultSection type="topics" items={data.topics.items.slice(0, 4)} /></div> }
function isDeveloper(item: SearchResultItem): item is SearchDeveloper {
  return 'username' in item && 'display_name' in item
}

function isArticle(item: SearchResultItem): item is SearchArticle {
  return 'slug' in item && 'title' in item
}

function isDiscussion(item: SearchResultItem): item is SearchDiscussion {
  return 'is_closed' in item && 'content' in item
}

function isTopic(item: SearchResultItem): item is SearchTopic {
  return 'name' in item
}

function ResultSection({
  type,
  items,
}: {
  type: Exclude<SearchType, 'all'>
  items: SearchResultItem[]
}) {
  if (!items.length) return null
  const labels: Record<Exclude<SearchType, 'all'>, string> = {
    developers: 'Developers',
    articles: 'Articles',
    discussions: 'Discussions',
    topics: 'Topics',
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{labels[type]}</h2>
      </div>
      <div className="grid gap-3">
        {items.map((item) => {
          if (type === 'developers' && isDeveloper(item)) {
            return (
              <Link key={item.id} href={`/profile/${item.username ?? ''}`} className="rounded-xl border border-border bg-surface p-4 hover:border-accent/50">
                <p className="font-medium">{item.display_name || item.username}</p>
                <p className="mt-1 text-xs text-muted">@{item.username}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{item.bio || (item.interests ?? []).join(' · ')}</p>
              </Link>
            )
          }
          if (type === 'articles' && isArticle(item)) {
            return (
              <Link key={item.id} href={`/post/${item.slug}`} className="rounded-xl border border-border bg-surface p-4 hover:border-accent/50">
                <p className="font-medium">{item.title}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{item.excerpt || 'Published article'}</p>
                <p className="mt-3 text-xs text-muted">{item.author?.display_name || item.author?.username || 'Commun developer'} · {item.reading_time_minutes} min read</p>
              </Link>
            )
          }
          if (type === 'discussions' && isDiscussion(item)) {
            return (
              <Link key={item.id} href={`/discussions/${item.id}`} className="rounded-xl border border-border bg-surface p-4 hover:border-accent/50">
                <p className="font-medium">{item.title}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{item.content}</p>
                <p className="mt-3 text-xs text-muted">{item.topic?.name || 'Discussion'} · {item.is_closed ? 'Closed' : 'Open'}</p>
              </Link>
            )
          }
          if (type === 'topics' && isTopic(item)) {
            return (
              <Link key={item.id} href={`/explore?topic=${item.id}`} className="rounded-xl border border-border bg-surface p-4 hover:border-accent/50">
                <p className="font-medium">{item.name}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted">Explore articles and discussions on this topic.</p>
              </Link>
            )
          }
          return null
        })}
      </div>
    </section>
  )
}

function Pagination({ page, hasNextPage, onChange }: { page: number; hasNextPage: boolean; onChange: (page: number) => void }) { return <div className="mt-8 flex items-center justify-between border-t border-border pt-5"><button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} className="rounded-lg border border-border px-3 py-2 text-xs text-muted disabled:opacity-40">Previous</button><span className="font-mono text-xs text-muted">Page {page}</span><button type="button" disabled={!hasNextPage} onClick={() => onChange(page + 1)} className="rounded-lg border border-border px-3 py-2 text-xs text-muted disabled:opacity-40">Next</button></div> }
