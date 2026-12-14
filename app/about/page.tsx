import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/components/marketing/info-page'

export const metadata: Metadata = {
  title: 'About — Commun.dev',
  description: 'What Commun.dev is, who it serves, and which product surfaces are live today.',
  alternates: { canonical: '/about' },
}

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About"
      title="An open home for technical work."
      lead="Commun.dev is a developer community for discovering people, publishing knowledge, and keeping useful conversations attached to the work behind them."
    >
      <section aria-labelledby="about-purpose">
        <h2 id="about-purpose" className="text-base font-semibold text-foreground">
          Why it exists
        </h2>
        <p className="mt-2">
          Technical knowledge is often scattered across closed chats, unfinished notes, and profiles
          that show a title but not the work. Commun.dev gives writing, questions, and people one
          calm place to be found.
        </p>
      </section>

      <section aria-labelledby="about-live">
        <h2 id="about-live" className="text-base font-semibold text-foreground">
          What works today
        </h2>
        <p className="mt-2">
          Profiles, the feed, article publishing, search, developer discovery, and discussions are
          live. Communities, projects, and jobs are labelled as in development and are not presented
          as available features.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/explore" className="font-medium text-accent hover:underline">
            Explore the community
          </Link>
          <Link href="/create-profile" className="font-medium text-accent hover:underline">
            Create a profile
          </Link>
        </div>
      </section>

      <section aria-labelledby="about-honesty">
        <h2 id="about-honesty" className="text-base font-semibold text-foreground">
          How we describe the community
        </h2>
        <p className="mt-2">
          We do not publish user counts, impressions, growth rates, testimonials, or pricing details
          unless they are verified and approved. Illustrative interface examples are labelled as
          demonstration content.
        </p>
      </section>
    </InfoPage>
  )
}
