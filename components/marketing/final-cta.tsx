import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'
import { ScrollReveal } from '@/components/marketing/scroll-reveal'

export function FinalCta() {
  return (
    <section className="commun-final-cta relative overflow-hidden border-t border-border-subtle bg-linear-to-b from-light-blue/50 via-surface to-surface py-20 sm:py-24" aria-labelledby="final-cta-title">
      <div className="commun-hero-aura" aria-hidden="true" />
      <ScrollReveal>
        <div className="relative mx-auto w-full max-w-3xl px-5 text-center sm:px-8">
          <span className="mx-auto grid size-11 place-items-center rounded-2xl border border-border bg-surface text-accent">
            <Sparkles aria-hidden="true" className="size-5" />
          </span>
          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
            Join the conversation
          </p>
          <h2 id="final-cta-title" className="mx-auto mt-4 max-w-3xl text-3xl font-semibold tracking-[-0.045em] text-foreground sm:text-4xl lg:text-5xl">
            Your next idea deserves an audience.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            Discover developers, share what you know and become part of an open technical community.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/explore"
              className="commun-button-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-accent-hover"
            >
              Explore Commun.dev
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
        </div>
      </ScrollReveal>
    </section>
  )
}
