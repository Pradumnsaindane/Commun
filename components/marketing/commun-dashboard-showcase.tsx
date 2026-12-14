import {
  ArrowUpRight,
  Bell,
  Bookmark,
  FileText,
  Home,
  MessageSquare,
  PenLine,
  Search,
  Users,
} from 'lucide-react'

const navigation = [
  { label: 'Feed', icon: Home },
  { label: 'Discover', icon: Search },
  { label: 'Articles', icon: FileText },
  { label: 'Discussions', icon: MessageSquare },
  { label: 'People', icon: Users },
]

const feedItems = [
  {
    kind: 'Article',
    title: 'Notes on designing resilient API clients',
    excerpt: 'Timeouts, retries, and error contracts that stay readable in production.',
    author: 'Example author',
    tag: 'TypeScript',
  },
  {
    kind: 'Discussion',
    title: 'How do you document architectural decisions?',
    excerpt: 'Looking for a lightweight format that a small team will actually maintain.',
    author: 'Sample discussion',
    tag: 'Architecture',
  },
]

const people = [
  { initials: 'AR', name: 'Example developer', detail: 'TypeScript · Go' },
  { initials: 'MC', name: 'Sample member', detail: 'Frontend · Design systems' },
]

const articles = ['Building better developer workflows', 'A practical guide to API error contracts']

const discussions = ['What belongs in an engineering notebook?', 'Reviewing technical writing in public']

const activity = ['Published a new article', 'Saved a discussion', 'Updated a profile']

export function CommunDashboardShowcase() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_36px_90px_-56px_rgba(30,64,175,0.5)]">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-background/60 px-4 py-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
        </div>
        <span className="hidden font-mono text-[10px] text-muted sm:inline">commun.dev / workspace</span>
        <span className="rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-dark-blue">
          Illustrative
        </span>
      </div>

      <div className="grid min-h-[520px] grid-cols-1 lg:grid-cols-[176px_minmax(0,1fr)]">
        <aside className="hidden flex-col border-r border-border p-4 lg:flex">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">Workspace</p>
          <nav aria-label="Showcase workspace sections" className="mt-3 space-y-1">
            {navigation.map(({ label, icon: Icon }, index) => (
              <span
                key={label}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs ${
                  index === 0 ? 'bg-accent/10 font-medium text-accent' : 'text-muted'
                }`}
              >
                <Icon aria-hidden="true" className="size-3.5" />
                {label}
              </span>
            ))}
          </nav>

          <div className="mt-6 border-t border-border pt-4">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">Library</p>
            <div className="mt-2 space-y-2 px-2.5 text-[11px] text-muted">
              <span className="flex items-center gap-2">
                <Bookmark aria-hidden="true" className="size-3" /> Saved items
              </span>
              <span className="flex items-center gap-2">
                <Bell aria-hidden="true" className="size-3" /> Notifications
              </span>
            </div>
          </div>

          <div className="mt-auto flex items-center gap-2 border-t border-border pt-4">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent/10 font-mono text-[9px] font-semibold text-dark-blue">
              CD
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[10px] font-medium text-foreground">Commun member</span>
              <span className="block font-mono text-[9px] text-muted">Demo workspace</span>
            </span>
          </div>
        </aside>

        <div className="min-w-0 bg-background/40 p-4 sm:p-5">
          <div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">Community workspace / Today</p>
              <h2 className="mt-1.5 text-base font-semibold tracking-tight text-foreground sm:text-lg">
                A home for technical work
              </h2>
            </div>
            <span className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-[11px] text-muted">
              <Search aria-hidden="true" className="size-3.5" />
              Search developers and content
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-foreground">Community feed</p>
              <p className="mt-0.5 text-[11px] text-muted">A sample of what you can publish and discuss.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-[11px] font-semibold text-accent-foreground">
              <PenLine aria-hidden="true" className="size-3.5" /> Write
            </span>
          </div>

          <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(250px,.8fr)]">
            <div className="space-y-3">
              {feedItems.map((item) => (
                <article key={item.title} className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-center gap-2">
                    <span className="grid size-6 place-items-center rounded-full bg-accent/10 font-mono text-[9px] font-semibold text-dark-blue">
                      {item.kind.slice(0, 1)}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-widest text-muted">{item.kind}</span>
                    <span className="ml-auto font-mono text-[9px] text-muted">{item.author}</span>
                  </div>
                  <p className="mt-3 text-xs font-medium leading-5 text-foreground">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">{item.excerpt}</p>
                  <span className="mt-3 inline-flex rounded-md border border-border px-1.5 py-0.5 font-mono text-[9px] text-muted">
                    {item.tag}
                  </span>
                </article>
              ))}
            </div>

            <div className="space-y-3">
              <section className="rounded-xl border border-border bg-surface p-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">Developer profiles</p>
                <div className="mt-3 space-y-3">
                  {people.map((person) => (
                    <div key={person.name} className="flex items-center gap-2.5">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-background font-mono text-[9px] text-dark-blue">
                        {person.initials}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-medium text-foreground">{person.name}</span>
                        <span className="block truncate font-mono text-[9px] text-muted">{person.detail}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-border bg-surface p-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">Published articles</p>
                <ul className="mt-2.5 space-y-2">
                  {articles.map((article) => (
                    <li key={article} className="flex items-start gap-2 text-[11px] leading-4 text-muted">
                      <FileText aria-hidden="true" className="mt-0.5 size-3 shrink-0 text-dark-blue" />
                      {article}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-border bg-surface p-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">Open discussions</p>
                <ul className="mt-2.5 space-y-2">
                  {discussions.map((discussion) => (
                    <li key={discussion} className="flex items-start gap-2 text-[11px] leading-4 text-muted">
                      <MessageSquare aria-hidden="true" className="mt-0.5 size-3 shrink-0 text-dark-blue" />
                      {discussion}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-border bg-surface p-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">Recent activity</p>
                <ul className="mt-2.5 space-y-2">
                  {activity.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-[11px] text-muted">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" /> {item}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>

          <p className="mt-4 flex items-center justify-between gap-2 font-mono text-[9px] text-muted">
            <span>Illustrative demo content · not live production data</span>
            <ArrowUpRight aria-hidden="true" className="size-3" />
          </p>
        </div>
      </div>
    </div>
  )
}
