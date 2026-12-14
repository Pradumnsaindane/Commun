import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { profileInitials, type LandingProfile } from '@/lib/landing-profile-utils'
import { ScrollReveal } from '@/components/marketing/scroll-reveal'

type FeaturedDevelopersProps = {
  profiles: LandingProfile[]
  source: 'live' | 'demo'
}

export function FeaturedDevelopers({ profiles, source }: FeaturedDevelopersProps) {
  return (
    <section id="developers" className="scroll-mt-24 border-y border-border-subtle bg-background py-20 sm:py-24" aria-labelledby="developers-title">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <ScrollReveal>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                Featured developers
              </p>
              <h2 id="developers-title" className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl lg:text-5xl">
                People make the network useful.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-muted">
              {source === 'live'
                ? 'Profiles shown here are public profiles from the live directory.'
                : 'These profiles are illustrative because no eligible public directory profiles were available at render time.'}
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {profiles.map((profile, index) => (
            <ScrollReveal key={profile.id} delay={index * 60}>
              <article className="commun-developer-card flex h-full flex-col rounded-3xl border border-border bg-surface p-6 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-14 place-items-center rounded-2xl bg-linear-to-br from-accent to-brand-indigo font-mono text-sm font-semibold text-accent-foreground" aria-hidden="true">
                    {profileInitials(profile.name)}
                  </span>
                  <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-muted">
                    {profile.isDemo ? 'Demo' : 'Public'}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                  {profile.name}
                </h3>
                <p className="font-mono text-xs text-accent">{profile.handle}</p>
                <p className="mt-3 text-sm leading-6 text-muted">{profile.bio}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {profile.interests.slice(0, 3).map((interest) => (
                    <span key={interest} className="rounded-full bg-surface-hover px-2.5 py-1 text-[11px] text-muted">
                      {interest}
                    </span>
                  ))}
                </div>
                <Link
                  href={profile.href}
                  className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-foreground transition hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {profile.linkLabel}
                  <ArrowUpRight aria-hidden="true" className="size-4 text-accent" />
                </Link>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}
