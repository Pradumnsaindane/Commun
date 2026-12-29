'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Wordmark } from '@/components/social/wordmark'
import type { NewsItem } from '@/lib/news'
import type { NewsSourceStatus } from '@/lib/news-providers'

const sections = [['people', 'Find your people'], ['share', 'Share what you know'], ['learn', 'Keep learning'], ['build', 'Build together']] as const

function Header() {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); button.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  const close = () => setOpen(false)
  return <header className="cm-header" id="top">
    <Link href="/" className="cm-brand" aria-label="Commun.dev home" onClick={close}><Wordmark /></Link>
    <nav aria-label="Main navigation" className={`cm-nav${open ? ' is-open' : ''}`}>
      <Link href="/explore" onClick={close}>Explore</Link><Link href="/projects" onClick={close}>Projects</Link><Link href="/learning" onClick={close}>Learning</Link><Link href="/about" onClick={close}>About</Link><Link href="/register" onClick={close}>Community</Link>
    </nav>
    <div className="cm-header-actions"><Link href="/login" className="cm-signin">Sign in</Link><Link href="/register" className="cm-button cm-button--dark">Join Commun</Link></div>
    <button ref={button} type="button" className="cm-menu-button" aria-expanded={open} aria-controls="cm-mobile-nav" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setOpen((value) => !value)}><span aria-hidden="true">{open ? '×' : '☰'}</span></button>
    {open && <nav className="cm-mobile-nav" id="cm-mobile-nav" aria-label="Mobile navigation"><Link href="/explore" onClick={close}>Explore the community</Link><Link href="/projects" onClick={close}>Projects and teams</Link><Link href="/learning" onClick={close}>Learning and developer news</Link><Link href="/about" onClick={close}>About Commun</Link><Link href="/login" onClick={close}>Sign in</Link><Link href="/register" onClick={close}>Create an account</Link></nav>}
  </header>
}

function SectionRail({ active }: { active: string }) {
  return <nav className="cm-section-rail" aria-label="Page sections">{sections.map(([id, label]) => <a key={id} className={active === id ? 'is-active' : ''} href={`#${id}`} aria-current={active === id ? 'location' : undefined}><i aria-hidden="true" />{label}</a>)}</nav>
}

function ProductSketch() {
  return <div className="cm-sketch" role="img" aria-label="Illustrative interface sketch showing a shared code snippet and community feedback">
    <div className="cm-sketch-top"><span>commun.dev / workshop</span><span>INTERACTION EXAMPLE</span></div>
    <div className="cm-sketch-body"><div className="cm-code-card"><div className="cm-code-meta"><i /><i /><i /><span>retry.ts</span></div>
      <pre><code><b>async function</b> retry&lt;T&gt;({'\n'}  run: () =&gt; Promise&lt;T&gt;,{'\n'}  attempts = 3{'\n'}) {'{'}{'\n'}  <em>for</em> (let n = 0; n &lt; attempts; n++) {'{'}{'\n'}    <strong>try</strong> {'{'} <strong>return await</strong> run() {'}'}{'\n'}    <strong>catch</strong> {'{'} <em>if</em> (n === attempts - 1) <strong>throw</strong> Error {'}'}{'\n'}  {'}'}{'\n'}{'}'}</code></pre>
      <div className="cm-code-footer">TYPESCRIPT <span>SHARED WITH COMMUNITY</span></div></div>
      <div className="cm-note-card"><span className="cm-note-kicker">Example feedback</span><p>Would an exponential backoff make this gentler on the API?</p><div className="cm-note-author"><span>↳</span><span>Illustrative community reply</span></div></div></div>
    <span className="cm-sketch-stamp">FIG. 01 / LEARN IN PUBLIC</span><span className="cm-halftone" aria-hidden="true" />
  </div>
}

function Footer() {
  return <footer className="cm-footer cm-reveal"><div className="cm-footer-main">
    <div className="cm-footer-intro"><Link href="/" aria-label="Commun.dev home"><Wordmark size="lg" /></Link><p>A thoughtful corner of the internet for people who build with code.</p></div>
    <div className="cm-footer-col"><h2>Explore</h2><Link href="/explore">Community posts</Link><Link href="/discussions">Discussions</Link><Link href="/discover">Developers</Link><Link href="/projects">Projects</Link></div>
    <div className="cm-footer-col"><h2>Learn</h2><Link href="/learning">Reading paths</Link><Link href="/news">Developer news</Link><Link href="/write">Write an article</Link><Link href="/search?type=articles">Browse articles</Link></div>
    <div className="cm-footer-col"><h2>Your account</h2><Link href="/register">Join Commun</Link><Link href="/login">Sign in</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
  </div><div className="cm-footer-word" aria-hidden="true">COMMUN<span>.</span>DEV</div><div className="cm-footer-bottom"><span>© {new Date().getFullYear()} Commun.dev</span><span>Made for people who make things.</span><a href="#top">Back to top ↑</a></div></footer>
}

export function CommunHome() {
  const [active, setActive] = useState('people')
  useEffect(() => {
    const nodes = sections.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const revealTargets = Array.from(document.querySelectorAll<HTMLElement>('.cm-reveal'))
    const site = document.querySelector<HTMLElement>('.commun-site')
    const supportsObserver = 'IntersectionObserver' in window
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const observer = supportsObserver ? new IntersectionObserver((entries) => { const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (visible) setActive(visible.target.id) }, { rootMargin: '-18% 0px -62% 0px', threshold: [0, .2, .5] }) : null
    nodes.forEach((node) => observer?.observe(node))
    if (prefersReducedMotion || !supportsObserver) {
      revealTargets.forEach((node) => node.classList.add('is-visible'))
    } else {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            revealObserver.unobserve(entry.target)
          }
        })
      }, { threshold: .12 })
      revealTargets.forEach((node) => revealObserver.observe(node))
      site?.classList.add('cm-motion-ready')
      return () => { observer?.disconnect(); revealObserver.disconnect(); site?.classList.remove('cm-motion-ready') }
    }
    return () => observer?.disconnect()
  }, [])
  return <div className="commun-site"><div className="cm-frame">
    <div className="cm-rail cm-rail--left" aria-hidden="true" /><div className="cm-rule" /><SectionRail active={active} /><div className="cm-rule" />
    <main className="cm-main"><div className="cm-container"><Header /></div>
      <section className="cm-hero"><div className="cm-container cm-hero-grid"><div className="cm-hero-copy"><p className="cm-eyebrow"><span /> A community for people who build</p><h1>Make something.<br />Learn out loud.</h1><p className="cm-hero-lede">Share the code you’re working on, ask a real question, and find people who care about the same things you do.</p><div className="cm-hero-actions"><Link className="cm-button cm-button--dark" href="/explore">Explore Commun <span aria-hidden="true">↗</span></Link><Link className="cm-button cm-button--line" href="/register">Create your free profile</Link></div><p className="cm-hero-caption">A place to share the work in progress, too.</p></div><ProductSketch /></div></section>
      <section className="cm-section cm-reveal" id="people"><div className="cm-container"><p className="cm-section-label">01 / FIND YOUR PEOPLE</p><div className="cm-section-heading"><h2>Good work gets better<br />when it’s shared.</h2><p>Meet developers through what they make, what they’re figuring out, and the conversations they start.</p></div><div className="cm-card-grid">
        <Link className="cm-feature-card" href="/explore"><span className="cm-card-index">01</span><span className="cm-card-symbol">↗</span><h3>Find useful ideas</h3><p>Read posts and discussions from developers working through the same challenges.</p><span className="cm-card-link">Explore the community →</span></Link>
        <Link className="cm-feature-card" href="/discover"><span className="cm-card-index">02</span><span className="cm-card-symbol">◎</span><h3>Find your people</h3><p>Discover developers by the work they share and the subjects they care about.</p><span className="cm-card-link">Meet developers →</span></Link>
        <Link className="cm-feature-card" href="/discussions"><span className="cm-card-index">03</span><span className="cm-card-symbol">⌁</span><h3>Ask a better question</h3><p>Bring a stubborn bug, an early idea, or a small win to a conversation that can help.</p><span className="cm-card-link">Read discussions →</span></Link>
      </div></div></section>
      <section className="cm-section cm-section--paper cm-reveal" id="share"><div className="cm-container cm-split"><div><p className="cm-section-label">02 / SHARE WHAT YOU KNOW</p><h2>Code snippets.<br />Hard-won lessons.<br />Small breakthroughs.</h2><p className="cm-section-copy">Publish a quick note, a code example, or a deeper article. Add the context you wish you’d had when you started.</p><Link className="cm-text-link" href="/register">Share your first post <span aria-hidden="true">→</span></Link></div><div className="cm-share-plate"><div className="cm-share-plate-head"><span>COMMUNITY NOTE / EXAMPLE</span><span>ILLUSTRATIVE</span></div><p className="cm-share-title">A tiny pattern that saved me an afternoon</p><pre><code><b>const</b> result = await fetch(url){'\n'}<b>if</b> (!result.ok) {'{'}{'\n'}  <em>throw new Error</em>(`Request failed`){'\n'}{'}'}</code></pre><p className="cm-share-foot">Useful context beats clever code.</p><div className="cm-share-dots" aria-hidden="true" /></div></div></section>
      <section className="cm-section cm-reveal" id="learn"><div className="cm-container cm-learn-layout"><div><p className="cm-section-label">03 / KEEP LEARNING</p><h2>Stay curious.<br />Follow the source.</h2><p className="cm-section-copy">Keep up with engineering, open source, and developer tools through stories from real technical publications.</p><Link className="cm-text-link" href="/learning">Follow a reading path <span aria-hidden="true">→</span></Link></div><div className="cm-source-list"><div><span>01</span><p><b>Read the original</b><small>Stories link back to their publishers.</small></p><span aria-hidden="true">↗</span></div><div><span>02</span><p><b>Bring it to the community</b><small>Start a discussion about what you’ve read.</small></p><span aria-hidden="true">↗</span></div><div><span>03</span><p><b>Save what you want to revisit</b><small>Build a reading habit around your interests.</small></p><span aria-hidden="true">↗</span></div></div></div></section>
      <section className="cm-section cm-build-section cm-reveal" id="build"><div className="cm-container"><p className="cm-section-label">04 / BUILD TOGETHER</p><div className="cm-build-panel"><div className="cm-build-copy"><span className="cm-kicker">WORK IN PROGRESS WELCOME</span><h2>Projects are better<br />with a little company.</h2><p>Start with an idea, share what you’ve built so far, and bring other developers into the team. Add active Commun members to a project by username.</p><Link href="/projects#new-project" className="cm-button cm-button--light">Start a project <span aria-hidden="true">→</span></Link></div><div className="cm-build-art" aria-hidden="true"><div className="cm-orbit cm-orbit--one" /><div className="cm-orbit cm-orbit--two" /><span className="cm-node cm-node--one">&lt;/&gt;</span><span className="cm-node cm-node--two">↗</span><span className="cm-node cm-node--three">+</span><span className="cm-node cm-node--four">✳</span><div className="cm-center-mark"><Wordmark size="sm" /></div></div></div></div></section>
      <section className="cm-final-cta cm-reveal"><div className="cm-container"><p className="cm-section-label">A GOOD PLACE TO START</p><h2>Bring the thing you’re<br />figuring out.</h2><p>You don’t need a finished portfolio or a perfect answer. Show up curious, and make the next thing together.</p><div><Link href="/register" className="cm-button cm-button--dark">Join Commun</Link><Link href="/explore" className="cm-button cm-button--line">See what people are sharing</Link></div></div></section>
      <div className="cm-container"><Footer /></div>
    </main><div className="cm-rule" /><div className="cm-rail cm-rail--right" aria-hidden="true" />
  </div></div>
}

export function CommunAbout() {
  return <div className="commun-site"><div className="cm-frame"><div className="cm-rail cm-rail--left" aria-hidden="true" /><div className="cm-rule" /><div className="cm-section-rail"><Link href="/#people">Community</Link><Link href="/#share">Sharing</Link><Link href="/#learn">Learning</Link></div><div className="cm-rule" /><main className="cm-main"><div className="cm-container"><Header /></div><section className="cm-about-hero cm-container"><p className="cm-eyebrow"><span /> About Commun.dev</p><h1>Better together,<br />from the first line.</h1><p>Commun.dev is a place for developers to share what they’re learning, find useful conversations, and build relationships around the work.</p><Link className="cm-button cm-button--dark" href="/register">Join the community</Link></section><section className="cm-section"><div className="cm-container cm-about-grid"><article><span>01 / SHARE</span><h2>Make knowledge easier to find.</h2><p>Post an explanation, a code sample, a question, or a project update that could help the next person.</p></article><article><span>02 / CONNECT</span><h2>Meet through the work.</h2><p>Start with shared interests and genuine conversations. Let collaboration grow from there.</p></article><article><span>03 / GROW</span><h2>Learn in the open.</h2><p>Follow technical writing, discuss what you read, and keep a record of what you discover.</p></article></div></section><div className="cm-container"><Footer /></div></main><div className="cm-rule" /><div className="cm-rail cm-rail--right" /></div></div>
}

export function CommunLegal({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy'
  const title = privacy ? 'Privacy' : 'Terms of use'
  const rows = privacy
    ? [
        ['Account and profile', 'Commun uses account details and profile information to create and operate your developer identity. The final policy must name the data processors and retention periods used by the deployed service.'],
        ['Community content', 'Posts, code snippets, discussions, and profile details may be visible to other people according to the product’s access controls. Do not publish secrets or private credentials.'],
        ['Your choices', 'Account export, correction, and deletion procedures must be confirmed against the live database, file storage, backups, and support process before this policy is approved.'],
        ['Contact', 'The legal contact, operating entity, applicable regions, and privacy request address still need to be supplied by the service owner.'],
      ]
    : [
        ['Accounts', 'Keep account credentials secure and provide accurate account information. Final eligibility, account suspension, and recovery terms require owner and legal review.'],
        ['Community content', 'You remain responsible for content you publish and for having permission to share code, images, and other material. The final terms must define license and moderation rules.'],
        ['Service availability', 'The service and integrations may change as the product develops. Support commitments, service levels, and limits have not been approved.'],
        ['Plans and contact', 'No paid plan terms are being offered here. The operating entity, notice address, governing law, and dispute process must be approved before these terms are published.'],
      ]
  return <div className="commun-site"><div className="cm-frame"><div className="cm-rail cm-rail--left" aria-hidden="true" /><div className="cm-rule" /><div className="cm-section-rail"><Link href="/about">About Commun</Link><Link href="/explore">Explore</Link></div><div className="cm-rule" /><main className="cm-main"><div className="cm-container"><Header /></div><section className="cm-about-hero cm-container"><p className="cm-eyebrow"><span /> COMMUN.DEV / LEGAL DRAFT</p><h1>{title}</h1><p>This is an editable working draft. It is not an approved policy and needs review against the deployed service before publication.</p></section><section className="cm-section"><div className="cm-container cm-legal-list">{rows.map(([heading, body], index) => <article key={heading}><span>0{index + 1} / DRAFT</span><div><h2>{heading}</h2><p>{body}</p></div></article>)}</div></section><div className="cm-container"><Footer /></div></main><div className="cm-rule" /><div className="cm-rail cm-rail--right" /></div></div>
}

const learningPaths = [
  { title: 'Build for the web', note: 'Interfaces, JavaScript, and backend systems.', categories: ['Web Development', 'JavaScript and TypeScript', 'Frontend Engineering', 'Backend Engineering'] },
  { title: 'Understand the stack', note: 'Cloud platforms, databases, and reliable operations.', categories: ['Cloud Computing', 'Databases', 'DevOps and Platform Engineering', 'System Design'] },
  { title: 'Explore open source', note: 'Projects, tools, and the people improving them.', categories: ['Open Source', 'Developer Tools', 'Programming Languages'] },
]

export function CommunLearning({
  items,
  lastSynchronizedAt,
  sources = [],
}: {
  items: NewsItem[]
  lastSynchronizedAt: string | null
  sources?: NewsSourceStatus[]
}) {
  const checkedAt = lastSynchronizedAt
    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(lastSynchronizedAt)) + ' UTC'
    : 'Waiting for a source response'

  const sourceStatusText = (source: NewsSourceStatus) => {
    if (!source.configured) return 'Optional integration · token required'
    if (source.error) return 'Temporarily unavailable'
    if (source.queried) return source.fetched + ' items received'
    return 'Publisher cache · available'
  }

  const refreshLabel = (seconds: number) => {
    if (seconds >= 3600) return Math.round(seconds / 3600) + 'h'
    return Math.round(seconds / 60) + 'm'
  }

  return (
    <div className="commun-site">
      <div className="cm-frame">
        <div className="cm-rail cm-rail--left" aria-hidden="true" />
        <div className="cm-rule" />
        <nav className="cm-section-rail" aria-label="Learning sections">
          <a href="#paths">Reading paths</a>
          <a href="#sources">Sources</a>
        </nav>
        <div className="cm-rule" />
        <main className="cm-main">
          <div className="cm-container"><Header /></div>
          <section className="cm-about-hero cm-container">
            <p className="cm-eyebrow"><span /> LEARN / READ / DISCUSS</p>
            <h1>Learn from the<br />work in motion.</h1>
            <p>Follow public engineering stories from developer publishers, then bring the ideas back to Commun for discussion.</p>
            <div className="cm-learning-meta">
              <span>EXTERNAL FEEDS / CACHED</span>
              <span>Checked {checkedAt}</span>
            </div>
          </section>

          <section className="cm-section" id="paths">
            <div className="cm-container">
              <div className="cm-section-heading cm-learning-heading">
                <div>
                  <p className="cm-section-label">A FEW PLACES TO BEGIN</p>
                  <h2>Pick a thread.<br />Follow your curiosity.</h2>
                </div>
                <p>These are reading paths, not scored courses. Each story links to its original publisher; Commun keeps the source visible and does not claim authorship.</p>
              </div>
              <div className="cm-learning-paths">
                {learningPaths.map((path, index) => {
                  const stories = items.filter((item) => path.categories.includes(item.category)).slice(0, 4)
                  return (
                    <article className="cm-learning-path" key={path.title}>
                      <header>
                        <span>0{index + 1} / READING PATH</span>
                        <span>{stories.length} {stories.length === 1 ? 'story' : 'stories'}</span>
                      </header>
                      <h3>{path.title}</h3>
                      <p>{path.note}</p>
                      {stories.length ? (
                        <ul>
                          {stories.map((item) => (
                            <li key={item.canonicalUrl}>
                              <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer nofollow">
                                <span>{item.sourceName} · {item.category}</span>
                                <b>{item.title}</b>
                                <small>{item.summary || 'Open the original story.'}</small>
                              </a>
                              <Link href={'/discussions/new?title=' + encodeURIComponent('Thoughts on: ' + item.title) + '&content=' + encodeURIComponent('What did you learn from this story?\n\nSource: ' + item.canonicalUrl)}>
                                Discuss →
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="cm-learning-empty">No current stories in this path. Try the full developer news feed.</div>
                      )}
                    </article>
                  )
                })}
              </div>
            </div>
          </section>

          <section className="cm-section cm-section--paper" id="sources">
            <div className="cm-container cm-learn-layout">
              <div>
                <p className="cm-section-label">WHERE THESE STORIES COME FROM</p>
                <h2>Keep the source<br />in the conversation.</h2>
                <p className="cm-section-copy">Commun combines public article and discussion metadata from developer publishers. Story links open the publisher&apos;s original page; external content remains read-only.</p>
                <Link className="cm-text-link" href="/news">Browse all developer news <span aria-hidden="true">→</span></Link>
              </div>
              <div className="cm-source-list">
                {sources.map((source) => (
                  <div key={source.id}>
                    <span>{source.id.toUpperCase()}</span>
                    <p>
                      <b>{source.label}</b>
                      <small>{sourceStatusText(source)}</small>
                      <small>{source.protocol} · refresh window {refreshLabel(source.refreshEverySeconds)}</small>
                    </p>
                    <span>{source.configured ? (source.error ? 'PAUSED' : 'FEED') : 'OPTIONAL'}</span>
                  </div>
                ))}
                {sources.length === 0 && (
                  <div><span>—</span><p><b>Sources not available</b><small>Source status could not be loaded.</small></p><span>—</span></div>
                )}
              </div>
            </div>
          </section>

          <section className="cm-final-cta">
            <div className="cm-container">
              <p className="cm-section-label">LEARN IN THE OPEN</p>
              <h2>Read something useful?<br />Bring it to the room.</h2>
              <p>Share the link, ask a question, or explain what you tried after reading it.</p>
              <div>
                <Link className="cm-button cm-button--dark" href="/register">Join the conversation</Link>
                <Link className="cm-button cm-button--line" href="/explore">Explore Commun</Link>
              </div>
            </div>
          </section>
          <div className="cm-container"><Footer /></div>
        </main>
        <div className="cm-rule" />
        <div className="cm-rail cm-rail--right" aria-hidden="true" />
      </div>
    </div>
  )
}

export function CommunNotFound() {
  return <div className="commun-site"><main className="cm-not-found"><Link href="/" aria-label="Commun.dev home"><Wordmark size="lg" /></Link><p className="cm-section-label">404 / PAGE NOT FOUND</p><h1>Looks like this page<br />lost its way.</h1><p>The link may have moved, or the address may not exist.</p><Link className="cm-button cm-button--dark" href="/">Back to Home</Link></main></div>
}
