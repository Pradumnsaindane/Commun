import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Component gallery',
  description: 'Recently added components and where they are used in Commun.dev.',
}

const components = [
  {
    name: 'Logo marquee',
    source: 'Arc / shadcn registry',
    description: 'Continuously moving brand row with a pause control. Integrated into the homepage ecosystem section.',
    href: '/#ecosystem',
    label: 'View on homepage',
    note: 'Ecosystem marks only',
  },
  {
    name: 'Cards demo 3',
    source: 'Aceternity / shadcn registry',
    description: 'Animated card cluster with sparkles, a typed sequence, and reduced-motion behavior.',
    href: '/cards-demo-3',
    label: 'Open demo',
    note: 'Illustrative content',
  },
  {
    name: 'Hero 58',
    source: 'Originkit CLI',
    description: 'Full-width animated hero with a gauze canvas and light/dark theme handling.',
    href: '/originkit/hero-58',
    label: 'Open reference',
    note: 'CLI sample copy',
  },
  {
    name: 'Pricing 04',
    source: 'Originkit CLI',
    description: 'Animated pricing reference with billing-period switching and sample plan data.',
    href: '/originkit/pricing-04',
    label: 'Open reference',
    note: 'Sample pricing only',
  },
]

export default function ShowcasePage() {
  return (
    <main className="min-h-screen bg-background px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto w-full max-w-5xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
          Component gallery
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl">
          Recently added blocks
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
          Registry and CLI components added to this codebase. Originkit references keep their sample
          content and are not presented as Commun.dev product copy or pricing.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {components.map((component) => (
            <Link
              key={component.name}
              href={component.href}
              className="group flex min-h-48 flex-col rounded-2xl border border-border bg-surface p-6 transition hover:border-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {component.source}
                  </p>
                  <h2 className="mt-2 text-lg font-semibold tracking-tight text-foreground">
                    {component.name}
                  </h2>
                </div>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </div>
              <p className="mt-3 text-sm leading-6 text-muted">{component.description}</p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="text-sm font-medium text-foreground">{component.label}</span>
                <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest text-muted">
                  {component.note}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}
