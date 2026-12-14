import Link from 'next/link'
import { ArrowUpRight, FileText, MessageSquare, Search, UserRound } from 'lucide-react'
import { ScrollReveal } from '@/components/marketing/scroll-reveal'

const stories = [
  {
    kind: 'Knowledge',
    title: 'Technical writing that keeps context',
    description: 'Browse real published articles and search the library by topic and format.',
    cta: 'Browse articles',
    href: '/search?type=articles',
    icon: FileText,
    badge: 'Live route',
  },
  {
    kind: 'Conversation',
    title: 'Questions with room for an answer',
    description: 'Open discussions built around specific questions, attempts, and next steps.',
    cta: 'Open discussions',
    href: '/discussions',
    icon: MessageSquare,
    badge: 'Live route',
  },
  {
    kind: 'Local seed content',
    title: 'Alice public post',
    description: 'A published post from the disposable local dataset, shown only as a content example.',
    cta: 'View seed post',
    href: '/post/alice-public-post',
    icon: Search,
    badge: 'Demo content',
  },
  {
    kind: 'Network',
    title: 'People, not just profiles',
    description: 'Explore the public developer directory and see what people care about.',
    cta: 'Explore developers',
    href: '/discover',
    icon: UserRound,
    badge: 'Live route',
  },
]

export function CommunityStories() {
  return (
    <section id="stories" className="scroll-mt-24 bg-surface py-20 sm:py-24" aria-labelledby="stories-title">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <ScrollReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
              From the community
            </p>
            <h2 id="stories-title" className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl lg:text-5xl">
              Real surfaces. Useful work in progress.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              These cards link to routes that exist. Local seed content is labelled instead of being
              presented as a published community story.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {stories.map((story, index) => {
            const Icon = story.icon
            return (
              <ScrollReveal key={story.title} delay={index * 55}>
                <Link
                  href={story.href}
                  className="commun-story-card group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-background transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-6 py-4">
                    <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      <Icon aria-hidden="true" className="size-3.5 text-accent" />
                      {story.kind}
                    </span>
                    <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-muted">
                      {story.badge}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-xl font-semibold tracking-[-0.025em] text-foreground">
                      {story.title}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-muted">{story.description}</p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-foreground">
                      {story.cta}
                      <ArrowUpRight aria-hidden="true" className="size-4 text-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
