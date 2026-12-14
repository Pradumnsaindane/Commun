import type { Metadata } from 'next'
import Link from 'next/link'
import CardDemo from '@/components/cards-demo-3'

export const metadata: Metadata = {
  title: 'Cards Demo 3',
}

export default function CardsDemoPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto mb-6 flex max-w-6xl items-center justify-between gap-3">
        <Link href="/showcase" className="text-sm font-medium text-foreground hover:underline">
          ← Component gallery
        </Link>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Registry demo
        </span>
      </div>
      <div className="flex items-center justify-center">
        <CardDemo />
      </div>
    </main>
  )
}
