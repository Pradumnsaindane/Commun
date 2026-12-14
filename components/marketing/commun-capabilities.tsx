import Link from 'next/link'
import { ArrowUpRight, BookOpen, Briefcase, Layers, MessageSquare, Search, UserRound } from 'lucide-react'
import { ScrollReveal } from '@/components/marketing/scroll-reveal'

type Capability = {
  title: string
  description: string
  icon: typeof Search
  href?: string
  linkLabel?: string
  status?: 'live' | 'soon'
  accentClass: string
}

const capabilities: Capability[] = [
  {
    title: 'Developer Discovery',
    description: 'Find people by interests and technical background, then follow the conversations they care about.',
    icon: Search,
    href: '/discover',
    linkLabel: 'Discover developers',
    status: 'live',
    accentClass: 'from-accent/18 to-brand-indigo/6 text-accent',
  },
  {
    title: 'Knowledge Publishing',
    description: 'Write technical articles with room for structure, code, and the reasoning behind a decision.',
    icon: BookOpen,
    href: '/write',
    linkLabel: 'Open the editor',
    status: 'live',
    accentClass: 'from-brand-sky/18 to-accent/6 text-brand-sky',
  },
  {
    title: 'Open Technical Discussions',
    description: 'Ask a specific question, share what you tried, and leave the next person with context.',
    icon: MessageSquare,
    href: '/discussions',
    linkLabel: 'Browse discussions',
    status: 'live',
    accentClass: 'from-brand-violet/18 to-accent/6 text-brand-violet',
  },
  {
    title: 'Developer Profiles',
    description: 'Surface your skills, writing, and interests in a profile that shows more than a job title.',
    icon: UserRound,
    href: '/create-profile',
    linkLabel: 'Create your profile',
    status: 'live',
    accentClass: 'from-brand-emerald/18 to-accent/6 text-brand-emerald',
  },
  {
    title: 'Project Collaboration',
    description: 'A shared space for building work in public with other developers is planned for a later release.',
    icon: Layers,
    status: 'soon',
    accentClass: 'from-foreground/10 to-transparent text-muted',
  },
  {
    title: 'Career Opportunities',
    description: 'An open opportunity surface is part of the roadmap. Nothing is published here yet.',
    icon: Briefcase,
    status: 'soon',
    accentClass: 'from-foreground/10 to-transparent text-muted',
  },
]

export function CommunCapabilities() {
  return (
    <section id="capabilities" className="scroll-mt-24 border-y border-border-subtle bg-background py-20 sm:py-24" aria-labelledby="capabilities-title">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <ScrollReveal>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                Platform capabilities
              </p>
              <h2 id="capabilities-title" className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl lg:text-5xl">
                Everything a technical idea needs to travel.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-muted">
              Six focused surfaces. Four are live today; the rest are clearly marked as in
              development.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((capability, index) => {
            const Icon = capability.icon
            const inner = (
              <>
                <div className={`flex size-11 items-center justify-center rounded-2xl bg-linear-to-br ${capability.accentClass}`}>
                  <Icon aria-hidden="true" className="size-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                  {capability.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">{capability.description}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  {capability.status === 'soon' ? 'In development' : capability.linkLabel}
                  {capability.status === 'soon' ? (
                    <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted">
                      Soon
                    </span>
                  ) : (
                    <ArrowUpRight aria-hidden="true" className="size-4 text-accent" />
                  )}
                </span>
              </>
            )

            return (
              <ScrollReveal key={capability.title} delay={index * 60}>
                {capability.href ? (
                  <Link
                    href={capability.href}
                    className="commun-capability-card group flex h-full min-h-56 flex-col rounded-3xl border border-border bg-surface p-6 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div className="flex h-full min-h-56 flex-col rounded-3xl border border-dashed border-border bg-surface/60 p-6">
                    {inner}
                  </div>
                )}
              </ScrollReveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
