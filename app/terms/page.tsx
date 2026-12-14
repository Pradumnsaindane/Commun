import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/components/marketing/info-page'

export const metadata: Metadata = {
  title: 'Terms — Commun.dev',
  description: 'Current community use expectations and product status for Commun.dev.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <InfoPage
      eyebrow="Terms"
      title="Community terms and product status."
      lead="These are current use expectations for the beta, not a substitute for a reviewed legal agreement."
    >
      <section aria-labelledby="terms-use">
        <h2 id="terms-use" className="text-base font-semibold text-foreground">
          Use the community responsibly
        </h2>
        <p className="mt-2">
          Publish work you have the right to share, do not post another person&apos;s private
          information, and keep discussions constructive. Available report reasons include spam,
          harassment, abuse, misinformation, copyright concerns, and malicious content.
        </p>
      </section>

      <section aria-labelledby="terms-ownership">
        <h2 id="terms-ownership" className="text-base font-semibold text-foreground">
          Your content
        </h2>
        <p className="mt-2">
          Profiles and published writing are presented with the author information you choose.
          Do not submit material you cannot lawfully publish.
        </p>
      </section>

      <section aria-labelledby="terms-billing">
        <h2 id="terms-billing" className="text-base font-semibold text-foreground">
          Billing status
        </h2>
        <p className="mt-2">
          No amount is charged on the landing page. Commercial plan names, prices, limits, and
          entitlements have not been published yet. Existing subscription records and billing API
          contracts are preserved by the application.
        </p>
      </section>

      <section aria-labelledby="terms-availability">
        <h2 id="terms-availability" className="text-base font-semibold text-foreground">
          Availability changes
        </h2>
        <p className="mt-2">
          Features marked Soon are in development. Interfaces may change as the beta evolves, and
          illustrative previews are labelled so they are not mistaken for live data.
        </p>
      </section>

      <p className="border-t border-border pt-6">
        See the <Link href="/privacy" className="font-medium text-accent hover:underline">Privacy Policy</Link> for
        current data-handling behavior.
      </p>
    </InfoPage>
  )
}
