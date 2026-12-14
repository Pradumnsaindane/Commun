import { Compass, LockKeyhole, MessageSquareQuote, Sparkles } from 'lucide-react'
import { ScrollReveal } from '@/components/marketing/scroll-reveal'

const principles = [
  {
    icon: Compass,
    title: 'Open by default',
    description: 'Technical work is worth more when other developers can read, question, and build on it.',
  },
  {
    icon: MessageSquareQuote,
    title: 'Specific over loud',
    description: 'A precise question with context helps more people than a crowded stream of hot takes.',
  },
  {
    icon: Sparkles,
    title: 'Craft stays visible',
    description: 'Profiles should show writing, interests, and work instead of reducing people to a title.',
  },
  {
    icon: LockKeyhole,
    title: 'Privacy at the boundary',
    description: 'Public profile fields are chosen by the member; private contact details stay separate.',
  },
]

export function CommunityPrinciples() {
  return (
    <section id="principles" className="scroll-mt-24 bg-surface py-20 sm:py-24" aria-labelledby="principles-title">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <ScrollReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
              Community principles
            </p>
            <h2 id="principles-title" className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl lg:text-5xl">
              What we would rather show than say.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              No fabricated testimonials. These are the behaviors the product is designed to
              encourage.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {principles.map((principle, index) => {
            const Icon = principle.icon
            return (
              <ScrollReveal key={principle.title} delay={index * 50}>
                <div className="commun-principle-card h-full rounded-3xl border border-border bg-background p-6 transition hover:-translate-y-0.5 hover:border-border-strong">
                  <span className="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-foreground">{principle.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{principle.description}</p>
                </div>
              </ScrollReveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
