import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/components/marketing/info-page'

export const metadata: Metadata = {
  title: 'Contact — Commun.dev',
  description: 'How to reach the Commun.dev team through current product surfaces.',
  alternates: { canonical: '/contact' },
}

export default function ContactPage() {
  return (
    <InfoPage
      eyebrow="Contact"
      title="Reach us through the product."
      lead="There is no public inbox or invented support address on this page. Use the feedback surface that is actually wired to the application."
    >
      <section aria-labelledby="contact-feedback">
        <h2 id="contact-feedback" className="text-base font-semibold text-foreground">
          Signed-in feedback
        </h2>
        <p className="mt-2">
          Create an account and open Settings to use the beta feedback form. It sends feedback
          through the application&apos;s existing API. Do not include passwords, tokens, or private
          content.
        </p>
        <Link
          href="/settings"
          className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground transition hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Open settings
        </Link>
      </section>

      <section aria-labelledby="contact-account">
        <h2 id="contact-account" className="text-base font-semibold text-foreground">
          New to Commun.dev?
        </h2>
        <p className="mt-2">
          You can create a profile first, then use the in-app feedback form once you are signed in.
          Public posts and discussions are better places for technical questions that other
          developers can help answer.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/create-profile" className="font-medium text-accent hover:underline">
            Create your profile
          </Link>
          <Link href="/discussions" className="font-medium text-accent hover:underline">
            Browse discussions
          </Link>
        </div>
      </section>

      <p className="border-t border-border pt-6 text-xs leading-6">
        Legacy marketing contact forms only validated input in the browser and did not durably
        store submissions. They are not linked from this page.
      </p>
    </InfoPage>
  )
}
