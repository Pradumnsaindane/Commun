import Link from 'next/link'

export function DataUnavailable({
  title,
  description,
  href = '/learning',
  action = 'Browse learning paths',
}: {
  title: string
  description: string
  href?: string
  action?: string
}) {
  return (
    <section className="border border-dashed border-border bg-surface p-6 sm:p-8" role="status">
      <p className="font-mono text-[10px] uppercase tracking-[.18em] text-accent">COMMUNITY DATA / NOT CONNECTED</p>
      <h2 className="mt-3 text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>
      <Link href={href} className="mt-5 inline-flex min-h-10 items-center border border-border px-4 py-2 text-sm font-medium hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
        {action}
      </Link>
    </section>
  )
}
