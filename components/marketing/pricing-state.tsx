import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'

/**
 * Honest native pricing state. Originkit Pricing 04 is installed and available
 * as a clearly labelled reference route, but its sample tiers and prices are
 * deliberately not presented as Commun.dev plans.
 */
export function PricingState() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div className="grid md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="p-7 sm:p-9">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
            Memberships
          </p>
          <h3 className="mt-3 max-w-xl text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Pricing will be published with the pilot cohort.
          </h3>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
            We are finalizing plan names, prices, and entitlements. No amount is
            charged on this page. When plans are ready, the exact price and
            billing terms will appear here and in your membership dashboard.
          </p>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <span className="flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 text-accent" />
              Exact amounts before purchase
            </span>
            <span className="flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 text-accent" />
              Existing memberships preserved
            </span>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/feed"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Explore the community
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/memberships"
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-surface-hover"
            >
              View memberships
            </Link>
            <Link
              href="/originkit/pricing-04"
              className="inline-flex min-h-11 items-center rounded-xl border border-dashed border-border px-5 text-sm font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground"
            >
              Originkit reference (sample data)
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-center border-t border-border bg-light-blue/40 p-8 sm:p-9 md:border-l md:border-t-0">
          <div className="text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
              Status
            </p>
            <p className="mt-2 text-lg font-semibold tracking-tight text-foreground">
              Plans in development
            </p>
            <p className="mt-2 text-xs leading-5 text-muted">
              No published tiers, prices, or limits yet.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
