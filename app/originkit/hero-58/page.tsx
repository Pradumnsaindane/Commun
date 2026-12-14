import type { Metadata } from 'next'
import Link from 'next/link'
import Hero58ClientOnly from '@/components/originkit/hero-58-client-only'

export const metadata: Metadata = {
  title: 'Hero 58 — Originkit',
  description: 'Originkit Hero 58 section rendered in the Commun.dev project.',
}

export default function OriginkitHero58Page() {
  return (
    <main>
      <div className="flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-3">
        <Link href="/showcase" className="text-sm font-medium text-foreground hover:underline">
          ← Component gallery
        </Link>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Originkit reference
        </span>
      </div>
      <Hero58ClientOnly />
    </main>
  )
}
