'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import './commun-pricing-04.css'

// The generated reference is client-only so its sample markup never ships in
// the server HTML. It is adapted in-place below before it becomes visible.
const Pricing04 = dynamic(() => import('@/components/originkit/pricing-04'), {
  ssr: false,
})

const cards = [
  {
    title: 'Plans in development',
    description:
      'Plan names, prices and entitlements will be published before anyone is charged.',
    ctaLabel: 'Explore the community',
    href: '/explore',
  },
  {
    title: 'Nothing charged today',
    description:
      'Profiles, articles, discussions and discovery are open to explore in the current beta.',
    ctaLabel: 'Create your profile',
    href: '/create-profile',
  },
  {
    title: 'Billing questions',
    description:
      'Existing subscription records and billing APIs are preserved. Ask through the signed-in contact path.',
    ctaLabel: 'Contact us',
    href: '/contact',
  },
] as const

function setText(target: Element | null, value: string) {
  if (target) target.textContent = value
}

function adaptGeneratedSection(section: HTMLElement) {
  if (section.dataset.communAdapted === 'true') return
  section.dataset.communAdapted = 'true'

  setText(section.querySelector('.eyebrow'), 'Memberships')
  setText(section.querySelector('.head h2'), 'Plans coming soon.')
  setText(
    section.querySelector('.head > p:not(.eyebrow)'),
    'Commun.dev is finalizing its membership terms. No amount is charged on this page, and no published price or limit is presented yet.',
  )

  section.querySelectorAll('.billing, .price, .billed, .limits, .features, .cta-slot, .tag').forEach((node) => node.remove())

  const plans = Array.from(section.querySelectorAll<HTMLElement>('.plan'))
  plans.forEach((plan, index) => {
    const copy = cards[index]
    if (!copy) return

    setText(plan.querySelector('.name h3'), copy.title)
    setText(plan.querySelector('.desc'), copy.description)

    const link = document.createElement('a')
    link.className = 'commun-pricing-link'
    link.href = copy.href
    link.textContent = copy.ctaLabel
    plan.appendChild(link)
  })

  const fine = section.querySelector<HTMLElement>('.fine')
  if (fine) {
    fine.replaceChildren()
    const note = document.createElement('p')
    note.className = 'commun-pricing-note'
    note.textContent =
      'Stripe and PhonePe billing architecture remains intact. This section makes no claim about current plans, prices or paid features.'
    const link = document.createElement('a')
    link.href = '/contact'
    link.textContent = 'Contact us'
    fine.append(note, link)
  }
}

export function CommunPricing04() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [adapted, setAdapted] = useState(false)

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    let done = false
    const fallbackTimer = window.setTimeout(() => {
      if (done) return
      const section = root.querySelector<HTMLElement>('.pricing-04 .pricing')
      if (!section) return
      done = true
      adaptGeneratedSection(section)
      setAdapted(true)
      observer.disconnect()
    }, 3000)

    // Wait until the generated component's own effect has rendered its sample
    // portals. Removing its nodes earlier would leave its script querying
    // detached elements; the adapted markup is hidden until that point.
    const tryAdapt = () => {
      const section = root.querySelector<HTMLElement>('.pricing-04 .pricing')
      const generatedReady = Boolean(section?.querySelector('#p-hobby')?.textContent?.includes('$'))
      if (!section || !generatedReady || done) return false
      done = true
      window.clearTimeout(fallbackTimer)
      adaptGeneratedSection(section)
      setAdapted(true)
      observer.disconnect()
      return true
    }

    const observer = new MutationObserver(() => {
      tryAdapt()
    })
    observer.observe(root, { childList: true, subtree: true, characterData: true })
    tryAdapt()

    return () => {
      done = true
      window.clearTimeout(fallbackTimer)
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={containerRef} className="commun-pricing-04" data-adapted={adapted ? 'true' : 'false'}>
      {!adapted && (
        <div className="commun-pricing-04-fallback">
          <p className="commun-pricing-eyebrow">Memberships</p>
          <h2 className="commun-pricing-title">Plans coming soon.</h2>
          <p className="commun-pricing-lede">
            Commun.dev is finalizing its membership terms. No amount is charged on this page, and no
            published price or limit is presented yet.
          </p>
          <div className="commun-pricing-cards">
            {cards.map((card) => (
              <article key={card.title} className="commun-pricing-card">
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <Link href={card.href}>{card.ctaLabel}</Link>
              </article>
            ))}
          </div>
          <p className="commun-pricing-fineprint">
            Stripe and PhonePe billing architecture remains intact. This section makes no claim about
            current plans, prices or paid features.
          </p>
        </div>
      )}

      <div className="commun-pricing-04-generated" aria-hidden={adapted ? undefined : 'true'}>
        <Pricing04 />
      </div>
    </div>
  )
}
