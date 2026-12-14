import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/components/marketing/info-page'

export const metadata: Metadata = {
  title: 'Privacy Policy — Commun.dev',
  description: 'Current product behavior for public profile fields, private contact details, and account email.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Privacy Policy"
      title="What the current product does with account data."
      lead="This summary describes behavior implemented in the current Commun.dev codebase. A reviewed legal policy should replace it before any commercial launch."
    >
      <section aria-labelledby="privacy-account">
        <h2 id="privacy-account" className="text-base font-semibold text-foreground">
          Account email
        </h2>
        <p className="mt-2">
          Your account email is used for sign-in and account confirmation. It is not your public
          handle and is not used as the display name on your public profile.
        </p>
      </section>

      <section aria-labelledby="privacy-contact">
        <h2 id="privacy-contact" className="text-base font-semibold text-foreground">
          Private contact email
        </h2>
        <p className="mt-2">
          The profile form accepts a private contact email. Current implementation stores that
          value in a separate private contact table with owner/service-role access rules, and
          attaches it only to the authenticated owner&apos;s profile response.
        </p>
      </section>

      <section aria-labelledby="privacy-public">
        <h2 id="privacy-public" className="text-base font-semibold text-foreground">
          Public profile fields
        </h2>
        <p className="mt-2">
          Public profiles expose the display name, handle, bio, and interests you choose to publish.
          Do not put passwords, tokens, or sensitive personal information in public fields.
        </p>
      </section>

      <section aria-labelledby="privacy-content">
        <h2 id="privacy-content" className="text-base font-semibold text-foreground">
          Published content
        </h2>
        <p className="mt-2">
          Articles, posts, and discussions appear according to their visibility settings. Before
          publishing, assume that anything you write may be read by other members of the community.
        </p>
      </section>

      <p className="border-t border-border pt-6">
        Questions about data handling can be raised through the signed-in feedback path described
        on the <Link href="/contact" className="font-medium text-accent hover:underline">Contact</Link> page.
      </p>
    </InfoPage>
  )
}
