import Link from 'next/link'
import { ArrowRight, BookOpen, Compass, MessageSquare, UserRound } from 'lucide-react'
import { ScrollReveal } from '@/components/marketing/scroll-reveal'

const liveSurfaces = [
  { icon: Compass, label: 'Discover developers', href: '/discover' },
  { icon: BookOpen, label: 'Read and publish articles', href: '/search?type=articles' },
  { icon: MessageSquare, label: 'Join technical discussions', href: '/discussions' },
  { icon: UserRound, label: 'Create your developer profile', href: '/create-profile' },
]

export function AboutSection() {
  return (
    <section id="about" className="scroll-mt-24 bg-surface py-20 sm:py-24" aria-labelledby="about-title">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <ScrollReveal>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:gap-16">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                About Commun.dev
              </p>
              <h2 id="about-title" className="mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl lg:text-5xl">
                A better place for the work behind the code.
              </h2>
              <div className="mt-6 max-w-2xl space-y-5 text-sm leading-7 text-muted sm:text-base">
                <p>
                  Commun.dev exists because technical knowledge is too often scattered across
                  closed chats, unfinished notes, and profiles that show a title but not the work.
                  We want the reasoning, the experiments, and the people behind them to be easier to
                  find.
                </p>
                <p>
                  It is built for developers who want to publish carefully, ask precise questions,
                  and discover people whose interests overlap with their own. Reading and
                  participating do not require a particular stack or a polished personal brand.
                </p>
                <p>
                  Open knowledge sharing only works when the contribution is legible. That is why
                  profiles, articles, and discussions are designed to keep context attached to the
                  person and the work.
                </p>
              </div>
            </div>

            <div className="lg:pt-12">
              <div className="rounded-3xl border border-border bg-background p-6 shadow-card sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                    Available today
                  </p>
                  <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-muted">
                    Real routes
                  </span>
                </div>
                <ul className="mt-6 space-y-3">
                  {liveSurfaces.map(({ icon: Icon, label, href }) => (
                    <li key={label}>
                      <Link
                        href={href}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface px-4 py-3.5 transition hover:border-border-strong hover:bg-surface-hover"
                      >
                        <span className="flex items-center gap-3">
                          <span className="grid size-8 place-items-center rounded-lg bg-accent/10 text-accent">
                            <Icon aria-hidden="true" className="size-4" />
                          </span>
                          <span className="text-sm font-medium text-foreground">{label}</span>
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 text-muted transition-transform group-hover:translate-x-0.5"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 border-t border-border pt-5 text-xs leading-6 text-muted">
                  We do not publish user counts, impressions, or growth claims without verified
                  data. Status labels reflect routes that work today, not promises about future
                  scale.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
