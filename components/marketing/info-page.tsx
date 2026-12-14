import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'

type InfoPageProps = {
  eyebrow: string
  title: string
  lead: string
  children: ReactNode
}

export function InfoPage({ eyebrow, title, lead, children }: InfoPageProps) {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md font-mono text-xs text-muted transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Back to Commun.dev
        </Link>

        <p className="mt-10 font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
          {eyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 text-sm leading-7 text-muted sm:text-base">{lead}</p>

        <div className="mt-10 space-y-6 text-sm leading-7 text-muted">{children}</div>
      </div>
    </main>
  )
}
