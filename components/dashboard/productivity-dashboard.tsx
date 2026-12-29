import Link from 'next/link'
import { Card } from '@/components/ui/card'
import type { NewsItem } from '@/lib/news'

type ActivityItem = {
  id: string
  event_name: string
  path: string | null
  created_at: string
}

type RecentPost = {
  id: string
  title: string
  slug: string
  post_type: string
  published_at: string | null
  created_at: string
}

type StatProps = {
  label: string
  value: number | null
  description: string
  href: string
}

function formatCount(value: number | null) {
  return value === null ? '—' : new Intl.NumberFormat('en').format(value)
}

function StatCard({ label, value, description, href }: StatProps) {
  return (
    <Card className="border-border bg-card p-5 transition-colors hover:border-accent/40">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-foreground">{formatCount(value)}</p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/80 pt-3">
        <span className="text-xs text-muted">{description}</span>
        <Link href={href} className="shrink-0 text-xs font-semibold text-accent hover:underline">Open →</Link>
      </div>
    </Card>
  )
}

function formatDate(value: string | null) {
  if (!value) return 'Recently'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(date)
}

function postTypeLabel(value: string) {
  if (value === 'SNIPPET') return 'Code snippet'
  if (value === 'POST') return 'Community post'
  if (value === 'LINK') return 'Shared link'
  return 'Article'
}

export interface ProductivityDashboardProps {
  profile: {
    display_name: string
    username: string | null
    bio: string | null
    avatar_url: string | null
  }
  userEmail: string
  recentActivity: ActivityItem[]
  recentActivityError: string | null
  recentPostsError: string | null
  unreadNotificationsCount: number | null
  publishedPostsCount: number | null
  followersCount: number | null
  followingCount: number | null
  savedPostsCount: number | null
  recentPosts: RecentPost[]
  recentNews: NewsItem[]
}

export function ProductivityDashboard({
  profile,
  userEmail,
  recentActivity,
  recentActivityError,
  recentPostsError,
  unreadNotificationsCount,
  publishedPostsCount,
  followersCount,
  followingCount,
  savedPostsCount,
  recentPosts,
  recentNews,
}: ProductivityDashboardProps) {
  const displayName = profile.display_name || userEmail.split('@')[0] || 'Developer'
  const profileHref = profile.username ? '/profile/' + encodeURIComponent(profile.username) : '/explore'
  const greeting = (() => {
    const hour = new Date().getHours()
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  })()

  return (
    <div className="workspace-enter mx-auto w-full max-w-7xl space-y-8">
      <header className="flex flex-col gap-5 border-b border-border/80 pb-7 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-accent/20 bg-accent/10 text-lg font-semibold text-accent">
            {displayName.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="mb-2 text-xs font-medium tracking-wide text-muted">YOUR COMMUN / DEVELOPER SPACE</p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{greeting}, {displayName}</h1>
            <p className="mt-2 text-sm text-muted">{profile.username ? '@' + profile.username + ' · ' : ''}Your posts, people, saved reads, and community activity in one place.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/notifications" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors hover:bg-surface" aria-label={unreadNotificationsCount === null ? 'Notifications' : unreadNotificationsCount + ' unread notifications'}>
            <span aria-hidden="true">◌</span><span>Notifications</span>
            {unreadNotificationsCount !== null && unreadNotificationsCount > 0 && <span className="min-w-5 rounded-full bg-accent/10 px-1.5 py-0.5 text-center text-xs font-medium text-accent">{unreadNotificationsCount}</span>}
          </Link>
          <Link href="/compose" className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition hover:brightness-110">Create a post</Link>
        </div>
      </header>

      <section aria-labelledby="community-stats-heading">
        <div className="mb-3">
          <h2 id="community-stats-heading" className="text-base font-semibold">Your community at a glance</h2>
          <p className="mt-1 text-sm text-muted">Counts come from your Supabase account records. A dash means the count could not be loaded.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Published posts" value={publishedPostsCount} description="Your writing and updates" href={profileHref} />
          <StatCard label="Followers" value={followersCount} description="People following your work" href={profileHref} />
          <StatCard label="Following" value={followingCount} description="Developers in your network" href="/discover" />
          <StatCard label="Saved posts" value={savedPostsCount} description="Things to come back to" href="/saved" />
        </div>
      </section>

      <section aria-label="Community shortcuts" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/feed" className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">01 / Read</span>
          <strong className="mt-2 block text-sm text-foreground">Community feed</strong>
          <span className="mt-1 block text-xs text-muted">See what developers are sharing.</span>
        </Link>
        <Link href="/discover" className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">02 / Connect</span>
          <strong className="mt-2 block text-sm text-foreground">Discover developers</strong>
          <span className="mt-1 block text-xs text-muted">Find people with shared interests.</span>
        </Link>
        <Link href="/learning" className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">03 / Learn</span>
          <strong className="mt-2 block text-sm text-foreground">Developer reading</strong>
          <span className="mt-1 block text-xs text-muted">Explore stories from external publishers.</span>
        </Link>
        <Link href="/projects" className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">04 / Build</span>
          <strong className="mt-2 block text-sm text-foreground">Project spaces</strong>
          <span className="mt-1 block text-xs text-muted">Create something with other members.</span>
        </Link>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,.75fr)]">
        <section aria-labelledby="recent-posts-heading">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <div><h2 id="recent-posts-heading" className="text-base font-semibold">Your recent posts</h2><p className="mt-1 text-sm text-muted">Published content from your Commun profile.</p></div>
            <Link href={profileHref} className="text-xs font-semibold text-accent hover:underline">View profile →</Link>
          </div>
          <Card className="border-border bg-card">
            {recentPostsError ? (
              <div role="status" className="px-5 py-9"><p className="text-sm font-medium text-foreground">Your posts could not be loaded.</p><p className="mt-1 text-sm text-muted">{recentPostsError}</p></div>
            ) : recentPosts.length > 0 ? (
              <ol className="divide-y divide-border/80">
                {recentPosts.map((post) => (
                  <li key={post.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
                    <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-surface text-xs text-accent" aria-hidden="true">{post.post_type === 'SNIPPET' ? '{ }' : post.post_type === 'LINK' ? '↗' : '¶'}</span>
                    <div className="min-w-0 flex-1">
                      <Link href={'/post/' + post.slug} className="line-clamp-2 text-sm font-semibold text-foreground hover:text-accent">{post.title}</Link>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted">{postTypeLabel(post.post_type)} · {formatDate(post.published_at)}</p>
                    </div>
                    <Link href={'/post/' + post.slug} aria-label={'Open ' + post.title} className="shrink-0 text-sm text-accent">↗</Link>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="px-5 py-9">
                <p className="text-sm font-medium text-foreground">Your first post can start here.</p>
                <p className="mt-1 text-sm text-muted">Share a question, a code snippet, or a short update with the community.</p>
                <Link href="/compose" className="mt-4 inline-flex rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground">Write your first post →</Link>
              </div>
            )}
          </Card>
        </section>

        <section aria-labelledby="activity-heading">
          <div className="mb-3"><h2 id="activity-heading" className="text-base font-semibold">Recent activity</h2><p className="mt-1 text-sm text-muted">Events recorded for your account.</p></div>
          <Card className="border-border bg-card">
            {recentActivityError ? (
              <div role="status" className="px-5 py-9"><p className="text-sm font-medium text-foreground">Activity could not be loaded.</p><p className="mt-1 text-sm text-muted">{recentActivityError}</p></div>
            ) : recentActivity.length > 0 ? (
              <ol className="divide-y divide-border/80">
                {recentActivity.map((event) => (
                  <li key={event.id} className="flex gap-3 px-4 py-3.5">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium capitalize text-foreground">{event.event_name.replace(/_/g, ' ')}</p>
                      {event.path && <p className="mt-1 truncate text-xs text-muted">{event.path}</p>}
                    </div>
                    <time className="shrink-0 pt-0.5 text-xs tabular-nums text-muted" dateTime={event.created_at}>{formatDate(event.created_at)}</time>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="px-5 py-9"><p className="text-sm font-medium">No recorded activity yet.</p><p className="mt-1 text-sm text-muted">Community actions will appear here when the event tracker records them.</p></div>
            )}
          </Card>
          <div className="mt-3 flex items-center justify-between rounded-lg border border-border/80 bg-surface/70 px-4 py-3 text-sm">
            <span className="text-muted">Unread notifications</span>
            <strong className="font-semibold tabular-nums">{formatCount(unreadNotificationsCount)}</strong>
          </div>
        </section>
      </div>

      <section aria-labelledby="reading-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <div><h2 id="reading-heading" className="text-base font-semibold">From the developer network</h2><p className="mt-1 text-sm text-muted">Recent stories from external publishers, with their original links preserved.</p></div>
          <Link href="/feed" className="text-xs font-semibold text-accent hover:underline">Open network feed →</Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {recentNews.map((item) => (
            <article key={item.canonicalUrl} className="rounded-xl border border-border bg-card p-4">
              <p className="font-mono text-[9px] uppercase tracking-widest text-accent">{item.sourceName} · {item.category}</p>
              <h3 className="mt-2 line-clamp-3 text-sm font-semibold leading-5 text-foreground">{item.title}</h3>
              {item.summary && <p className="mt-2 line-clamp-3 text-xs leading-5 text-muted">{item.summary}</p>}
              <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-4 inline-flex text-xs font-semibold text-accent hover:underline">Read original ↗</a>
            </article>
          ))}
          {recentNews.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted md:col-span-2 xl:col-span-4">External publisher stories are temporarily unavailable. Your Commun posts and account data are still available above.</div>
          )}
        </div>
      </section>
    </div>
  )
}
