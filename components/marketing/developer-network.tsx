'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { profileInitials, type LandingProfile } from '@/lib/landing-profile-utils'

type DeveloperNetworkProps = {
  profiles: LandingProfile[]
  source: 'live' | 'demo'
}

export function DeveloperNetwork({ profiles, source }: DeveloperNetworkProps) {
  const reduced = Boolean(useReducedMotion())
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = profiles.length

  useEffect(() => {
    if (paused || reduced || count < 2) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [paused, reduced, count])

  if (!count) return null

  const active = profiles[index % count]
  const move = (direction: -1 | 1) => {
    setPaused(true)
    setIndex((current) => (current + direction + count) % count)
  }

  return (
    <section id="network" className="scroll-mt-24 border-b border-border-subtle bg-background py-20 sm:py-24" aria-labelledby="network-title">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
              Developer network
            </p>
            <h2 id="network-title" className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl lg:text-5xl">
              Find the people behind the work.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              Profiles put technical background, interests, and published work beside the name.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous developer"
              className="grid size-10 place-items-center rounded-full border border-border bg-surface text-muted transition hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next developer"
              className="grid size-10 place-items-center rounded-full border border-border bg-surface text-muted transition hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>

        <div
          className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false)
          }}
        >
          <div className="relative min-h-72 overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-card sm:min-h-80 sm:p-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.article
                key={active.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
                initial={reduced ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: -18 }}
                transition={{ duration: reduced ? 0 : 0.38, ease: [0.2, 0.75, 0.25, 1] }}
              >
                <div className="flex items-start gap-4">
                  <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-brand-blue to-accent font-mono text-base font-semibold text-accent-foreground" aria-hidden="true">
                    {profileInitials(active.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-semibold tracking-tight text-foreground">
                        {active.name}
                      </h3>
                      <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted">
                        {source === 'live' && !active.isDemo ? 'Public profile' : 'Demo content'}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-accent">{active.handle}</p>
                  </div>
                </div>

                <p className="mt-6 max-w-xl text-sm leading-7 text-muted">{active.bio}</p>

                <div className="mt-6">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                    Interests
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {active.interests.length ? (
                      active.interests.slice(0, 4).map((interest) => (
                        <span
                          key={interest}
                          className="rounded-full border border-border bg-surface-hover px-3 py-1 text-xs text-foreground/70"
                        >
                          {interest}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-muted">Open to connecting</span>
                    )}
                  </div>
                </div>

                <Link
                  href={active.href}
                  className="mt-7 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface-hover px-4 text-sm font-semibold text-foreground transition hover:border-border-strong hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {active.linkLabel}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </motion.article>
            </AnimatePresence>
          </div>

          <div>
            <div className="rounded-3xl border border-border bg-surface-hover/50 p-6 sm:p-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                Why profiles matter
              </p>
              <h3 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
                Context travels with the person.
              </h3>
              <p className="mt-4 text-sm leading-7 text-muted">
                A handle alone says very little. Commun.dev profiles collect the writing, questions,
                and interests that make technical work legible to other developers.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  ['Technical background', 'Show what you work with.'],
                  ['Published writing', 'Keep your ideas findable.'],
                  ['Interests', 'Start better conversations.'],
                  ['Public link', 'Share one clear profile.'],
                ].map(([title, detail]) => (
                  <div key={title} className="rounded-2xl border border-border bg-surface p-4">
                    <p className="text-sm font-semibold text-foreground">{title}</p>
                    <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted" aria-live="polite">
                {index + 1} / {count}
              </p>
              <div className="flex items-center gap-2" aria-label="Choose developer">
                {profiles.map((profile, dotIndex) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => {
                      setPaused(true)
                      setIndex(dotIndex)
                    }}
                    aria-label={`Show ${profile.name}`}
                    aria-current={dotIndex === index ? 'true' : undefined}
                    className="grid size-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span
                      aria-hidden="true"
                      className={`block rounded-full transition-all ${dotIndex === index ? 'h-2 w-6 bg-accent' : 'size-2 bg-border hover:bg-border-strong'}`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {source === 'demo' && (
              <p className="mt-3 font-mono text-[10px] leading-5 text-muted">
                Profiles shown are illustrative because no eligible public directory profiles were
                available at render time.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
