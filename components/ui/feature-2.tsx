'use client'

import Image from 'next/image'
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

export type Feature2Item = {
  title: string
  description: string
  /** Optional screenshot path. Rendered with next/image inside the preview stage. */
  image?: string
  imageAlt?: string
  /** Optional illustrative React content, used when no screenshot is supplied. */
  content?: ReactNode
}

const noopSubscribe = () => () => {}

export type Feature2Props = {
  title: string
  description?: string
  eyebrow?: string
  features: Feature2Item[]
  /** Milliseconds each step stays active. Autoplay is disabled at 0. */
  interval?: number
  id?: string
  className?: string
}

/**
 * A local, project-styled interpretation of a product-tour feature section.
 * Picking a step crossfades its preview and stops autoplay; hovering or focusing
 * pauses it temporarily. No external registry or license is required.
 */
export function Feature2({
  title,
  description,
  eyebrow = 'Product tour',
  features,
  interval = 6000,
  id,
  className = '',
}: Feature2Props) {
  const reactId = useId().replace(/:/g, '')
  const tabPrefix = `feature-2-${reactId}-tab`
  const panelId = `feature-2-${reactId}-panel`
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const [activeIndex, setActiveIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [locked, setLocked] = useState(false)
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false)

  // Motion's media-query hook has no stable SSR value, so only use it after hydration.
  const reducedMotionPreference = useReducedMotion()
  const prefersReducedMotion = mounted && Boolean(reducedMotionPreference)
  const stepMs = Math.max(1200, interval)
  const autoPlay = features.length > 1 && interval > 0 && !prefersReducedMotion
  const paused = hovered || focused || locked || !autoPlay

  const select = useCallback((index: number) => {
    setActiveIndex(index)
    setLocked(true)
  }, [])

  const advance = useCallback(() => {
    setActiveIndex((current) => (current + 1) % features.length)
  }, [features.length])

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        next = (index + 1) % features.length
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        next = (index - 1 + features.length) % features.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = features.length - 1
        break
      default:
        return
    }

    event.preventDefault()
    select(next)
    tabRefs.current[next]?.focus()
  }

  if (features.length === 0) return null

  const active = features[activeIndex]

  return (
    <section id={id} className={`scroll-mt-24 bg-surface py-20 sm:py-24 lg:py-28 ${className}`}>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl lg:text-5xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">{description}</p>
        ) : null}

        <div
          className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,.82fr)_minmax(0,1.18fr)] lg:gap-14"
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setFocused(false)
            }
          }}
        >
          <div className="min-w-0 lg:pt-2">
            <div
              role="tablist"
              aria-label={title}
              aria-orientation="vertical"
              className="border-t border-border"
            >
              {features.map((feature, index) => {
                const isActive = index === activeIndex
                return (
                  <div key={feature.title} className="border-b border-border">
                    <button
                      ref={(node) => {
                        tabRefs.current[index] = node
                      }}
                      id={`${tabPrefix}-${index}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={panelId}
                      tabIndex={isActive ? 0 : -1}
                      onKeyDown={(event) => handleTabKeyDown(event, index)}
                      onClick={() => select(index)}
                      className={`flex w-full items-start gap-4 py-5 text-left transition-colors ${
                        isActive ? 'text-foreground' : 'text-muted hover:text-foreground'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${
                          isActive
                            ? 'border-accent/30 bg-accent/10 text-dark-blue'
                            : 'border-border text-muted'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-base font-semibold tracking-[-0.02em] sm:text-lg">
                          {feature.title}
                        </span>
                        {isActive ? (
                          <span className="mt-2 block text-sm leading-6 text-muted">
                            {feature.description}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </div>
                )
              })}
            </div>

            <div aria-hidden="true" className="mt-6 flex gap-1.5">
              {features.map((feature, index) => (
                <span
                  key={feature.title}
                  className="h-px flex-1 overflow-hidden rounded-full bg-border"
                >
                  <span
                    key={`${activeIndex}-${index}`}
                    className={`block h-full origin-left ${
                      index < activeIndex
                        ? 'w-full bg-accent'
                        : index === activeIndex && autoPlay
                          ? 'w-full animate-feature-progress bg-accent'
                          : 'w-0 bg-accent'
                    }`}
                    style={
                      index === activeIndex && autoPlay
                        ? {
                            animationDuration: `${stepMs}ms`,
                            animationPlayState: paused ? 'paused' : 'running',
                          }
                        : undefined
                    }
                    onAnimationEnd={index === activeIndex ? advance : undefined}
                  />
                </span>
              ))}
            </div>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              {locked || !autoPlay ? 'Tour paused' : 'Tour advances automatically'}
            </p>
          </div>

          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${tabPrefix}-${activeIndex}`}
            tabIndex={0}
            className="min-w-0 rounded-2xl border border-border bg-linear-to-b from-surface-hover to-surface p-3 shadow-elevated sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-border pb-3">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                Illustrative preview
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-dark-blue">
                {String(activeIndex + 1).padStart(2, '0')} / {String(features.length).padStart(2, '0')}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.title}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0"
              >
                {active.image ? (
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-background">
                    <Image
                      src={active.image}
                      alt={active.imageAlt ?? active.title}
                      fill
                      sizes="(min-width: 1024px) 58vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : active.content ? (
                  active.content
                ) : (
                  <div className="grid aspect-[16/10] place-items-center rounded-xl border border-border bg-background font-mono text-xs text-muted">
                    Preview unavailable
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Feature2
