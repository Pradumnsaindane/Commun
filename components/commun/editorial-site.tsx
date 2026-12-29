'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import Image from 'next/image'
import { ArrowUpRight, BookOpen, Code2, FolderKanban, MessageSquare, Search, UsersRound, type LucideIcon } from 'lucide-react'
import { SocialComposer } from '@/components/publishing/social-composer'
import { CreateProjectForm } from '@/components/projects/project-forms'
import { Wordmark } from '@/components/social/wordmark'

const sections = [
  ['work', 'How it works'], ['features', 'Share & discover'], ['integrations', 'Build together'],
  ['capabilities', 'Learn in public'], ['insights', 'Projects'], ['pricing', 'Start here'],
  ['testimonials', 'Principles'], ['faq', 'Questions'], ['community', 'Community'],
] as const

const tabs = ['Community Feed', 'Code Snippets', 'Projects', 'Learning'] as const
const demoCode = [
  `# community post · draft\ntopic: developer tools\ntitle: What are you building this week?\n\nI’m exploring a small idea and would love\nto hear how other people approach it.\n\nstatus: ready to share`,
  `// small example · helper.ts\nexport function groupBy<T>(\n  items: T[],\n  keyOf: (item: T) => string\n) {\n  return items.reduce<Record<string, T[]>>(\n    (groups, item) => {\n      const key = keyOf(item)\n      groups[key] ??= []\n      groups[key].push(item)\n      return groups\n    },\n    {}\n  )\n}`,
  `# project · in progress\nname: Tiny Search\nsummary: A fast, friendly search tool\n\nteam:\n  members: invite by username\n\nnext_step: share a first prototype`,
  `# learning path · web development\n01  Refresh the fundamentals\n02  Build a small interface\n03  Share what you learned\n\nresources: curated links\nprogress: saved on your profile`,
]
const steps = [
  { name: 'Share', description: 'Post a question, a useful code sample, or a small win. Add enough context so another developer can join the conversation.', code: 'post = { topic: "web", status: "draft" }' },
  { name: 'Connect', description: 'Find people through the work they share. Follow their updates and start with a thoughtful comment.', code: 'conversation.reply("Here is what worked for me…")' },
  { name: 'Build', description: 'Turn an idea into a project page, then invite Commun members by username to work on it together.', code: 'project.invite("username")' },
  { name: 'Learn', description: 'Explore developer learning paths and keep useful resources close to the projects you are working on.', code: 'learningPath.save("web-development")' },
]
const faqs = [
  ['What is Commun.dev?', 'Commun.dev is a place for developers to share what they are learning, find useful conversations, and build projects with other people.'],
  ['Can I share code and projects?', 'Yes. You can publish posts and code snippets, create a project page, and share progress with the community.'],
  ['How do I create a team?', 'Create a project, then invite active Commun members by username from its team panel.'],
  ['Can I ask questions and get feedback?', 'Post a question or join a discussion. Add the language, framework, or context that will help people give a useful answer.'],
  ['What is in the Learning area?', 'It organizes developer topics and learning resources. Some resources link to external sites.'],
  ['Should I post private keys or credentials?', 'No. Treat public community posts and code samples as visible to other members. Remove secrets and personal data before sharing.'],
]
const quotes = [
  { quote: 'Share the part you have figured out. Someone else may be stuck exactly where you were yesterday.', name: 'Make room to share', role: 'A Commun.dev principle' },
  { quote: 'A project does not need to be finished before other people can help make it better.', name: 'Build in the open', role: 'A Commun.dev principle' },
  { quote: 'Learning is easier when the notes, questions, and people are close to the work.', name: 'Learn out loud', role: 'A Commun.dev principle' },
]
const metrics = [
  ['01', 'Share a question or idea'], ['02', 'Show a code example'], ['03', 'Start a project team'], ['04', 'Save a learning path'],
]


const insightSets = {
  Posts: [40, 57, 48, 74, 61, 88, 72, 93, 81, 100, 68, 86],
  Projects: [72, 68, 76, 58, 63, 50, 59, 43, 49, 38, 44, 34],
  Learning: [30, 42, 37, 54, 50, 67, 60, 75, 59, 82, 71, 64],
} as const

type WorkbenchFeature = {
  id: string
  number: string
  title: string
  description: string
  icon: LucideIcon
}

const workbenchFeatures: WorkbenchFeature[] = [
  {
    id: 'posts',
    number: '01 / posts',
    title: 'Share what you are making',
    description: 'Publish a question, a short update, or a lesson learned. Keep the context with the work so people can follow along.',
    icon: MessageSquare,
  },
  {
    id: 'snippets',
    number: '02 / snippets',
    title: 'Bring your code',
    description: 'Share a focused code sample with the explanation around it. Keep examples readable and remove private credentials.',
    icon: Code2,
  },
  {
    id: 'projects',
    number: '03 / projects',
    title: 'Create a project team',
    description: 'Give an idea a home, describe the next step, and invite Commun members by username.',
    icon: FolderKanban,
  },
  {
    id: 'community',
    number: '04 / community',
    title: 'Find your people',
    description: 'Explore developers, discussions, and projects by topic to find collaborators with shared interests.',
    icon: UsersRound,
  },
  {
    id: 'learning',
    number: '05 / learning',
    title: 'Learn in public',
    description: 'Explore curated developer topics and keep useful learning resources close to the things you build.',
    icon: BookOpen,
  },
]

const workbenchExamples = [
  {
    file: 'share-post.ts',
    language: 'TYPESCRIPT',
    code: 'import { createSocialPost } from "@/features/posts/api"\n\nawait createSocialPost({\n  type: "POST",\n  title: "What are you building this week?",\n  body: "Share a question, a short update, or a lesson learned.",\n})',
  },
  {
    file: 'share-snippet.ts',
    language: 'TYPESCRIPT',
    code: 'import { createSocialPost } from "@/features/posts/api"\n\nconst snippet = [\n  "export async function retry<T>(",\n  "  operation: () => Promise<T>,",\n  "  attempts = 3,",\n  "): Promise<T> {",\n  "  for (let count = 0; count < attempts; count += 1) {",\n  "    try { return await operation() }",\n  "    catch (error) { if (count === attempts - 1) throw error }",\n  "  }",\n  "  throw new Error(`Retry limit reached`)",\n  "}",\n].join("\\n")\n\nawait createSocialPost({\n  type: "SNIPPET",\n  title: "A small retry helper",\n  language: "typescript",\n  body: snippet,\n})',
  },
  {
    file: 'create-project.ts',
    language: 'TYPESCRIPT',
    code: 'const response = await fetch("/api/projects", {\n  method: "POST",\n  headers: { "content-type": "application/json" },\n  body: JSON.stringify({\n    title: "Tiny Search",\n    summary: "A fast, friendly search tool",\n    description: "A small project built in the open.",\n    visibility: "PUBLIC",\n    status: "BUILDING",\n  }),\n})\n\nif (!response.ok) {\n  throw new Error("Project could not be created.")\n}\n\nconst { project } = await response.json()',
  },
  {
    file: 'find-developers.ts',
    language: 'TYPESCRIPT',
    code: 'import { searchCommun } from "@/features/search/api"\n\nconst results = await searchCommun({\n  q: "backend",\n  type: "developers",\n  page: 1,\n  limit: 12,\n})\n\nconst developers = results.developers.items',
  },
  {
    file: 'learning-feed.ts',
    language: 'TYPESCRIPT',
    code: 'const response = await fetch("/api/v1/news?limit=8")\n\nif (!response.ok) {\n  throw new Error("Could not load the learning feed.")\n}\n\nconst { items, lastSynchronizedAt } = await response.json()\n\nfor (const article of items) {\n  console.log(article.title, article.source)\n}',
  },
]

const toolMarks = [
  { name: 'GitHub', src: '/brand-marks/github.svg', use: 'Code & open source' },
  { name: 'Slack', src: '/brand-marks/slack.svg', use: 'Team conversations' },
  { name: 'Discord', src: '/brand-marks/discord.svg', use: 'Community spaces' },
  { name: 'Figma', src: '/brand-marks/figma.svg', use: 'Interface design' },
  { name: 'Notion', src: '/brand-marks/notion.svg', use: 'Notes & knowledge' },
  { name: 'Google', src: '/brand-marks/google.svg', use: 'Docs & productivity' },
  { name: 'Microsoft', src: '/brand-marks/microsoft.svg', use: 'Developer workflows' },
  { name: 'YouTube', src: '/brand-marks/youtube.svg', use: 'Video learning' },
  { name: 'LinkedIn', src: '/brand-marks/linkedin.svg', use: 'Professional connections' },
  { name: 'X', src: '/brand-marks/x.svg', use: 'Developer conversations' },
  { name: 'Instagram', src: '/brand-marks/instagram.svg', use: 'Creative sharing' },
  { name: 'Facebook', src: '/brand-marks/facebook.svg', use: 'Communities' },
] as const

function HeroProductScene() {
  return (
    <div className="af-product-scene" role="img" aria-label="Illustrative Commun workspace with a developer discussion, code example and project preview">
      <div className="af-product-scene-grid" aria-hidden="true" />
      <div className="af-product-window">
        <div className="af-product-windowbar">
          <div className="af-window-dots"><i /><i /><i /></div>
          <span>COMMUN.DEV / WORKSPACE</span>
          <small>ILLUSTRATIVE PREVIEW</small>
        </div>
        <div className="af-product-workspace">
          <aside className="af-product-sidebar">
            <span className="af-product-monogram">C</span>
            <b>COMMUN</b>
            <span className="af-product-sidebar-label">WORKSPACE</span>
            <span className="af-product-nav-item is-current">◫ &nbsp; Overview</span>
            <span className="af-product-nav-item">⌘ &nbsp; Discussions</span>
            <span className="af-product-nav-item">▣ &nbsp; Projects</span>
            <span className="af-product-nav-item">⌁ &nbsp; Learning</span>
            <span className="af-product-sidebar-label af-product-sidebar-label--bottom">YOUR SPACE</span>
            <span className="af-product-nav-item">◎ &nbsp; Profile</span>
          </aside>
          <div className="af-product-main">
            <div className="af-product-welcome">
              <div>
                <span>YOUR COMMUNITY / 001</span>
                <h3>Make room for<br />the next idea.</h3>
              </div>
              <span className="af-product-status">OPEN SPACE</span>
            </div>
            <div className="af-product-content-grid">
              <article className="af-product-discussion">
                <div className="af-product-card-top"><span>DISCUSSION / FEED</span><b>01</b></div>
                <h4>What are you building this week?</h4>
                <p>Share a question, sketch or first working version.</p>
                <div className="af-product-reply"><span>↳ Add to the conversation</span><b>↗</b></div>
              </article>
              <article className="af-product-code">
                <div className="af-product-card-top"><span>CODE SNIPPET</span><b>TS</b></div>
                <pre><code>{'export async function search(query) {\n  return items.filter(Boolean)\n}'}</code></pre>
                <span className="af-product-code-foot">TYPESCRIPT / SHARED EXAMPLE</span>
              </article>
            </div>
            <div className="af-product-project">
              <div>
                <span>PROJECT / IN PROGRESS</span>
                <strong>Tiny Search</strong>
                <small>Share the next step with your team.</small>
              </div>
              <span className="af-product-project-link">OPEN PROJECT ↗</span>
            </div>
          </div>
        </div>
        <div className="af-product-window-foot"><span>COMMUNITY / CODE / PROJECTS / LEARNING</span><span>DEMO CONTENT · NOT LIVE DATA</span></div>
      </div>
      <div className="af-product-float af-product-float--github" data-float><Image src="/brand-marks/github.svg" alt="" width={21} height={21} /><span>GitHub</span><small>Code</small></div>
      <div className="af-product-float af-product-float--slack" data-float><Image src="/brand-marks/slack.svg" alt="" width={21} height={21} /><span>Slack</span><small>Chat</small></div>
      <div className="af-product-float af-product-float--figma" data-float><Image src="/brand-marks/figma.svg" alt="" width={21} height={21} /><span>Figma</span><small>Design</small></div>
      <div className="af-product-float af-product-float--notion" data-float><Image src="/brand-marks/notion.svg" alt="" width={21} height={21} /><span>Notion</span><small>Notes</small></div>
    </div>
  )
}

function ButtonLink({ href, children, variant = 'dark', external = false }: { href: string; children: ReactNode; variant?: 'dark' | 'line' | 'light'; external?: boolean }) {
  return <Link href={href} className={`af-button af-button--${variant}`} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>{children}</Link>
}

function SectionHeading({ title, description, align = 'left' }: { title: string; description?: string; align?: 'left' | 'center' }) {
  return <div className={`af-section-head af-section-head--${align}`}><h2>{title}</h2>{description && <p>{description}</p>}</div>
}

export function Header({ onNavigate }: { onNavigate?: () => void }) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); buttonRef.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  const close = () => { setOpen(false); onNavigate?.() }
  return <header className="af-header" id="top">
    <Link href="/" className="af-brand" aria-label="Commun.dev home" onClick={close}><Wordmark size="md" /></Link>
    <nav id="mobile-nav" aria-label="Main navigation" className={`af-topnav${open ? ' is-open' : ''}`}>
      <Link href="/#features" onClick={close}>Features</Link>
      <Link href="/about" onClick={close}>About us</Link>
      <Link href="/blog" onClick={close}>Blog</Link>
      <Link href="/#community" onClick={close}>Community</Link>
      <div className="af-mobile-downloads"><Link href="/explore" onClick={close}>Explore developers</Link><Link href="/projects" onClick={close}>Browse projects</Link><Link href="/learning" onClick={close}>Learning</Link></div>
    </nav>
    <div className="af-header-actions"><ButtonLink href="/explore" variant="line">Explore</ButtonLink><ButtonLink href="/register">Join Commun</ButtonLink><Link className="af-login-link" href="/login" onClick={close}>Log in</Link></div>
    <button ref={buttonRef} type="button" className="af-menu-button" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setOpen(value => !value)}><span /><span /></button>
  </header>
}

export function Footer() {
  return <footer className="af-footer" id="footer">
    <div className="af-footer-main"><div className="af-footer-intro"><Link href="/" className="af-brand af-brand--footer"><Wordmark size="md" /></Link><p>A place for developers to share code, find collaborators, and learn together.</p></div>
      <div className="af-footer-col"><h2>Quick links</h2><Link href="/about">About us</Link><Link href="/#features">What you can do</Link><Link href="/projects">Projects</Link><Link href="/#work">How it works</Link></div>
      <div className="af-footer-col"><h2>Resources</h2><Link href="/learning">Learning</Link><Link href="/news">Developer news</Link><Link href="/discussions">Discussions</Link><Link href="/blog">Blog</Link></div>
      <div className="af-footer-col"><h2>Community</h2><Link href="/explore">Explore developers</Link><Link href="/projects">Build a project</Link><Link href="/discussions">Join a discussion</Link><Link href="/register">Create your profile</Link></div>
      <div className="af-footer-col"><h2>Legal</h2><Link href="/privacy">Privacy · draft</Link><Link href="/terms">Terms · draft</Link></div></div>
    <div className="af-wordmark" aria-hidden="true">COMMUN<span>.DEV</span></div><div className="af-footer-bottom"><span>© {new Date().getFullYear()} Commun.dev</span><span>Make something. Learn out loud.</span><a href="#top">Back to top</a></div>
  </footer>
}

function SectionRail({ active }: { active: string }) {
  return <nav className="af-section-rail" aria-label="Page sections">{sections.map(([id, label]) => <a key={id} className={active === id ? 'is-active' : ''} href={`#${id}`} aria-current={active === id ? 'location' : undefined}><span className="af-rail-dot" />{label}</a>)}</nav>
}

function ProductPreview() {
  const [active, setActive] = useState(0)
  const [file, setFile] = useState('discussion.md')
  const [instructions, setInstructions] = useState(demoCode[active])
  const files = ['discussion.md', 'helper.ts', 'project.yml', 'learning.md']
  const selectTab = (index: number) => { setActive(index); setInstructions(demoCode[index]); setFile(files[index]) }
  const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') selectTab((active + 1) % tabs.length)
    if (event.key === 'ArrowLeft') selectTab((active + tabs.length - 1) % tabs.length)
  }
  return <section className="af-preview-section" id="preview">
    <div className="af-container"><div className="af-preview-heading"><div><span className="af-kicker">Inside Commun.dev</span><h2>Share what you know.<br />Build what’s next.</h2></div><p>Explore a hands-on preview of posts, code snippets, projects, and learning. Nothing here is published or saved.</p></div>
      <div className="af-preview" aria-label="Interactive Commun.dev product preview">
        <div className="af-preview-top"><span>commun.dev / community</span><span className="af-preview-tag">Demo surface</span></div>
        <div className="af-tabs" role="tablist" aria-label="Product preview" onKeyDown={handleKeys}>{tabs.map((tab, index) => <button type="button" role="tab" id={`preview-tab-${index}`} aria-selected={active === index} aria-controls="preview-panel" tabIndex={active === index ? 0 : -1} key={tab} onClick={() => selectTab(index)}>{tab}</button>)}</div>
        <div className="af-product" id="preview-panel" role="tabpanel" aria-labelledby={`preview-tab-${active}`}>
          <aside className="af-filetree"><p>COMMUNITY</p>{['posts', 'code', 'projects', 'learning'].map((folder, index) => <div key={folder} className="af-tree-folder"><span>{index === active ? '⌄' : '›'} {folder}</span>{index === active && <button type="button" className="selected" onClick={() => selectTab(index)}>◧ {files[index]}</button>}</div>)}<button type="button" className="af-tree-file" onClick={() => selectTab(active)} aria-label={`Open ${files[active]}`}>▤ {file}</button></aside>
          <div className="af-editor"><div className="af-editor-title"><span>{file}</span><span>{active === 1 ? 'TypeScript' : active === 2 ? 'YAML' : 'Markdown'} · sample</span></div><label className="af-sr-only" htmlFor="demo-code">Editable Commun.dev demonstration content</label><textarea id="demo-code" spellCheck={false} value={instructions} onChange={event => setInstructions(event.target.value)} aria-describedby="demo-code-note" /><div className="af-editor-foot" id="demo-code-note"><span>Local preview</span><span>Edits stay in this browser session</span></div></div>
          <aside className="af-output"><p className="af-output-title">{active === 0 ? 'POST PREVIEW' : active === 1 ? 'CODE DETAILS' : active === 2 ? 'PROJECT TEAM' : 'LEARNING PATH'}</p>{active === 0 ? <><span className="af-state-label">Draft post</span><p className="af-output-line">→ Topic: developer tools</p><p className="af-output-line">→ Visibility: community</p><p className="af-output-line">→ Ready for your review</p></> : active === 1 ? <dl className="af-config-list"><dt>File</dt><dd>helper.ts · sample</dd><dt>Language</dt><dd>TypeScript</dd><dt>Context</dt><dd>Small reusable example</dd><dt>Status</dt><dd>Preview only</dd></dl> : active === 2 ? <dl className="af-config-list"><dt>Project</dt><dd>Tiny Search</dd><dt>Team</dt><dd>Invite by username</dd><dt>Next step</dt><dd>Share a prototype</dd><dt>Status</dt><dd>Illustrative</dd></dl> : <ul className="af-audit-list"><li><b>01</b> Refresh the fundamentals</li><li><b>02</b> Build a small interface</li><li><b>03</b> Share what you learned</li></ul>}<p className="af-demo-note">Illustrative content. Not connected to live workspace data.</p></aside>
        </div><div className="af-preview-caption"><span>FIG. 01 / COMMUNITY STUDY</span><span>Interactive prototype · changes stay in this browser</span></div>
      </div>
      <div className="af-demo-callout"><span>PRODUCT PREVIEW</span><p>These screens are demonstrations. Posts, code, projects, and learning selections in this preview are not connected to a user account.</p></div>
      <div className="af-metrics">{metrics.map(([value, label]) => <div className="af-metric" key={label}><strong>{value}</strong><span>{label}</span><small>Ways to take part</small></div>)}</div>
    </div>
  </section>
}

function MiniBars({ variant = 2 }: { variant?: number }) {
  const items = variant === 1 ? [30, 52, 41, 68, 74, 54, 91, 62] : [46, 75, 54, 83, 68, 94, 61, 78]
  return <div className="af-mini-bars" role="img" aria-label="Illustrative chart showing sample community activity"><div className="af-mini-grid"><i /><i /><i /></div>{items.map((value, index) => <span key={index} style={{ height: `${value}%` }} />)}</div>
}

function HowItWorks() {
  const [active, setActive] = useState(0)
  return <section className="af-section af-how" id="work"><div className="af-container"><SectionHeading title="From first idea to shared project" description="A simple way to move from something you are learning to something you can build with other people." /><div className="af-work-layout"><div className="af-step-list" role="tablist" aria-label="Ways to take part in Commun.dev">{steps.map((step, index) => <button key={step.name} type="button" role="tab" aria-selected={active === index} aria-controls="step-panel" onClick={() => setActive(index)}><span>0{index + 1}</span><b>{step.name}</b><span className="af-step-caret">↗</span></button>)}</div><div className="af-step-panel" role="tabpanel" id="step-panel"><div className="af-step-art" aria-hidden="true"><span className={`af-step-orbit step-${active}`}><i /><i /><i /><b>{String(active + 1).padStart(2, '0')}</b></span><span className="af-measure af-measure-a">COMMUNITY / {steps[active].name.toUpperCase()}</span><span className="af-measure af-measure-b">YOUR NEXT BUILD</span></div><p>{steps[active].description}</p><pre><code>{steps[active].code}</code></pre></div></div></div></section>
}

function Features() {
  const [activeFeature, setActiveFeature] = useState(1)
  const [code, setCode] = useState<string>(workbenchExamples[1].code)
  const [copied, setCopied] = useState(false)
  const [actionOpen, setActionOpen] = useState(false)
  const [learningTrack, setLearningTrack] = useState('Backend')

  const feature = workbenchFeatures[activeFeature]
  const example = workbenchExamples[activeFeature]
  const lineCount = code.split('\n').length

  function selectFeature(index: number) {
    setActiveFeature(index)
    setCode(workbenchExamples[index].code)
    setCopied(false)
    setActionOpen(false)
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  function resetCode() {
    setCode(workbenchExamples[activeFeature].code)
    setCopied(false)
  }

  return (
    <section className="af-section af-features" id="features">
      <div className="af-features-gridwash" aria-hidden="true" />
      <div className="af-container">
        <div className="af-features-intro">
          <div>
            <span className="af-kicker">COMMUN.DEV / THE COMMUNITY WORKSPACE</span>
            <h2>Good work gets better<br /><em>when it is shared.</em></h2>
          </div>
          <p>
            Five practical ways to move from a rough idea to useful work with other developers.
            Choose a workflow and explore the real tools behind it.
          </p>
        </div>

        <div className="af-workbench">
          <aside className="af-workbench-rail" aria-label="Community workspace features">
            <div className="af-workbench-rail-head">
              <span className="af-workbench-brandmark">C</span>
              <div><b>COMMUN</b><small>WORKSPACE / 01</small></div>
            </div>
            <p className="af-workbench-rail-label">YOUR WORKFLOWS</p>
            <div className="af-workbench-feature-list" role="tablist" aria-label="Choose a Commun workflow" aria-orientation="vertical">
              {workbenchFeatures.map((item, index) => {
                const Icon = item.icon
                const selected = activeFeature === index
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={'workbench-tab-' + item.id}
                    aria-selected={selected}
                    aria-controls="workbench-panel"
                    tabIndex={selected ? 0 : -1}
                    className={'af-workbench-feature' + (selected ? ' is-active' : '')}
                    onClick={() => selectFeature(index)}
                  >
                    <span className="af-workbench-feature-top">
                      <span className="af-workbench-feature-number">{item.number}</span>
                      <Icon aria-hidden="true" />
                    </span>
                    <strong>{item.title}</strong>
                    <span className="af-workbench-feature-description">{item.description}</span>
                  </button>
                )
              })}
            </div>
            <div className="af-workbench-rail-foot">
              <span className="af-status-led" />
              <span>COMMUNITY / OPEN</span>
            </div>
          </aside>

          <div className="af-workbench-app" id="workbench-panel" role="tabpanel" aria-labelledby={'workbench-tab-' + feature.id}>
            <header className="af-workbench-appbar">
              <div className="af-workbench-breadcrumb"><span>commun.dev</span><b>/</b><strong>{feature.id}</strong></div>
              <div className="af-workbench-appbar-status"><span className="af-status-led" /> WORKSPACE READY</div>
            </header>

            <div className="af-workbench-toolbar">
              <div className="af-workbench-file">
                <Code2 aria-hidden="true" />
                <span>{example.file}</span>
                <small>{example.language}</small>
              </div>
              <div className="af-workbench-tools">
                <button type="button" onClick={resetCode} title="Restore the original example"><span aria-hidden="true">↺</span> Reset</button>
                <button type="button" onClick={() => void copyCode()} className="af-workbench-copy" title="Copy code">
                  <span aria-hidden="true">{copied ? '✓' : '⌘'}</span>
                  {copied ? 'Copied' : 'Copy code'}
                </button>
              </div>
            </div>

            <div className="af-workbench-content">
              <div className="af-code-pane">
                <div className="af-code-pane-label">
                  <span>EDITOR / {example.language}</span>
                  <span>{lineCount} LINES</span>
                </div>
                <div className="af-code-input-wrap">
                  <div className="af-code-gutter" aria-hidden="true">
                    {Array.from({ length: Math.max(lineCount, 1) }, (_, index) => <span key={index}>{String(index + 1).padStart(2, '0')}</span>)}
                  </div>
                  <label className="af-sr-only" htmlFor="commun-workbench-code">Editable example code</label>
                  <textarea
                    id="commun-workbench-code"
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    wrap="off"
                    value={code}
                    onChange={(event) => { setCode(event.target.value); setCopied(false) }}
                    aria-describedby="workbench-code-note"
                  />
                </div>
                <div className="af-code-pane-foot" id="workbench-code-note">
                  <span>UTF-8</span><span>TypeScript · editable example</span>
                </div>
              </div>

              <aside className="af-workbench-inspector" aria-label="Live workflow panel">
                <div className="af-workbench-inspector-head">
                  <span>LIVE WORKSPACE</span>
                  <span><i /> READY</span>
                </div>

                {activeFeature === 0 && (
                  <div className="af-workbench-widget">
                    <span className="af-workbench-widget-kicker">COMMUNITY FEED / DRAFT</span>
                    <div className="af-post-preview">
                      <div className="af-post-preview-avatar">Y</div>
                      <div><b>Your profile</b><small>@you · just now</small></div>
                    </div>
                    <h3>What are you building this week?</h3>
                    <p>Share a question, a short update, or a lesson learned. Give people enough context to join in.</p>
                    <div className="af-workbench-widget-meta"><span>POST</span><span>PUBLIC COMMUNITY</span></div>
                    <Link href="/feed" className="af-workbench-widget-link">Open community feed <ArrowUpRight aria-hidden="true" /></Link>
                  </div>
                )}

                {activeFeature === 1 && (
                  <div className="af-workbench-widget">
                    <span className="af-workbench-widget-kicker">SNIPPET / TYPESCRIPT</span>
                    <div className="af-snippet-preview">
                      <div><span /><span /><span /><b>retry.ts</b></div>
                      <pre>{code.split('\n').slice(0, 10).join('\n') || '// Your code preview appears here'}</pre>
                    </div>
                    <div className="af-workbench-stats">
                      <div><strong>{lineCount}</strong><span>LINES</span></div>
                      <div><strong>{code.length}</strong><span>CHARACTERS</span></div>
                    </div>
                    <p className="af-workbench-note">Edit the example, copy it, or open the real publisher to share a snippet with the community.</p>
                  </div>
                )}

                {activeFeature === 2 && (
                  <div className="af-workbench-widget">
                    <span className="af-workbench-widget-kicker">PROJECT / TINY SEARCH</span>
                    <h3 className="af-project-preview-title">A small idea.<br />A shared build.</h3>
                    <div className="af-project-stages">
                      <div className="is-done"><i>✓</i><span>IDEA</span></div><b /><div className="is-current"><i>02</i><span>BUILDING</span></div><b /><div><i>03</i><span>SHIPPED</span></div>
                    </div>
                    <p className="af-workbench-note">Create a project page, add its next step, then invite members by their Commun username.</p>
                    <Link href="/projects" className="af-workbench-widget-link">Browse project spaces <ArrowUpRight aria-hidden="true" /></Link>
                  </div>
                )}

                {activeFeature === 3 && (
                  <div className="af-workbench-widget">
                    <span className="af-workbench-widget-kicker">DISCOVER / SEARCH</span>
                    <h3>Find developers<br />by what they build.</h3>
                    <form action="/search" method="get" className="af-workbench-search">
                      <input type="hidden" name="type" value="developers" />
                      <label className="af-sr-only" htmlFor="workbench-search">Search developers</label>
                      <input id="workbench-search" name="q" type="search" required placeholder="Try “backend” or “DevOps”" />
                      <button type="submit" aria-label="Search developers"><Search aria-hidden="true" /></button>
                    </form>
                    <div className="af-workbench-quicklinks"><Link href="/explore">Explore community ↗</Link><Link href="/discussions">Open discussions ↗</Link></div>
                    <p className="af-workbench-note">Search opens Commun’s live index of developers, articles, discussions and topics.</p>
                  </div>
                )}

                {activeFeature === 4 && (
                  <div className="af-workbench-widget">
                    <span className="af-workbench-widget-kicker">LEARNING / CURATED SIGNAL</span>
                    <h3>Choose a topic<br />to follow further.</h3>
                    <div className="af-learning-tracks" role="group" aria-label="Learning topic">
                      {['Backend', 'DevOps', 'Cloud', 'AI & ML', 'System design'].map((track) => (
                        <button type="button" key={track} onClick={() => setLearningTrack(track)} aria-pressed={learningTrack === track} className={learningTrack === track ? 'is-selected' : ''}>{track}</button>
                      ))}
                    </div>
                    <p className="af-workbench-note">Explore current developer stories, then bring useful ideas back to your projects.</p>
                    <div className="af-workbench-quicklinks">
                      <Link href="/learning">Open learning feed ↗</Link>
                      <Link href={'/search?type=articles&q=' + encodeURIComponent(learningTrack)}>Search {learningTrack} articles ↗</Link>
                    </div>
                  </div>
                )}

                <div className="af-workbench-inspector-foot">
                  <span>COMMUN / {feature.number.split(' / ')[0]}</span>
                  <span>STATE / {lineCount} LINES</span>
                </div>
              </aside>
            </div>

            <footer className="af-workbench-footer">
              <div><span className="af-status-led" /> <span>{activeFeature <= 1 ? 'PUBLISHING WORKFLOW AVAILABLE' : activeFeature === 2 ? 'PROJECT CREATION AVAILABLE' : activeFeature === 3 ? 'LIVE COMMUNITY SEARCH' : 'LEARNING FEED AVAILABLE'}</span></div>
              {activeFeature <= 2 ? (
                <button type="button" onClick={() => setActionOpen((open) => !open)}>
                  {actionOpen ? 'Close workflow' : activeFeature === 2 ? 'Create a project' : activeFeature === 1 ? 'Share a code snippet' : 'Write a post'}
                  <ArrowUpRight aria-hidden="true" />
                </button>
              ) : activeFeature === 3 ? (
                <Link href="/explore">Explore developers <ArrowUpRight aria-hidden="true" /></Link>
              ) : (
                <Link href="/learning">Open learning feed <ArrowUpRight aria-hidden="true" /></Link>
              )}
            </footer>
          </div>
        </div>

        {actionOpen && activeFeature <= 2 && (
          <div className="af-workbench-action" aria-live="polite">
            <div className="af-workbench-action-head">
              <div><span className="af-kicker">REAL COMMUN WORKFLOW</span><h3>{activeFeature === 2 ? 'Create a project space' : activeFeature === 1 ? 'Publish a code snippet' : 'Publish to the community'}</h3></div>
              <button type="button" onClick={() => setActionOpen(false)} aria-label="Close workflow">×</button>
            </div>
            {activeFeature === 2 ? (
              <CreateProjectForm />
            ) : (
              <SocialComposer
                key={activeFeature}
                authorName="your Commun profile"
                initialType={activeFeature === 1 ? 'SNIPPET' : 'POST'}
              />
            )}
          </div>
        )}

        <div className="af-workbench-disclaimer">
          <span>REAL PRODUCT FLOWS / NOT A STATIC DEMO</span>
          <span>Code examples map to the existing Commun API and client helpers. Editing here is local; submit through the publisher or project form to persist changes.</span>
        </div>
      </div>
    </section>
  )
}

function Integrations() {
  const stories = [
    ['01', 'Show your process', 'Bring code snippets, design notes and project updates into the discussion.'],
    ['02', 'Find your people', 'Meet developers through shared interests, useful questions and projects.'],
    ['03', 'Keep learning visible', 'Turn what you discover into notes and resources other developers can use.'],
  ]

  return (
    <section className="af-section af-integrations" id="integrations">
      <div className="af-container">
        <SectionHeading
          title="Your stack is part of your story"
          description="The tools are where you create. Commun is where you share the thinking, questions and progress behind the work."
        />
        <div className="af-tool-ecosystem">
          <div className="af-tool-marquee" aria-hidden="true">
            <div className="af-tool-track">
              {[...toolMarks, ...toolMarks].map((tool, index) => (
                <span className="af-tool-pill" key={tool.name + '-' + index}>
                  <Image src={tool.src} alt="" width={23} height={23} />
                  <b>{tool.name}</b>
                  <small>{tool.use}</small>
                </span>
              ))}
            </div>
          </div>
          <div className="af-ecosystem-grid">
            <div className="af-ecosystem-hub">
              <span className="af-kicker">THE COMMUNITY LAYER</span>
              <strong>COMMUN<span>.DEV</span></strong>
              <p>Share what you learn around the tools and projects you already use.</p>
              <div className="af-ecosystem-tags"><span>CODE</span><i /><span>PEOPLE</span><i /><span>IDEAS</span></div>
            </div>
            <div className="af-ecosystem-stories">
              {stories.map(([number, title, text]) => (
                <article key={number}>
                  <span>{number}</span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                  <b aria-hidden="true">↗</b>
                </article>
              ))}
            </div>
          </div>
          <p className="af-ecosystem-disclaimer">
            Tool marks are trademarks of their respective owners and represent the wider developer ecosystem. They do not indicate live integrations, OAuth connections or automatic data syncing with Commun.dev.
          </p>
        </div>
      </div>
    </section>
  )
}

function useSectionReveal() {
  const sectionRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    if (!('IntersectionObserver' in window)) {
      section.classList.add('is-in-view')
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        section.classList.add('is-in-view')
        observer.disconnect()
      }
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' })

    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return sectionRef
}

function Capabilities() {
  const [active, setActive] = useState(0)
  const sectionRef = useSectionReveal()
  const items = [
    {
      title: 'Find',
      text: 'Explore members and conversations by the topics you care about.',
      type: 'socket',
      detailTitle: 'Start with a shared interest.',
      detail: 'Browse developer profiles, discover conversations, and meet people through the topics and tools you already care about.',
      action: 'Explore developers',
      href: '/explore',
    },
    {
      title: 'Share',
      text: 'Publish code, questions, and progress that other developers can learn from.',
      type: 'branch',
      detailTitle: 'Make what you know useful to someone else.',
      detail: 'Share a question, a focused code sample, or a lesson from your work. A little context can give another developer a useful place to start.',
      action: 'Join and share',
      href: '/register',
    },
    {
      title: 'Build',
      text: 'Invite people into a project and work through the next step together.',
      type: 'stack',
      detailTitle: 'Turn the next step into a shared effort.',
      detail: 'Give an idea a project page, show what needs to happen next, and invite Commun members when another perspective would help.',
      action: 'Browse projects',
      href: '/projects',
    },
  ]
  const selected = items[active]

  return (
    <section ref={sectionRef} className="af-section af-capabilities" id="capabilities">
      <div className="af-container">
        <SectionHeading
          title="Make learning part of the build"
          description="Find useful resources, ask better questions, and share what you discover along the way."
        />
        <div className="af-capability-row" role="group" aria-label="Ways to take part in Commun">
          {items.map((item, index) => (
            <article key={item.title} className={'af-capability' + (active === index ? ' is-active' : '')}>
              <button
                type="button"
                className="af-capability-select"
                aria-pressed={active === index}
                aria-controls="af-capability-detail"
                onClick={() => setActive(index)}
              >
                <span className="af-capability-number">0{index + 1}</span>
                <span className={'af-capability-sketch sketch-' + item.type} aria-hidden="true">
                  <i /><i /><i /><i />
                  <b>{item.type === 'socket' ? '↔' : item.type === 'branch' ? '⌘' : '≋'}</b>
                </span>
                <strong className="af-capability-title">{item.title}</strong>
                <span className="af-capability-description">{item.text}</span>
                <span className="af-capability-prompt">Explore this path <ArrowUpRight aria-hidden="true" /></span>
              </button>
            </article>
          ))}
        </div>

        <div key={selected.title} id="af-capability-detail" className="af-capability-detail" aria-live="polite">
          <div className="af-capability-detail-meta">
            <span>YOUR NEXT STEP</span>
            <span>0{active + 1} / 03</span>
          </div>
          <div className="af-capability-detail-copy">
            <h3>{selected.detailTitle}</h3>
            <p>{selected.detail}</p>
          </div>
          <Link href={selected.href} className="af-capability-detail-link">
            {selected.action} <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}function Insights() {
  const [metric, setMetric] = useState<keyof typeof insightSets>('Posts')
  const [range, setRange] = useState<'7 days' | '30 days' | '90 days'>('7 days')
  const sourcePoints = insightSets[metric]
  const sampleIndexes = range === '7 days' ? [0, 2, 4, 6, 8, 10, 11] : range === '30 days' ? [0, 3, 6, 9, 11] : [0, 2, 4, 6, 8, 10, 11]
  const points = sampleIndexes.map(index => sourcePoints[index])
  const labels = range === '7 days'
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : range === '30 days'
      ? ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5']
      : ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6', 'Week 7']
  const chartPoints = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${8 + index * (484 / (points.length - 1))} ${132 - point}`)
  const path = chartPoints.join(' ')
  return <section className="af-section af-insights" id="insights"><div className="af-container"><SectionHeading title="Keep projects moving in the open" description="Use a project page to share the idea, invite collaborators, and make the next step easier to see." /><div className="af-insights-box"><div className="af-insights-top"><div><span className="af-kicker">Project board preview</span><h3>Small steps, shared progress</h3></div><label className="af-range">Sample window<select value={range} onChange={event => setRange(event.target.value as typeof range)}><option>7 days</option><option>30 days</option><option>90 days</option></select></label></div><div className="af-insights-body"><div className="af-chart"><div className="af-chart-tabs" role="tablist" aria-label="Community preview view">{(Object.keys(insightSets) as (keyof typeof insightSets)[]).map(item => <button type="button" role="tab" aria-selected={metric === item} key={item} onClick={() => setMetric(item)}>{item}</button>)}</div><div className="af-chart-area"><div className="af-chart-y"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><svg viewBox="0 0 500 150" preserveAspectRatio="none" role="img" aria-label={`${metric} illustrative chart, ${range}`}><path className="af-chart-fill" d={`${path} L 492 150 L 8 150 Z`} /><path className="af-chart-line" d={path} />{points.map((point, index) => <circle key={index} cx={8 + index * (484 / (points.length - 1))} cy={132 - point} r="3" />)}</svg></div><div className="af-chart-x">{labels.map(label => <span key={label}>{label}</span>)}</div><div className="af-chart-legend"><span><i />{metric} · sample</span><span><i />Previous period · sample</span></div></div><div className="af-insight-stats">{[['Share', 'Write a post'], ['Invite', 'Bring in a teammate'], ['Learn', 'Save a resource'], ['Build', 'Show your progress']].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong><small>Ways to take part</small></div>)}</div></div><p className="af-insights-disclaimer">Illustrative community preview · this chart is not connected to live activity or member data.</p></div></div></section>
}

function Pricing() {
  const paths = [
    { name: 'Explore', description: 'Find people and conversations around the work you care about.', action: 'Browse the community', href: '/explore', items: ['Read posts and discussions', 'Explore developer profiles', 'Find project ideas'] },
    { name: 'Share', description: 'Make a developer profile and bring your questions, code, and notes.', action: 'Create your profile', href: '/register', items: ['Publish a post', 'Share code examples', 'Save useful resources'] },
    { name: 'Build', description: 'Give an idea a home and invite collaborators as it takes shape.', action: 'Start a project', href: '/projects', items: ['Create a project page', 'Invite by username', 'Share your next step'] },
  ]
  return <section className="af-section af-pricing" id="pricing"><div className="af-container"><SectionHeading title="Start where you are" description="Browse first, share something small, or bring a project you want to build with others." align="center" /><div className="af-plan-grid">{paths.map((path, index) => <article className={`af-plan${index === 1 ? ' af-plan--popular' : ''}`} key={path.name}>{index === 1 && <span className="af-popular">A good first step</span>}<h3>{path.name}</h3><p className="af-plan-description">{path.description}</p><div className="af-plan-price"><strong>{String(index + 1).padStart(2, '0')}</strong><span>way to join in</span></div><Link href={path.href} className="af-plan-action">{path.action}</Link><ul>{path.items.map(item => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul></article>)}</div><p className="af-plan-footnote">Commun.dev does not display paid plans in this preview. Account creation requires the configured identity service.</p></div></section>
}

function Testimonials() {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const swipeStart = useRef<number | null>(null)
  const sectionRef = useSectionReveal()
  const item = quotes[index]
  const paused = hovered || focused

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => {
      setIndex(value => (value + 1) % quotes.length)
    }, 7000)
    return () => window.clearTimeout(timer)
  }, [index, paused])

  const showPrevious = () => setIndex(value => (value + quotes.length - 1) % quotes.length)
  const showNext = () => setIndex(value => (value + 1) % quotes.length)

  const onKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      showNext()
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      showPrevious()
    }
  }

  return (
    <section
      ref={sectionRef}
      className={'af-section af-testimonials' + (paused ? ' is-paused' : '')}
      id="testimonials"
      onKeyDown={onKeys}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setFocused(false)
        }
      }}
      onTouchStart={(event) => {
        swipeStart.current = event.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(event) => {
        const start = swipeStart.current
        const end = event.changedTouches[0]?.clientX
        swipeStart.current = null
        if (start === null || end === undefined || Math.abs(start - end) < 48) return
        if (start > end) showNext()
        else showPrevious()
      }}
      tabIndex={0}
      aria-label="Carousel of Commun.dev community principles. Use the arrow keys or controls to change slides."
    >
      <div className="af-container">
        <SectionHeading
          title="The kind of community we want to build"
          description="These are product principles, not customer testimonials or impact claims."
        />
        <div className="af-quote-wrap">
          <div className="af-quote-index">
            <span className="af-quote-count">0{index + 1} / 0{quotes.length}</span>
            <div className="af-quote-buttons">
              <button type="button" aria-label="Previous principle" onClick={showPrevious}>←</button>
              <button type="button" aria-label="Next principle" onClick={showNext}>→</button>
            </div>
            <div className="af-quote-dots" role="group" aria-label="Choose a community principle">
              {quotes.map((quote, slideIndex) => (
                <button
                  key={quote.name}
                  type="button"
                  aria-label={'Show principle ' + (slideIndex + 1) + ': ' + quote.name}
                  aria-pressed={index === slideIndex}
                  className={index === slideIndex ? 'is-active' : ''}
                  onClick={() => setIndex(slideIndex)}
                />
              ))}
            </div>
            <div className="af-quote-progress" aria-hidden="true"><span key={index} /></div>
            <span className="af-quote-auto-label">{paused ? 'PAUSED' : 'AUTO / 7 SEC'}</span>
          </div>
          <div key={item.name} className="af-quote-content" aria-live={paused ? 'polite' : 'off'} aria-atomic="true">
            <span className="af-quote-mark" aria-hidden="true">“</span>
            <blockquote>{item.quote}</blockquote>
            <div className="af-quote-person">
              <div className="af-portrait-placeholder" aria-hidden="true">C</div>
              <div>
                <b>{item.name}</b>
                <span>{item.role}</span>
                <small>Product principle</small>
              </div>
            </div>
          </div>
        </div>
        <div className="af-proof-row">
          {[
            ['Share', 'Ideas and questions'],
            ['Build', 'Projects in progress'],
            ['Learn', 'Resources and notes'],
            ['Connect', 'People with shared interests'],
          ].map(([label, value]) => (
            <div key={label}>
              <strong>{label}</strong>
              <span>{value}</span>
              <small>A way to take part</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}function FAQ() {
  const [open, setOpen] = useState<number | null>(0)
  return <section className="af-section af-faq" id="faq"><div className="af-container af-faq-layout"><div className="af-faq-intro"><SectionHeading title="Frequently asked questions" description="Can’t find what you’re looking for? Join a discussion and ask the community." /><ButtonLink href="/discussions" variant="line">Browse discussions</ButtonLink></div><div className="af-faq-list">{faqs.map(([question, answer], index) => <article className={`af-faq-item${open === index ? ' is-open' : ''}`} key={question}><h3><button type="button" aria-expanded={open === index} aria-controls={`faq-answer-${index}`} id={`faq-question-${index}`} onClick={() => setOpen(open === index ? null : index)}>{question}<span aria-hidden="true">{open === index ? '−' : '+'}</span></button></h3><div id={`faq-answer-${index}`} role="region" aria-labelledby={`faq-question-${index}`} hidden={open !== index}><p>{answer}</p></div></article>)}</div></div></section>
}

function Community() {
  const items = [
    ['Discussions', 'Ask a question, compare approaches, and share what you have learned.', 'Browse discussions', '/discussions'],
    ['Projects', 'Find an idea to join or create a page for something you want to build.', 'Explore projects', '/projects'],
    ['Learning', 'Follow developer topics and collect resources for your next step.', 'Open learning paths', '/learning'],
  ]
  return <section className="af-community" id="community"><div className="af-container"><div className="af-community-panel"><div className="af-community-pattern" aria-hidden="true"><span>SHARE / LEARN / BUILD / SHARE / LEARN / BUILD / SHARE / LEARN / BUILD / SHARE / LEARN / BUILD</span><span>COMMUN.DEV / MAKE / LEARN / BUILD / COMMUN.DEV / MAKE / LEARN / BUILD</span></div><div className="af-community-copy"><SectionHeading title="Join the Commun.dev community" description="Find a useful conversation, share what you are learning, or invite someone into your next build." /></div><div className="af-community-cards">{items.map(([title, text, action, href], index) => <article key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{text}</p><Link className="af-link-pending" href={href}>{action} ↗</Link></article>)}</div><div className="af-community-counts">{[['01', 'Share your work'], ['02', 'Find a conversation'], ['03', 'Build with a team'], ['04', 'Keep learning']].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span><small>Ways to take part</small></div>)}</div></div></div></section>
}

export function CommunClassicHome() {
  const [active, setActive] = useState('work')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const targets = sections.map(([id]) => root.querySelector<HTMLElement>(`#${id}`)).filter(Boolean) as HTMLElement[]
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible) setActive(visible.target.id)
    }, { rootMargin: '-18% 0px -62% 0px', threshold: [0, .1, .35, .6] })
    targets.forEach(target => observer.observe(target))

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    let disposed = false
    let cleanup: (() => void) | undefined

    void import('gsap').then(async ({ gsap }) => {
      const { ScrollTrigger } = await import('gsap/ScrollTrigger')
      if (disposed || !root.isConnected) return

      gsap.registerPlugin(ScrollTrigger)
      const ctx = gsap.context(() => {
        const progress = root.querySelector<HTMLElement>('.af-site-progress > span')
        if (progress) {
          gsap.to(progress, {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.25 },
          })
        }

        const heroCopy = root.querySelector<HTMLElement>('.af-hero-copy')
        const heroArt = root.querySelector<HTMLElement>('.af-robot-wrap')
        if (heroCopy) {
          gsap.fromTo(heroCopy, { autoAlpha: 0, y: 34 }, {
            autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out',
            scrollTrigger: { trigger: heroCopy, start: 'top 88%', once: true },
          })
        }
        if (heroArt) {
          gsap.fromTo(heroArt, { autoAlpha: 0, y: 48, scale: .94, rotate: -2 }, {
            autoAlpha: 1, y: 0, scale: 1, rotate: 0, duration: 1.15, delay: .12, ease: 'power3.out',
            scrollTrigger: { trigger: heroArt, start: 'top 88%', once: true },
          })
        }

        const floaters = gsap.utils.toArray<HTMLElement>(root.querySelectorAll('[data-float]'))
        floaters.forEach((element, index) => {
          gsap.to(element, {
            y: index % 2 === 0 ? -13 : 11,
            rotate: index % 2 === 0 ? 2 : -2,
            duration: 2.8 + index * .35,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: index * .16,
          })
        })

        const revealTargets = root.querySelectorAll<HTMLElement>('[data-reveal]')
        revealTargets.forEach((element) => {
          gsap.fromTo(element, { autoAlpha: 0, y: 28 }, {
            autoAlpha: 1, y: 0, duration: .72, ease: 'power2.out',
            scrollTrigger: { trigger: element, start: 'top 88%', once: true },
          })
        })

        const features = root.querySelectorAll<HTMLElement>('.af-feature')
        features.forEach((element, index) => {
          gsap.fromTo(element, { autoAlpha: 0, y: 24 }, {
            autoAlpha: 1, y: 0, duration: .65, delay: (index % 3) * .08, ease: 'power2.out',
            scrollTrigger: { trigger: element, start: 'top 90%', once: true },
          })
        })

        const sectionText = root.querySelectorAll<HTMLElement>('.af-section-head h2, .af-section-head p')
        sectionText.forEach((element, index) => {
          gsap.fromTo(element, { autoAlpha: 0, y: 18 }, {
            autoAlpha: 1, y: 0, duration: .64, delay: index % 2 ? .06 : 0, ease: 'power3.out',
            scrollTrigger: { trigger: element, start: 'top 91%', once: true },
          })
        })
      }, root)

      cleanup = () => ctx.revert()
      ScrollTrigger.refresh()
    }).catch(() => {
      // Static content remains visible if the optional motion chunk fails to load.
    })

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return <div ref={rootRef} className="commun-classic af-site">
    <div className="af-site-progress" aria-hidden="true"><span /></div>
    <div className="af-frame">
      <div className="af-rail af-rail--left" aria-hidden="true" />
      <div className="af-frame-rule" />
      <SectionRail active={active} />
      <div className="af-frame-rule" />
      <main className="af-main">
        <div className="af-container"><Header /></div>
        <section className="af-hero" id="top">
          <div className="af-container af-hero-grid">
            <div className="af-hero-copy">
              <p className="af-announcement">COMMUN.DEV — A place to build in public</p>
              <h1><span className="af-heading-line">Make something.</span><br /><span className="af-heading-highlight">Learn out loud.</span></h1>
              <p className="af-hero-lede">A home for developers to share code, find collaborators, and turn everyday learning into meaningful projects.</p>
              <div className="af-hero-actions">
                <ButtonLink href="/explore">Explore the community</ButtonLink>
                <ButtonLink href="/projects" variant="line">Start a project</ButtonLink>
              </div>
              <p className="af-hero-note">A developer community for ideas, code, projects, and learning.</p>
              <div className="af-hero-scroll-cue" aria-hidden="true"><i /> SCROLL TO EXPLORE</div>
            </div>
            <div className="af-robot-wrap af-robot-wrap--product">
              <HeroProductScene />
              <span className="af-robot-caption">PLATE 01 / THE COMMUN WORKSPACE</span>
            </div>
          </div>
        </section>
        <div className="af-hero-rule" />
        <div data-reveal><ProductPreview /></div>
        <div data-reveal><HowItWorks /></div>
        <div data-reveal><Features /></div>
        <div data-reveal><Integrations /></div>
        <div data-reveal><Capabilities /></div>
        <div data-reveal><Insights /></div>
        <div data-reveal><Pricing /></div>
        <div data-reveal><Testimonials /></div>
        <div data-reveal><FAQ /></div>
        <div data-reveal><Community /></div>
        <div className="af-container"><Footer /></div>
      </main>
      <div className="af-frame-rule" />
      <div className="af-rail af-rail--right" aria-hidden="true" />
    </div>
  </div>
}

const principles = [
  ['Show the work in progress', 'A question, a first draft, and a small win are all useful things to share.'],
  ['Give context with the code', 'Explain what the example does, where it fits, and what you have already tried.'],
  ['Make room for others', 'A thoughtful reply or a clear project invitation can help someone take their next step.'],
  ['Keep learning visible', 'Save the useful notes and resources you find, then share the parts that helped.'],
]
const journey = [
  ['01', 'Start with a question', 'Browse discussions or write down the part of a problem you are trying to understand.'],
  ['02', 'Share what you know', 'Post an explanation, a code example, or an update from something you are making.'],
  ['03', 'Find collaborators', 'Explore projects and invite Commun members who want to work on a similar idea.'],
  ['04', 'Keep learning', 'Follow a learning path and bring what you discover back to your next project.'],
]

export function CommunClassicAbout() {
  const [principle, setPrinciple] = useState(0)
  const [milestone, setMilestone] = useState(0)
  return <div className="commun-classic af-site"><div className="af-frame"><div className="af-rail af-rail--left" aria-hidden="true" /><div className="af-frame-rule" /><nav className="af-section-rail" aria-label="About sections"><a href="#power">What we do</a><a href="#story">The idea</a><a href="#principles">Principles</a><a href="#journey">A place to start</a><a href="#philosophy">Our approach</a><a href="#community">Community</a></nav><div className="af-frame-rule" /><main className="af-main"><div className="af-container"><Header /></div><section className="af-about-hero af-container"><span className="af-kicker">About Commun.dev</span><h1>The home for developers who make things</h1><p>Share what you are learning, find people who care about the work, and build projects together—one useful conversation at a time.</p><div className="af-about-stamp">COMMUNITY / CODE / PROJECTS / LEARNING</div></section>
    <section className="af-section" id="power"><div className="af-container"><SectionHeading title="What powers Commun" description="A shared place for the work, the questions, and the people around it." /><div className="af-provider-diagram"><div>Posts</div><div>Code</div><div>Projects</div><span>SHARE + DISCOVER</span><b>Commun.dev<br />community</b><span>PEOPLE + LEARNING</span><div>Profiles</div><div>Discussions</div><div>Learning</div></div><div className="af-three-up"><article><h3>One place to share</h3><p>Post a question, a short explanation, a code sample, or an update from your work.</p></article><article><h3>Projects with people</h3><p>Create a project page and invite Commun members by username when you are ready to build together.</p></article><article><h3>Learning close to the work</h3><p>Browse developer topics and keep useful learning resources near the ideas you want to try.</p></article></div></div></section>
    <section className="af-section af-story" id="story"><div className="af-container af-story-grid"><div><span className="af-kicker">The idea</span><h2>Good work grows when it is shared.</h2><p>Commun.dev is being built around a simple habit: share what you are learning, make the work easy to find, and invite others in when a project could use another perspective.</p><p>It is a place for unfinished ideas as well as finished work. A clear question or a thoughtful code example can be a useful contribution.</p><blockquote>“Make something. Learn out loud.”<cite>— The Commun.dev idea</cite></blockquote></div><div className="af-story-plate" aria-label="Illustration of a project moving from an idea to a shared build"><div className="af-plate-grid" /><div className="af-terminal-card"><span>commun.dev / project.txt</span><pre>idea = shared<br />question = welcome<br />team = open<br /><br />next_step = build_together</pre><b>COMMUNITY / IN PROGRESS</b></div></div><p className="af-approval-note">Product descriptions are based on the current Commun.dev features and routes. No founding story or usage metric is asserted.</p></div></section>
    <section className="af-section" id="principles"><div className="af-container"><SectionHeading title="Our Principles" description="Small habits that make a developer community more useful." /><div className="af-principles"><div role="tablist" aria-label="Commun.dev principles">{principles.map(([title], index) => <button key={title} type="button" role="tab" aria-selected={principle === index} onClick={() => setPrinciple(index)}><span>0{index + 1}</span>{title}</button>)}</div><article role="tabpanel"><span>0{principle + 1} / PRINCIPLE</span><h3>{principles[principle][0]}</h3><p>{principles[principle][1]}</p><b>Share generously. Give others room to grow.</b></article></div></div></section>
    <section className="af-section af-journey" id="journey"><div className="af-container"><SectionHeading title="A place to start" description="You can join in at any point in the process." /><div className="af-journey-layout"><nav className="af-journey-nav" aria-label="Ways to take part">{journey.map(([number], index) => <button key={number} type="button" aria-current={milestone === index ? 'step' : undefined} onClick={() => setMilestone(index)}>{number}</button>)}</nav><article className="af-journey-card" aria-live="polite"><span>{journey[milestone][0]}</span><h3>{journey[milestone][1]}</h3><p>{journey[milestone][2]}</p><small>Choose the step that feels useful today.</small></article></div></div></section>
    <section className="af-section" id="philosophy"><div className="af-container af-philosophy"><div><span className="af-kicker">Our approach</span><h2>Build in the open.<br />Make room to learn.</h2></div><div><p>Developers learn by trying ideas, asking questions, and explaining what they discover. A community can make that process easier to follow and less solitary.</p><p>Commun.dev brings those conversations, code examples, projects, and learning paths closer together.</p></div></div></section><div className="af-container"><Community /><Footer /></div></main><div className="af-frame-rule" /><div className="af-rail af-rail--right" aria-hidden="true" /></div></div>
}

export function CommunClassicBlog() {
  const posts = [
    ['Community / 01', 'Questions worth asking in public', 'A useful question includes the context, the constraints, and what you have tried so far.', 'Join a discussion', '/discussions'],
    ['Projects / 02', 'Make the first version small', 'Describe a clear next step, share what is already working, and invite collaborators when another perspective would help.', 'Explore projects', '/projects'],
    ['Learning / 03', 'Keep a trail of what you learn', 'Save practical notes and learning resources near the ideas you want to apply.', 'Browse learning', '/learning'],
  ]
  return <div className="commun-classic af-site"><div className="af-frame"><div className="af-rail af-rail--left" aria-hidden="true" /><div className="af-frame-rule" /><div className="af-section-rail"><Link href="/#features">Features</Link><Link href="/learning">Learning</Link><Link href="/discussions">Discussions</Link><Link href="/projects">Projects</Link></div><div className="af-frame-rule" /><main className="af-main"><div className="af-container"><Header /></div><section className="af-blog-hero af-container"><span className="af-kicker">Commun.dev / Field notes</span><h1>Good ideas grow<br />when they are shared.</h1><p>Browse community questions, project notes, and learning resources. Each destination below is part of Commun.dev.</p></section><div className="af-container af-blog-list">{posts.map(([category, title, summary, action, href], index) => <article key={title}><span>{category}</span><div><h2>{title}</h2><p>{summary}</p></div><small>0{index + 1} / 03</small><Link className="af-button af-button--line" href={href}>{action}</Link></article>)}<p className="af-blog-note">The blog links to live community areas and learning resources; it does not present invented customer stories.</p></div><div className="af-container"><Footer /></div></main><div className="af-frame-rule" /><div className="af-rail af-rail--right" aria-hidden="true" /></div></div>
}

const legalSections = {
  privacy: { title: 'Privacy', description: 'This editable draft describes the information and review topics the Commun.dev owner must confirm before publication.', sections: [['Information you share', 'Commun.dev may receive account details, profile information, posts, code samples, project content, and messages you choose to submit. Confirm the actual data collected by each feature before publishing a final policy.'], ['How information is used', 'Information should be used to provide community features, keep accounts secure, and support the service. Identify the actual service providers, purposes, and retention periods in the approved policy.'], ['Your choices', 'Document how members can review, export, correct, or delete their account and content. Confirm how backups and public contributions are handled.'], ['Contact', 'Add the verified company identity, privacy contact, and applicable jurisdiction before publication.']] },
  terms: { title: 'Terms', description: 'This editable draft is a content outline and is not the final agreement for Commun.dev.', sections: [['Using Commun.dev', 'The final terms should describe eligibility, account responsibilities, acceptable use, moderation, service availability, and third-party links.'], ['Content you share', 'Explain how members retain rights to their contributions and what limited permission the service needs to display, store, and distribute them. Set clear rules for code, project files, and personal information.'], ['Service changes', 'Describe account suspension, service changes, deletion, and how members can retrieve or remove their content.'], ['Contact and governing law', 'Add the approved company identity, notice address, and governing law before these terms are presented as binding.']] },
} as const

export function CommunClassicLegal({ kind }: { kind: 'privacy' | 'terms' }) {
  const content = legalSections[kind]
  return <div className="commun-classic af-site"><div className="af-frame"><div className="af-rail af-rail--left" aria-hidden="true" /><div className="af-frame-rule" /><div className="af-section-rail" aria-hidden="true"><span>COMMUN.DEV</span><span>LEGAL / DRAFT</span></div><div className="af-frame-rule" /><main className="af-main"><div className="af-container"><Header /></div><div className="af-container"><div className="af-legal"><span className="af-kicker">Legal / editable draft</span><h1>{content.title}</h1><p>{content.description}</p><div className="af-approval-banner">DRAFT ONLY · Confirm with the service owner and legal reviewer before publication.</div>{content.sections.map(([title, body], index) => <section key={title}><span>0{index + 1}</span><div><h2>{title}</h2><p>{body}</p></div></section>)}</div></div><div className="af-container"><Footer /></div></main><div className="af-frame-rule" /><div className="af-rail af-rail--right" aria-hidden="true" /></div></div>
}

export function CommunClassicNotFound() {
  return <div className="commun-classic af-site"><div className="af-frame"><div className="af-rail af-rail--left" aria-hidden="true" /><div className="af-frame-rule" /><div className="af-section-rail" aria-hidden="true"><span>COMMUN.DEV</span><span>404 / NOT FOUND</span></div><div className="af-frame-rule" /><main className="af-main"><div className="af-container"><Header /></div><section className="af-legal af-not-found"><span className="af-kicker">404 / Page not found</span><h1>That page isn’t here.</h1><p>The link may be out of date, or the page may have moved. Head back to Commun.dev and find your next conversation.</p><ButtonLink href="/" variant="dark">Back to Home</ButtonLink></section><div className="af-container"><Footer /></div></main><div className="af-frame-rule" /><div className="af-rail af-rail--right" aria-hidden="true" /></div></div>
}
