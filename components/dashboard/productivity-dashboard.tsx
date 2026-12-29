'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { QuickActionsModal } from '@/components/workspace/quick-actions-modal'
import type { FeedItem } from '@/lib/feed'
import type { NewsItem } from '@/lib/news'
import { FeedCard } from '@/components/feed/feed-card'

export interface ProductivityDashboardProps {
  profile: {
    display_name: string
    username: string | null
    bio: string | null
    avatar_url: string | null
  }
  userEmail: string
  recentActivity: Array<{
    id: string
    event_name: string
    path: string | null
    created_at: string
  }>
  unreadNotificationsCount: number
  myArticlesCount: number
  networkPosts: FeedItem[]
  developerNews: NewsItem[]
  newsSourceCount: number
  recentProjects: Array<{ id: string; title: string; status: string; visibility: string; updated_at: string }>
  projectCount: number
  projectDataAvailable: boolean
}

export function ProductivityDashboard({
  profile,
  userEmail,
  recentActivity,
  unreadNotificationsCount,
  myArticlesCount,
  networkPosts,
  developerNews,
  newsSourceCount,
  recentProjects,
  projectCount,
  projectDataAvailable,
}: ProductivityDashboardProps) {
  const [quickActionOpen, setQuickActionOpen] = useState(false)
  const displayName = profile.display_name || userEmail.split('@')[0]
  const now = new Date()
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening'
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })

  return (
    <div className="workspace-enter mx-auto w-full max-w-7xl space-y-8">
      <header className="flex flex-col gap-5 border-b border-border/80 pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-2 text-xs font-medium tracking-wide text-muted">PERSONAL WORKSPACE <span className="mx-1.5 text-border-strong">/</span> {formattedDate}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{greeting}, {displayName}</h1>
          <p className="mt-2 text-sm text-muted">A clear place to pick up where you left off.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/notifications" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent" aria-label={`${unreadNotificationsCount} unread notifications`}>
            <span aria-hidden="true">◌</span><span>Notifications</span>
            {unreadNotificationsCount > 0 && <span className="min-w-5 rounded-full bg-accent/10 px-1.5 py-0.5 text-center text-xs font-medium text-accent">{unreadNotificationsCount}</span>}
          </Link>
          <Button variant="primary" size="sm" onClick={() => setQuickActionOpen(true)}>Work management status</Button>
        </div>
      </header>

      <section aria-labelledby="workspace-status-heading">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <div><h2 id="workspace-status-heading" className="text-base font-semibold">Your workspace</h2><p className="mt-1 text-sm text-muted">Live content available to your account.</p></div>
          <Link href="/write" className="text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">Go to writing <span aria-hidden="true">→</span></Link>
        </div>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card className="border-border bg-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-sm font-medium text-muted">Articles you’ve authored</p><p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">{myArticlesCount}</p></div>
              <span className="grid size-10 place-items-center rounded-lg border border-border bg-surface text-accent" aria-hidden="true">↗</span>
            </div>
            <div className="mt-5 border-t border-border/80 pt-3"><Link href="/profile/me" className="text-sm text-muted hover:text-foreground">View your profile <span aria-hidden="true">→</span></Link></div>
          </Card>
          <Card className="border-border bg-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-sm font-medium text-muted">Projects you own</p><p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">{projectDataAvailable ? projectCount : '—'}</p></div>
              <span className="grid size-10 place-items-center rounded-lg border border-border bg-surface text-accent" aria-hidden="true">▣</span>
            </div>
            {!projectDataAvailable ? (
              <p className="mt-4 border-t border-border/80 pt-4 text-sm leading-6 text-muted">Project records are unavailable. Check the Supabase connection and confirm that the Commun projects migration has been applied.</p>
            ) : recentProjects.length > 0 ? (
              <ul className="mt-4 divide-y divide-border/70 border-t border-border/80">
                {recentProjects.map((project) => (
                  <li key={project.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0"><p className="truncate text-sm font-medium text-foreground">{project.title}</p><p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">{project.status.toLowerCase()} · {project.visibility.toLowerCase()}</p></div>
                    <Link href={'/projects/' + project.id} className="shrink-0 text-xs font-semibold text-accent hover:underline">Open →</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 border-t border-border/80 pt-4 text-sm leading-6 text-muted">You haven’t started a project yet. Give an idea a page and invite other Commun members when you’re ready.</p>
            )}
            <Link href="/projects" className="mt-4 inline-flex text-sm font-semibold text-accent hover:underline">{recentProjects.length ? 'Manage projects' : 'Start a project'} →</Link>
          </Card>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,.8fr)]">
        <section aria-labelledby="activity-heading">
          <div className="mb-3 flex items-baseline justify-between gap-3"><div><h2 id="activity-heading" className="text-base font-semibold">Recent activity</h2><p className="mt-1 text-sm text-muted">Your latest workspace events.</p></div><span className="text-xs text-muted">Last 5 events</span></div>
          <Card className="border-border bg-card">
            {recentActivity.length > 0 ? <ol className="divide-y divide-border/80">
              {recentActivity.map((event) => <li key={event.id} className="flex gap-3 px-4 py-4 sm:px-5">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                <div className="min-w-0 flex-1"><p className="text-sm font-medium capitalize text-foreground">{event.event_name.replace(/_/g, ' ')}</p>{event.path && <p className="mt-1 truncate text-xs text-muted">{event.path}</p>}</div>
                <time className="shrink-0 pt-0.5 text-xs tabular-nums text-muted" dateTime={event.created_at}>{new Date(event.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</time>
              </li>)}
            </ol> : <div className="px-5 py-10"><p className="text-sm font-medium">No recent activity</p><p className="mt-1 text-sm text-muted">Events will appear here as you use Commun.</p></div>}
          </Card>
        </section>

        <section aria-labelledby="schedule-heading">
          <div className="mb-3"><h2 id="schedule-heading" className="text-base font-semibold">Schedule</h2><p className="mt-1 text-sm text-muted">Upcoming time commitments.</p></div>
          <Card className="flex min-h-48 flex-col justify-between border-border bg-card p-5">
            <div><div className="flex items-center gap-2 text-sm font-medium"><span className="text-accent" aria-hidden="true">◷</span> Calendar data unavailable</div><p className="mt-2 text-sm leading-6 text-muted">Events aren’t connected to persistent workspace records yet.</p></div>
            <Link href="/calendar" className="mt-6 inline-flex w-fit items-center text-sm font-medium text-accent hover:underline">Open calendar <span className="ml-1" aria-hidden="true">→</span></Link>
          </Card>
          <div className="mt-4 flex items-center justify-between rounded-lg border border-border/80 bg-surface/70 px-4 py-3 text-sm"><span className="text-muted">Unread notifications</span><strong className="font-semibold tabular-nums">{unreadNotificationsCount}</strong></div>
        </section>
      </div>


      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)]" aria-label="Your developer network and external news">
        <div className="min-w-0 space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[.16em] text-accent">Your network</p>
              <h2 className="mt-1 text-lg font-semibold">Latest from people you follow</h2>
            </div>
            <Link href="/feed?tab=following" className="shrink-0 text-xs font-semibold text-accent hover:underline">Open feed →</Link>
          </div>
          {networkPosts.length > 0 ? (
            <div className="space-y-3">
              {networkPosts.map((post) => <FeedCard key={post.id} item={post} canInteract />)}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface/50 p-5">
              <p className="text-sm font-medium">Your network is getting started.</p>
              <p className="mt-1 text-xs leading-5 text-muted">Follow developers to bring their posts into this space, or browse the public latest feed.</p>
              <Link href="/discover" className="mt-3 inline-flex text-xs font-semibold text-accent hover:underline">Find developers →</Link>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[.16em] text-accent">Developer signal</p>
              <h2 className="mt-1 text-lg font-semibold">From across the community</h2>
            </div>
            <Link href="/news" className="shrink-0 text-xs font-semibold text-accent hover:underline">All news →</Link>
          </div>
          <Card className="border-border bg-card p-4">
            <p className="text-xs text-muted">{developerNews.length} recent stories · {newsSourceCount} configured public sources</p>
            {developerNews.length > 0 ? (
              <div className="mt-2 divide-y divide-border/70">
                {developerNews.map((story) => (
                  <article key={story.canonicalUrl} className="py-3 first:pt-2 last:pb-1">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-accent">{story.sourceName} · {story.sourceDomain}</p>
                    <a href={story.canonicalUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 block text-sm font-medium leading-5 text-foreground hover:text-accent">
                      {story.title} <span aria-hidden="true">↗</span>
                    </a>
                    <time dateTime={story.publishedAt} className="mt-1 block text-[10px] text-muted">{new Date(story.publishedAt).toLocaleDateString()}</time>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm leading-6 text-muted">External sources are temporarily unavailable. Open Developer News to check source status and try again.</p>
            )}
          </Card>
        </div>
      </section>

      <QuickActionsModal isOpen={quickActionOpen} onClose={() => setQuickActionOpen(false)} />
    </div>
  )
}
