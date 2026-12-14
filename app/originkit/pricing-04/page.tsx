import type { Metadata } from 'next'
import Link from 'next/link'
import Pricing04 from '@/components/originkit/pricing-04'

export const metadata: Metadata = {
  title: 'Pricing 04 — Originkit reference',
  description: 'Originkit Pricing 04 rendered as a reference component. Sample data only.',
}

export default function OriginkitPricing04Page() {
  return (
    <main>
      <div
        role="note"
        className="flex flex-col items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-3 text-center text-xs font-medium text-amber-900 sm:flex-row sm:justify-between sm:text-left"
      >
        <Link href="/showcase" className="shrink-0 hover:underline">
          ← Component gallery
        </Link>
        <p>
          Originkit reference component — sample tiers, prices, limits, and entitlements only. These
          are not Commun.dev plans.
        </p>
      </div>
      <Pricing04 />
    </main>
  )
}
