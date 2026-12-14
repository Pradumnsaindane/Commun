'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'

const faqs = [
  {
    question: 'What is Commun.dev?',
    answer:
      'Commun.dev is an open developer community for discovering people, publishing technical writing, following discussions, and building a profile around your work.',
  },
  {
    question: 'Who can join?',
    answer:
      'Developers, students, maintainers, and anyone who wants to share or learn from technical work. Reading and asking questions do not require a particular stack or follower count.',
  },
  {
    question: 'How do I create my profile?',
    answer:
      'Create an account, confirm your email address, and complete the profile setup. Your public profile uses the display name, handle, bio, and interests you choose.',
  },
  {
    question: 'Can I publish technical articles?',
    answer:
      'Yes. The writing surface is available at /write, and published articles can be found through search and the explore page.',
  },
  {
    question: 'Can I participate in discussions?',
    answer:
      'Yes. Open discussions are live. The best posts ask a specific question, include what you tried, and leave useful context for the next reader.',
  },
  {
    question: 'How is my email protected?',
    answer:
      'Your account email is used for sign-in and confirmation. A separate private contact email field is stored apart from public profile data and is returned only with your authenticated profile response.',
  },
  {
    question: 'Can I edit my profile?',
    answer:
      'Yes. Once your profile exists, use the profile editor to update the public fields you choose to share.',
  },
  {
    question: 'How do I manage my published posts?',
    answer:
      'Posts you publish appear with your profile and in the relevant discovery surfaces. Open a post to review what you published; if editing or deletion controls are not shown, they are not available yet.',
  },
  {
    question: 'Does the logo marquee mean Commun.dev has integrations?',
    answer:
      'No. The logo row is an ecosystem showcase. It does not claim OAuth, API sync, or an active integration with any listed company.',
  },
]

export function LandingFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <section id="faq" className="scroll-mt-24 bg-surface py-20 sm:py-24" aria-labelledby="faq-title">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
            Questions
          </p>
          <h2 id="faq-title" className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl lg:text-5xl">
            Good to know.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            A few answers before you explore. Everything here describes the current product state.
          </p>
          <div className="mt-8 rounded-2xl border border-border bg-surface-hover/60 p-5">
            <p className="text-sm font-semibold text-foreground">Still curious?</p>
            <p className="mt-2 text-sm leading-6 text-muted">
              The fastest way to understand Commun.dev is to read a few conversations in the feed.
            </p>
            <Link
              href="/feed"
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:border-border-strong hover:bg-surface-hover"
            >
              Open the feed
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>

        <div className="divide-y divide-border border-t border-border">
          {faqs.map((item, index) => {
            const isOpen = openFaq === index
            return (
              <div key={item.question}>
                <h3>
                  <button
                    id={`faq-question-${index}`}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left text-base font-medium text-foreground sm:text-lg"
                  >
                    {item.question}
                    <ChevronDown
                      aria-hidden="true"
                      className={`size-4 shrink-0 text-muted transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </h3>
                <div
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-question-${index}`}
                  hidden={!isOpen}
                  className="pb-5 pr-8 text-sm leading-7 text-muted"
                >
                  {item.answer}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
