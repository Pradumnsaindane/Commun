'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, BookOpen, MessageSquare, UserRound } from 'lucide-react'

const rotatingWords = ['Discover.', 'Share.', 'Build.', 'Grow.']

const floatingCards = [
  {
    key: 'article',
    icon: BookOpen,
    kind: 'Sample article',
    title: 'Notes on resilient API clients',
    detail: 'Timeouts, retries, and readable error contracts.',
  },
  {
    key: 'discussion',
    icon: MessageSquare,
    kind: 'Sample discussion',
    title: 'How do you document decisions?',
    detail: 'Lightweight formats small teams actually keep.',
  },
  {
    key: 'developer',
    icon: UserRound,
    kind: 'Sample developer',
    title: 'Sample Engineer',
    detail: '@sample-engineer · Go · Infrastructure',
  },
]

function AnimatedWord({ reduced }: { reduced: boolean }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (reduced) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % rotatingWords.length)
    }, 2600)
    return () => window.clearInterval(timer)
  }, [reduced])

  return (
    <span className="inline-grid min-w-[9ch] justify-items-start align-baseline" aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${rotatingWords[index]}-${index}`}
          className="commun-hero-word"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -10 }}
          transition={{ duration: reduced ? 0 : 0.34, ease: [0.2, 0.75, 0.25, 1] }}
        >
          {rotatingWords[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export function HeroExperience() {
  const reduced = Boolean(useReducedMotion())

  return (
    <section className="commun-hero relative overflow-hidden border-b border-border-subtle bg-linear-to-b from-surface via-surface to-light-blue/40" aria-labelledby="commun-hero-title">
      <div className="commun-hero-aura" aria-hidden="true" />
      <div className="ambient-background ambient-background--landing" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-16 sm:px-8 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
            An open developer community
          </p>
          <h1
            id="commun-hero-title"
            className="mt-5 text-4xl font-semibold tracking-[-0.05em] text-foreground sm:text-5xl lg:text-[4.25rem] lg:leading-[1.03]"
          >
            <span className="sr-only">Where developers build beyond code.</span>
            <span aria-hidden="true" className="block">
              Where Developers
              <span className="mt-1 block text-foreground/70">Build Beyond Code.</span>
            </span>
          </h1>

          <div className="mt-5 flex items-center justify-center gap-2 text-lg font-semibold tracking-[-0.02em] text-accent sm:text-xl">
            <span className="sr-only">Discover. Share. Build. Grow.</span>
            <AnimatedWord reduced={reduced} />
            <span aria-hidden="true" className="text-muted">Together</span>
          </div>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            An open community for developers to share knowledge, publish ideas, discover people and
            build meaningful technical connections.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/explore"
              className="commun-button-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-accent-hover"
            >
              Explore Community
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/create-profile"
              className="commun-button-secondary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:border-border-strong hover:bg-surface-hover"
            >
              Create Your Profile
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Profiles · Articles · Discussions · Feed
          </p>
        </div>

        <div className="relative mx-auto mt-14 max-w-5xl sm:mt-16 lg:mt-20">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.65, ease: [0.2, 0.75, 0.25, 1] }}
            className="relative z-10 mx-auto w-full max-w-xl"
          >
            <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_32px_90px_-56px_rgba(15,23,42,0.55)]">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-border" aria-hidden="true" />
                  <span className="size-2 rounded-full bg-border" aria-hidden="true" />
                  <span className="size-2 rounded-full bg-border" aria-hidden="true" />
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Illustrative profile
                </span>
              </div>

              <div className="p-6 sm:p-7">
                <div className="flex items-start gap-4">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-accent to-brand-indigo font-mono text-sm font-semibold text-accent-foreground" aria-hidden="true">
                    ED
                  </span>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tracking-tight text-foreground">
                      Example Developer
                    </p>
                    <p className="font-mono text-xs text-muted">@example-dev</p>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      A sample profile showing how skills, writing, and conversations sit together.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {['TypeScript', 'Systems', 'Open source'].map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-border bg-surface-hover px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground/70"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-border-subtle bg-surface-hover/60 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                    Sample writing
                  </p>
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Designing reliable API clients
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    A short note on timeouts, retry budgets, and error contracts.
                  </p>
                </div>
              </div>

              <div className="border-t border-border bg-surface-hover/40 px-6 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  Demonstration content — not a community member
                </p>
              </div>
            </div>
          </motion.div>

          <div className="hidden lg:block" aria-hidden="true">
            {floatingCards.map((card, index) => {
              const Icon = card.icon
              return (
                <motion.div
                  key={card.key}
                  className={`commun-hero-float commun-hero-float--${card.key}`}
                  initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : 0.18 + index * 0.1 }}
                >
                  <div className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-lg bg-accent/10 text-accent">
                      <Icon className="size-3.5" />
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                      {card.kind}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-foreground">{card.title}</p>
                  <p className="mt-1 text-xs leading-5 text-muted">{card.detail}</p>
                </motion.div>
              )
            })}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:hidden">
            {floatingCards.map((card) => {
              const Icon = card.icon
              return (
                <div key={card.key} className="rounded-2xl border border-border bg-surface p-4">
                  <div className="flex items-center gap-2">
                    <Icon aria-hidden="true" className="size-4 text-accent" />
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                      {card.kind}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-foreground">{card.title}</p>
                  <p className="mt-1 text-xs leading-5 text-muted">{card.detail}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
