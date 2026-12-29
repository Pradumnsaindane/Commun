import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Card, PageContainer } from '@/components/ui/primitives'
import { SocialFeed } from '@/components/feed/social-feed'
import { fetchFeedPage, parseFeedTab } from '@/lib/feed'
import { getDeveloperNews } from '@/lib/news'

export default async function FeedPage({ searchParams }: { searchParams?: Promise<{ tab?: string }> }) {
  let supabase: Awaited<ReturnType<typeof createClient>> | undefined
  let user: { id: string; email?: string | null } | null = null
  let databaseError: string | null = null
  try {
    supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch {
    databaseError = 'Supabase is not configured for this deployment. External developer sources are still available.'
  }

  const params = searchParams ? await searchParams : {}
  const activeTab = parseFeedTab(params?.tab ?? (user ? 'following' : 'latest'))
  const page = supabase
    ? await fetchFeedPage(supabase, { tab: activeTab, viewerId: user?.id ?? null })
    : { items: [], nextCursor: null, error: databaseError }

  let suggestedDevelopers: Array<{ id: string; username: string | null; display_name: string | null }> = []
  let topics: Array<{ id: string; name: string }> = []
  if (supabase) {
    const [developers, topicRows] = await Promise.all([
      supabase.from('profiles').select('id,display_name,username').eq('status', 'ACTIVE')
        .not('username', 'is', null).neq('id', user?.id ?? '00000000-0000-0000-0000-000000000000')
        .order('display_name').limit(3),
      supabase.from('topics').select('id,name').order('name').limit(8),
    ])
    suggestedDevelopers = developers.data ?? []
    topics = topicRows.data ?? []
  }

  const developerNews = await getDeveloperNews({ supabase, limit: 20 })
  return (
    <PageContainer eyebrow="Open Community" title="Developer network" description="A live view of Commun conversations alongside useful stories from independent developer publishers.">
      {user ? (
        <Link href="/compose" className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/10 font-mono text-xs font-semibold text-accent">{(user.email ?? 'U').slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">Share a post, snippet, or link</span>
            <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-widest text-muted">Text · code · links · long-form articles</span>
          </span>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-widest text-accent">Compose →</span>
        </Link>
      ) : (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Welcome to Commun</h3>
            <p className="mt-1 text-xs text-muted">Browse public posts and developer sources. Sign in to follow people, publish, like, and save.</p>
          </div>
          <Link href="/register" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">Join Commun →</Link>
        </div>
      )}
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_280px]">
        <SocialFeed
          initialItems={page.items}
          initialCursor={page.nextCursor}
          initialTab={activeTab}
          initialError={page.error}
          canInteract={Boolean(user)}
          initialNews={developerNews.items}
          initialNewsTotal={developerNews.total}
          initialNewsSources={developerNews.sources}
          initialNewsError={developerNews.sourceErrors.length ? developerNews.sourceErrors.join(' ') : null}
          lastNewsCheckedAt={developerNews.lastSynchronizedAt}
        />
        <aside className="hidden space-y-4 xl:block">
          {suggestedDevelopers.length > 0 && <Card className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-[.18em] text-accent">Suggested developers</p>
            <div className="mt-4 space-y-3">
              {suggestedDevelopers.map((developer) => developer.username && <Link key={developer.id} href={'/profile/' + developer.username} className="flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-background">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/10 font-mono text-[10px] font-semibold text-accent">{(developer.display_name || developer.username).slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0"><span className="block truncate text-xs font-medium text-foreground">{developer.display_name || developer.username}</span><span className="block truncate font-mono text-[10px] text-muted">@{developer.username}</span></span>
              </Link>)}
            </div>
            <Link href="/discover" className="mt-4 inline-flex text-xs font-semibold text-accent">Discover developers →</Link>
          </Card>}
          {topics.length > 0 && <Card className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">Browse topics</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{topics.map((topic) => <Link key={topic.id} href={'/explore?topic=' + topic.id} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-foreground">{topic.name}</Link>)}</div>
          </Card>}
          <Card className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">How the feed works</p>
            <p className="mt-2 text-xs leading-5 text-muted">Commun posts and third-party publisher previews are kept separate. External stories always open at their original source and are never presented as posts by Commun members.</p>
            <Link href="/news" className="mt-3 inline-flex text-xs font-semibold text-accent">Open developer news →</Link>
          </Card>
        </aside>
      </div>
    </PageContainer>
  )
}
