'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ForgeMark, HalftoneRobot, IntegrationMap } from './illustrations'
import { priceForPeriod, pricingPlans } from '@/lib/agentforge/pricing'

const sections = [
  ['work', 'How it works'], ['features', 'Features'], ['integrations', 'Integrations'],
  ['capabilities', 'Capabilities'], ['insights', 'Insights'], ['pricing', 'Pricing'],
  ['testimonials', 'Testimonials'], ['faq', 'FAQ'], ['community', 'Community'],
] as const

const tabs = ['Code Editor', 'Agent Builder', 'Analytics', 'Content Audit'] as const
const demoCode = [
  `from agentforge import Agent\n\nresearcher = Agent(\n    name="researcher",\n    model="claude-sonnet",\n    tools=[web_search, docs],\n    memory="session",\n)\n\nresult = await researcher.run(\n    "Map the open-source agent landscape"\n)`,
  `agent:\n  name: research-assistant\n  provider: anthropic\n  model: claude-sonnet\n  instructions: |\n    Be precise. Cite every source.\n  tools:\n    - web_search\n    - knowledge_base\n  memory:\n    strategy: session\n    max_tokens: 12000`,
  `# Run insights / sample data\nperiod: last 7 days\nagent: research-assistant\n\nexecutions: 1,284\nsuccess rate: 97.8%\np50 latency: 1.42s\ntokens: 2.8M\nestimated cost: $18.42\n\n# Illustrative preview only`,
  `audit:\n  run_id: demo-0082\n  checks:\n    - name: source attribution\n      result: passed\n    - name: prompt injection\n      result: review\n    - name: output schema\n      result: passed\n  note: sample findings`,
]
const steps = [
  { name: 'Define', description: 'Create agents with a simple API. Set their model, tools, memory strategy, and personality in just a few lines.', code: 'agent = Agent(model="claude-sonnet", tools=[search, docs], memory="session")' },
  { name: 'Connect', description: 'Give each agent the smallest set of services it needs. Keep credentials server-side and permissions explicit.', code: 'agent.connect(search, scope=["read:docs", "query:index"])' },
  { name: 'Orchestrate', description: 'Arrange specialist agents into a workflow. Add conditions, inspect handoffs, and version the path before publishing.', code: 'pipeline = Workflow([researcher, reviewer, writer])' },
  { name: 'Deploy', description: 'Promote a validated workflow into a controlled environment. Review every run, trace, and failure from one workspace.', code: 'await pipeline.publish(environment="staging")' },
]
const faqs = [
  ['What is AgentForge?', 'AgentForge is a proposed developer workspace for building, orchestrating, and deploying AI agents. Python, TypeScript, and IDE integrations depend on the runtime release and are not available in this preview.'],
  ['Can I use my own AI models?', 'The product direction is model-agnostic. Provider adapters and credentials still need to be configured before live model calls are available.'],
  ['How does multi-agent orchestration work?', 'A workflow passes structured input between agent steps, evaluates conditions, and records each handoff. This public preview shows the authoring concept; it does not execute agents.'],
  ['Is AgentForge suitable for production workloads?', 'This website is a product preview, not a production agent runtime. Do not send real user or business data to the demo surfaces.'],
  ['Can I run agents locally and in the cloud?', 'The planned product supports a local-to-cloud workflow. Runtime packages and cloud execution are not configured in this repository yet.'],
  ['What’s included in the free plan?', 'The proposed free tier is intended for local development, a single agent, community support, and basic monitoring. Plan limits and billing need final configuration.'],
]
const quotes = [
  { quote: 'AgentForge completely transformed how we build AI products. We went from spending weeks on agent infrastructure to shipping production-ready agents in a single afternoon. The orchestration layer is genuinely world-class.', name: 'Sarah Chen', role: 'VP of Engineering · Empower' },
  { quote: 'Integrating AgentForge into our workflow was a game-changer. The developer experience is seamless, and the latency reduction we achieved for our LLM features exceeded all expectations.', name: 'Marcus Vance', role: 'Chief Technology Officer · Nexus Labs' },
  { quote: 'We managed to scale our AI automation tools to thousands of active users without worrying about background scaling or complex queue management. AgentForge handles the heavy lifting perfectly.', name: 'Elena Rostova', role: 'Head of Product · CoreAI' },
]
const metrics = [
  ['12.4k', 'Developers building AI agents'], ['1.2M', 'Agents deployed to production'], ['99.98%', 'Platform uptime'], ['184 ms', 'Average execution latency'],
]
const featureItems = [
  ['Multi-Agent Orchestration', 'Coordinate specialists in parallel execution environments, then route each result through a deliberate handoff.', '01 / pipeline'],
  ['Enterprise Security', 'Role-based access, audit logs, and encryption are part of the product plan. No compliance certification is claimed.', '02 / controls'],
  ['Prompt & Memory Management', 'Design reusable prompt systems with persistent memory layers that keep useful context across sessions.', '03 / context'],
  ['Tool Integrations', 'Connect APIs and external services through one adapter surface. Provider availability depends on configuration.', '04 / adapters'],
  ['Workflow Automation', 'Connect agent nodes, set conditions, test branches, and prepare versioned workflows visually.', '05 / workflow'],
]
const insightSets = {
  Executions: [40, 57, 48, 74, 61, 88, 72, 93, 81, 100, 68, 86],
  Latency: [72, 68, 76, 58, 63, 50, 59, 43, 49, 38, 44, 34],
  Cost: [30, 42, 37, 54, 50, 67, 60, 75, 59, 82, 71, 64],
} as const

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
    <Link href="/" className="af-brand" aria-label="AgentForge home" onClick={close}><ForgeMark /><span>AgentForge</span></Link>
    <nav aria-label="Main navigation" className={`af-topnav${open ? ' is-open' : ''}`}>
      <Link href="/#features" onClick={close}>Features</Link>
      <Link href="/about" onClick={close}>About us</Link>
      <Link href="/blog" onClick={close}>Blog</Link>
      <Link href="/#community" onClick={close}>Community</Link>
      <div className="af-mobile-downloads"><Link href="/download?platform=windows" onClick={close}>Download for Windows</Link><Link href="/download?platform=mac" onClick={close}>Download for Mac</Link></div>
    </nav>
    <div className="af-header-actions"><ButtonLink href="/download?platform=windows" variant="line">Windows</ButtonLink><ButtonLink href="/download?platform=mac">Download for Mac</ButtonLink><Link className="af-login-link" href="/login">Log in</Link></div>
    <button ref={buttonRef} type="button" className="af-menu-button" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setOpen(value => !value)}><span /><span /></button>
  </header>
}

export function Footer() {
  return <footer className="af-footer" id="footer">
    <div className="af-footer-main"><div className="af-footer-intro"><Link href="/" className="af-brand af-brand--footer"><ForgeMark /><span>AgentForge</span></Link><p>The code editor for building, orchestrating, and deploying intelligent AI agents.</p></div>
      <div className="af-footer-col"><h2>Quick links</h2><Link href="/about">About us</Link><Link href="/#features">Features</Link><Link href="/#pricing">Pricing</Link><Link href="/#work">How it works</Link></div>
      <div className="af-footer-col"><h2>Resources</h2><Link href="/#testimonials">Testimonials</Link><Link href="/#insights">Insights</Link><Link href="/#integrations">Integrations</Link><Link href="/blog">Blog</Link></div>
      <div className="af-footer-col"><h2>Community</h2><Link href="/#community">Discord · invitation pending</Link><a href="https://github.com/search?q=AgentForge&type=repositories" target="_blank" rel="noreferrer">GitHub search</a><span>Twitter · link pending</span><span>LinkedIn · link pending</span></div>
      <div className="af-footer-col"><h2>Legal</h2><Link href="/privacy">Privacy · draft</Link><Link href="/terms">Terms · draft</Link></div></div>
    <div className="af-wordmark" aria-hidden="true">AGENTFORGE</div><div className="af-footer-bottom"><span>© {new Date().getFullYear()} AgentForge</span><span>Product preview · no live agent execution</span><a href="#top">Back to top</a></div>
  </footer>
}

function SectionRail({ active }: { active: string }) {
  return <nav className="af-section-rail" aria-label="Page sections">{sections.map(([id, label]) => <a key={id} className={active === id ? 'is-active' : ''} href={`#${id}`} aria-current={active === id ? 'location' : undefined}><span className="af-rail-dot" />{label}</a>)}</nav>
}

function ProductPreview() {
  const [active, setActive] = useState(0)
  const [file, setFile] = useState('agent.py')
  const [instructions, setInstructions] = useState(demoCode[active])
  const selectTab = (index: number) => { setActive(index); setInstructions(demoCode[index]); setFile(index === 0 ? 'agent.py' : index === 1 ? 'agent.yaml' : index === 2 ? 'insights.md' : 'audit.yml') }
  const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') selectTab((active + 1) % tabs.length)
    if (event.key === 'ArrowLeft') selectTab((active + tabs.length - 1) % tabs.length)
  }
  return <section className="af-preview-section" id="preview">
    <div className="af-container"><div className="af-preview-heading"><div><span className="af-kicker">Inside the forge</span><h2>One workspace.<br />Every moving part.</h2></div><p>A hands-on product concept. All values are illustrative; no agents run from this preview.</p></div>
      <div className="af-preview" aria-label="Interactive AgentForge product preview">
        <div className="af-preview-top"><span>agentforge / workspace</span><span className="af-preview-tag">Demo surface</span></div>
        <div className="af-tabs" role="tablist" aria-label="Product preview" onKeyDown={handleKeys}>{tabs.map((tab, index) => <button type="button" role="tab" id={`preview-tab-${index}`} aria-selected={active === index} aria-controls="preview-panel" tabIndex={active === index ? 0 : -1} key={tab} onClick={() => selectTab(index)}>{tab}</button>)}</div>
        <div className="af-product" id="preview-panel" role="tabpanel" aria-labelledby={`preview-tab-${active}`}>
          <aside className="af-filetree"><p>WORKSPACE</p>{['agents', 'workflows', 'runs'].map((folder, i) => <div key={folder} className="af-tree-folder"><span>{i === 0 ? '⌄' : '›'} {folder}</span>{i === 0 && <button type="button" className={file === 'agent.py' ? 'selected' : ''} onClick={() => setFile('agent.py')}>◧ agent.py</button>}</div>)}<button type="button" className="af-tree-file" onClick={() => setFile(active === 1 ? 'agent.yaml' : active === 2 ? 'insights.md' : active === 3 ? 'audit.yml' : 'agent.py')}>▤ {file}</button></aside>
          <div className="af-editor"><div className="af-editor-title"><span>{file}</span><span>{active === 0 ? 'Python' : active === 1 ? 'YAML' : 'Preview'} · sample</span></div><label className="af-sr-only" htmlFor="demo-code">Editable demonstration code</label><textarea id="demo-code" spellCheck={false} value={instructions} onChange={event => setInstructions(event.target.value)} aria-describedby="demo-code-note" /><div className="af-editor-foot" id="demo-code-note"><span>⌘ S · local draft</span><span>Unsaved preview only</span></div></div>
          <aside className="af-output"><p className="af-output-title">{active === 0 ? 'RUN OUTPUT' : active === 1 ? 'AGENT SETTINGS' : active === 2 ? 'ANALYTICS' : 'AUDIT REPORT'}</p>{active === 0 ? <><span className="af-state-label">Example output</span><p className="af-output-line">→ 4 sources collected</p><p className="af-output-line">→ 3 agents coordinated</p><p className="af-output-line">→ trace saved to /runs/demo</p></> : active === 1 ? <dl className="af-config-list"><dt>Provider</dt><dd>Anthropic · sample</dd><dt>Tools</dt><dd>Web search, docs</dd><dt>Memory</dt><dd>Session · 12k tokens</dd><dt>Environment</dt><dd>Draft</dd></dl> : active === 2 ? <MiniBars variant={active} /> : <ul className="af-audit-list"><li><b>PASS</b> Output schema</li><li><b>REVIEW</b> Source attribution</li><li><b>PASS</b> PII exposure</li></ul>}<p className="af-demo-note">Illustrative content. Not connected to a runtime.</p></aside>
        </div><div className="af-preview-caption"><span>FIG. 01 / PRODUCT STUDY</span><span>Interactive prototype · edits stay in this browser session</span></div>
      </div>
      <div className="af-demo-callout"><span>DEMONSTRATION VALUES</span><p>Sample metrics below are placeholders. They do not describe production usage, customer results, or platform reliability.</p></div>
      <div className="af-metrics">{metrics.map(([value, label]) => <div className="af-metric" key={label}><strong>{value}</strong><span>{label}</span><small>Illustrative sample</small></div>)}</div>
    </div>
  </section>
}

function MiniBars({ variant = 2 }: { variant?: number }) {
  const items = variant === 1 ? [30, 52, 41, 68, 74, 54, 91, 62] : [46, 75, 54, 83, 68, 94, 61, 78]
  return <div className="af-mini-bars" role="img" aria-label="Illustrative bar chart showing sample activity"><div className="af-mini-grid"><i /><i /><i /></div>{items.map((value, index) => <span key={index} style={{ height: `${value}%` }} />)}</div>
}

function HowItWorks() {
  const [active, setActive] = useState(0)
  return <section className="af-section af-how" id="work"><div className="af-container"><SectionHeading title="From idea to production in four steps" description="A clearer path from first instruction to a reviewable deployment." /><div className="af-work-layout"><div className="af-step-list" role="tablist" aria-label="Agent development steps">{steps.map((step, index) => <button key={step.name} type="button" role="tab" aria-selected={active === index} aria-controls="step-panel" onClick={() => setActive(index)}><span>0{index + 1}</span><b>{step.name}</b><span className="af-step-caret">↗</span></button>)}</div><div className="af-step-panel" role="tabpanel" id="step-panel"><div className="af-step-art" aria-hidden="true"><span className={`af-step-orbit step-${active}`}><i /><i /><i /><b>{String(active + 1).padStart(2, '0')}</b></span><span className="af-measure af-measure-a">AGENT / {steps[active].name.toUpperCase()}</span><span className="af-measure af-measure-b">WORKSPACE 01</span></div><p>{steps[active].description}</p><pre><code>{steps[active].code}</code></pre></div></div></div></section>
}

function Features() {
  return <section className="af-section af-features" id="features"><div className="af-container"><SectionHeading title="Everything you need to build autonomous agents" description="From prototype to production with control over the details that matter." /><div className="af-feature-grid">{featureItems.map(([title, description, id], index) => <article className={`af-feature af-feature--${index + 1}`} key={title}><span className="af-feature-id">{id}</span><FeatureGlyph variant={index} /><h3>{title}</h3><p>{description}</p>{index === 0 && <div className="af-orchestration-lines" aria-hidden="true"><span>Planner</span><i /><span>Research</span><i /><span>Review</span></div>}{index === 2 && <div className="af-memory-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>}{index === 4 && <div className="af-workflow-dots" aria-hidden="true"><i /><i /><i /><i /><i /></div>}</article>)}</div></div></section>
}

function FeatureGlyph({ variant }: { variant: number }) {
  return <div className={`af-feature-glyph glyph-${variant}`} aria-hidden="true"><span>{['A → B', 'access / log', 'memory[]', 'API × n', 'if / then'][variant]}</span><i /><i /><i /></div>
}

function Integrations() {
  return <section className="af-section af-integrations" id="integrations"><div className="af-container"><SectionHeading title="Create powerful reports" description="Turn complex agent data into clear, shareable reports for your team and clients." /><div className="af-integration-layout"><div className="af-integration-art"><div className="af-integration-label">ADAPTER LAYER · CONCEPT</div><IntegrationMap /><div className="af-integration-foot"><span>MODEL PROVIDERS</span><span>MEMORY + TOOLS</span><span>YOUR STACK</span></div></div><div className="af-integration-copy">{[['Powerful exports', 'Export clean CSV files to share insights or build reports in the tools you already use.'], ['Dashboard Studio', 'Pull data across agent pipelines and shape client-ready reports around your work.'], ['API', 'Automate reporting and connect AgentForge to an existing stack when the service is configured.']].map(([title, text], index) => <article key={title}><span>0{index + 1}</span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div></div></div></section>
}

function Capabilities() {
  const items = [
    ['Connect', 'Plug into APIs, databases, and services through a unified adapter layer.', 'socket'],
    ['Decide', 'Evaluate context, apply policies, and choose execution paths with traceable rules.', 'branch'],
    ['Learn', 'Retain context across sessions with persistent memory that you can inspect.', 'stack'],
  ]
  return <section className="af-section af-capabilities" id="capabilities"><div className="af-container"><SectionHeading title="Powerful tools for autonomous AI agents" description="Build, orchestrate, and deploy from one developer workspace." /><div className="af-capability-row">{items.map(([title, text, type], index) => <article key={title} className="af-capability"><span className="af-capability-number">0{index + 1}</span><div className={`af-capability-sketch sketch-${type}`} aria-hidden="true"><i /><i /><i /><i /><b>{type === 'socket' ? '↔' : type === 'branch' ? '⌘' : '≋'}</b></div><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
}

function Insights() {
  const [metric, setMetric] = useState<keyof typeof insightSets>('Executions')
  const [range, setRange] = useState('7 days')
  const points = insightSets[metric]
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${index * 44 + 8} ${132 - point}`).join(' ')
  return <section className="af-section af-insights" id="insights"><div className="af-container"><SectionHeading title="Deep visibility into every agent" description="Explore model activity, workflow health, and usage patterns. Sample values are illustrative, not live." /><div className="af-insights-box"><div className="af-insights-top"><div><span className="af-kicker">Analytics preview</span><h3>Execution observability</h3></div><label className="af-range">Date range<select value={range} onChange={event => setRange(event.target.value)}><option>7 days</option><option>30 days</option><option>90 days</option></select></label></div><div className="af-insights-body"><div className="af-chart"><div className="af-chart-tabs" role="tablist" aria-label="Analytics metric">{(Object.keys(insightSets) as (keyof typeof insightSets)[]).map(item => <button role="tab" aria-selected={metric === item} key={item} onClick={() => setMetric(item)}>{item}</button>)}</div><div className="af-chart-area"><div className="af-chart-y"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><svg viewBox="0 0 500 150" preserveAspectRatio="none" role="img" aria-label={`${metric} demonstration chart, ${range}`}><path className="af-chart-fill" d={`${path} L 492 150 L 8 150 Z`} /><path className="af-chart-line" d={path} />{points.map((point, index) => <circle key={index} cx={index * 44 + 8} cy={132 - point} r="3" />)}</svg></div><div className="af-chart-x"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div className="af-chart-legend"><span><i />{metric} · sample</span><span><i />Previous period · sample</span></div></div><div className="af-insight-stats">{[['Success rate', '97.8%'], ['P50 latency', '1.42 s'], ['Token use', '2.8 M'], ['Estimated cost', '$18.42']].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong><small>Example only</small></div>)}</div></div><p className="af-insights-disclaimer">Illustrative product study · real workspace data is not connected to this public preview.</p></div></div></section>
}

function Pricing() {
  const [period, setPeriod] = useState<'Monthly' | 'Yearly'>('Monthly')
  return <section className="af-section af-pricing" id="pricing"><div className="af-container"><SectionHeading title="Start free, scale as you grow." description="Proposed plan structure. Checkout, annual terms, and trial length are not configured." align="center" /><div className="af-pricing-switch" role="group" aria-label="Billing period">{(['Monthly', 'Yearly'] as const).map(item => <button type="button" aria-pressed={period === item} onClick={() => setPeriod(item)} key={item}>{item}</button>)}</div><div className="af-plan-grid">{pricingPlans.map(plan => <article className={`af-plan${plan.popular ? ' af-plan--popular' : ''}`} key={plan.name}>{plan.popular && <span className="af-popular">Most popular · proposed</span>}<h3>{plan.name}</h3><p className="af-plan-description">{plan.description}</p><div className="af-plan-price"><strong>{priceForPeriod(plan, period)}</strong><span>{plan.name === 'Free' ? 'always free · proposed' : period === 'Monthly' ? 'per month · proposed' : 'annual price not set'}</span></div><Link href={plan.name === 'Team' ? '/contact?plan=team' : `/register?plan=${plan.name.toLowerCase()}`} className="af-plan-action">{plan.action}</Link><ul>{plan.items.map(item => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul></article>)}</div><p className="af-plan-footnote">No trial duration, annual discount, or payment success is implied. Prices and plan terms require owner approval and a configured billing provider.</p></div></section>
}

function Testimonials() {
  const [index, setIndex] = useState(0)
  const onKeys = (event: KeyboardEvent<HTMLElement>) => { if (event.key === 'ArrowRight') setIndex(value => (value + 1) % quotes.length); if (event.key === 'ArrowLeft') setIndex(value => (value + quotes.length - 1) % quotes.length) }
  const item = quotes[index]
  return <section className="af-section af-testimonials" id="testimonials" onKeyDown={onKeys} tabIndex={0} aria-label="Reference testimonial carousel. Quotes require approval before publication."><div className="af-container"><SectionHeading title="Words from the people building with it" description="Reference quotes from the supplied content inventory. Publication approval is pending." /><div className="af-quote-wrap"><div className="af-quote-index">0{index + 1} / 0{quotes.length}<div><button type="button" aria-label="Previous quote" onClick={() => setIndex(value => (value + quotes.length - 1) % quotes.length)}>←</button><button type="button" aria-label="Next quote" onClick={() => setIndex(value => (value + 1) % quotes.length)}>→</button></div></div><div className="af-quote-content" aria-live="polite"><span className="af-quote-mark" aria-hidden="true">“</span><blockquote>{item.quote}</blockquote><div className="af-quote-person"><div className="af-portrait-placeholder" aria-hidden="true">{item.name.split(' ').map(word => word[0]).join('')}</div><div><b>{item.name}</b><span>{item.role}</span><small>Reference content · approval pending</small></div></div></div></div><div className="af-proof-row">{[['Deployment speed', '—'], ['Developer experience', '—'], ['Hours saved', '—'], ['Time to production', '—']].map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span><small>No verified value supplied</small></div>)}</div></div></section>
}

function FAQ() {
  const [open, setOpen] = useState<number | null>(0)
  return <section className="af-section af-faq" id="faq"><div className="af-container af-faq-layout"><div className="af-faq-intro"><SectionHeading title="Frequently asked questions" description="Can’t find what you’re looking for? Product support channels are not configured yet." /><ButtonLink href="/community" variant="line">Visit the community page</ButtonLink></div><div className="af-faq-list">{faqs.map(([question, answer], index) => <article className={`af-faq-item${open === index ? ' is-open' : ''}`} key={question}><h3><button type="button" aria-expanded={open === index} aria-controls={`faq-answer-${index}`} id={`faq-question-${index}`} onClick={() => setOpen(open === index ? null : index)}>{question}<span aria-hidden="true">{open === index ? '−' : '+'}</span></button></h3><div id={`faq-answer-${index}`} role="region" aria-labelledby={`faq-question-${index}`} hidden={open !== index}><p>{answer}</p></div></article>)}</div></div></section>
}

function Community() {
  const items = [
    ['Discord', 'Get help, share projects, and connect with other builders in real-time.', 'Invitation link pending'],
    ['GitHub', 'Contribute to the open-source SDK, report bugs, and request features.', 'Repository URL pending'],
    ['Documentation', 'Comprehensive guides, API reference, and step-by-step examples.', 'Documentation URL pending'],
  ]
  return <section className="af-community" id="community"><div className="af-container"><div className="af-community-panel"><div className="af-community-pattern" aria-hidden="true"><span>AGENT / TRACE / RUN / REPLAY / AGENT / TRACE / RUN / REPLAY / AGENT / TRACE / RUN / REPLAY / AGENT / TRACE / RUN / REPLAY</span><span>AGENT / TRACE / RUN / REPLAY / AGENT / TRACE / RUN / REPLAY / AGENT / TRACE / RUN / REPLAY / AGENT / TRACE / RUN / REPLAY</span></div><div className="af-community-copy"><SectionHeading title="Join the AI agent developer community" description="Build, share, and compare notes with people working on autonomous software." /></div><div className="af-community-cards">{items.map(([title, text, pending], index) => <article key={title} id={title.toLowerCase()}><span>0{index + 1}</span><h3>{title}</h3><p>{text}</p><span className="af-link-pending">{pending}</span></article>)}</div><div className="af-community-counts">{['Discord members', 'GitHub stars', 'Contributors', 'Community plugins'].map(label => <div key={label}><strong>—</strong><span>{label}</span><small>Not connected</small></div>)}</div></div></div></section>
}

export function AgentForgeHome() {
  const [active, setActive] = useState('work')
  useEffect(() => {
    const targets = sections.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const observer = new IntersectionObserver(entries => { const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (visible) setActive(visible.target.id) }, { rootMargin: '-18% 0px -62% 0px', threshold: [0, .1, .35, .6] })
    targets.forEach(target => observer.observe(target))
    return () => observer.disconnect()
  }, [])
  return <div className="agentforge af-site"><div className="af-frame"><div className="af-rail af-rail--left" aria-hidden="true" /><div className="af-frame-rule" /><SectionRail active={active} /><div className="af-frame-rule" /><main className="af-main"><div className="af-container"><Header /></div><section className="af-hero"><div className="af-container af-hero-grid"><div className="af-hero-copy"><p className="af-announcement">v2.4 — Multi-agent pipelines are here</p><h1>The Code Editor<br />for AI Agents</h1><p className="af-hero-lede">Build, orchestrate, and deploy intelligent AI agents from a unified developer workspace.</p><div className="af-hero-actions"><ButtonLink href="https://github.com/search?q=AgentForge&type=repositories" external>View on GitHub</ButtonLink><ButtonLink href="/download?platform=mac" variant="line">Download for Mac</ButtonLink></div><p className="af-hero-note">Product preview · runtime and downloads not configured</p></div><div className="af-robot-wrap"><HalftoneRobot /><span className="af-robot-caption">PLATE 01 / AGENT STUDY</span></div></div></section><div className="af-hero-rule" />
      <ProductPreview /><HowItWorks /><Features /><Integrations /><Capabilities /><Insights /><Pricing /><Testimonials /><FAQ /><Community /><div className="af-container"><Footer /></div>
    </main><div className="af-frame-rule" /><div className="af-rail af-rail--right" aria-hidden="true" /></div></div>
}

const principles = [
  ['Developer-first', 'Every feature, API, and pixel starts with one question: does it improve a developer’s work?'],
  ['Radical transparency', 'Show the trace, the cost, the failure, and the configuration behind every run.'],
  ['Velocity with care', 'Move quickly while keeping changes reviewable, reversible, and clear.'],
  ['Community is the product', 'Build tools that become more useful when builders can inspect and extend them.'],
]
const journey = [
  ['Q1 2024', 'Founded in a garage in the Mission', 'Elena and Marcus write the first 10,000 lines of AgentForge core in a single weekend.'],
  ['Q2 2024', 'Y Combinator S24', 'Accepted into YC. $4.2M seed led by a16z within 72 hours of Demo Day.'],
  ['Q3 2024', 'First 100 beta users', 'Handpicked developers from Stripe, Vercel, and OpenAI stress-test the platform.'],
  ['Q4 2024', 'Public beta launch', '2,000 developers sign up in the first week. #1 on Hacker News for 18 hours.'],
  ['Q1 2025', 'Series A: $28M', 'Led by Sequoia Capital. Largest Series A for a developer tools company in Q1 2025.'],
  ['Q3 2025', 'Enterprise launch', '10,000+ active teams. SOC 2 Type I. First Fortune 500 customers.'],
  ['Q1 2026', '1M+ agents deployed', 'SOC 2 Type II certified. 99.99% uptime over 12 months. 42,000+ developers.'],
]

export function AgentForgeAbout() {
  const [principle, setPrinciple] = useState(0)
  const [milestone, setMilestone] = useState(0)
  return <div className="agentforge af-site"><div className="af-frame"><div className="af-rail af-rail--left" /><div className="af-frame-rule" /><nav className="af-section-rail" aria-label="About sections"><a href="#power">What powers the forge</a><a href="#story">The story</a><a href="#principles">Principles</a><a href="#journey">Our journey</a><a href="#philosophy">Philosophy</a><a href="#community">Community</a></nav><div className="af-frame-rule" /><main className="af-main"><div className="af-container"><Header /></div><section className="af-about-hero af-container"><span className="af-kicker">About AgentForge</span><h1>The IDE for AI agents</h1><p>Build, debug, and deploy autonomous agents with the same rigor as production software. That’s the missing layer and we built it.</p><div className="af-about-stamp">REFERENCE CONTENT · VERIFY BEFORE PUBLICATION</div></section>
    <section className="af-section" id="power"><div className="af-container"><SectionHeading title="What Powers the Forge" description="Built on flexibility, measured by impact." /><div className="af-provider-diagram"><div>Anthropic</div><div>OpenAI</div><div>Open models</div><span>MODEL ADAPTERS</span><b>AgentForge<br />orchestrator</b><span>TOOL / MEMORY / TRACE</span><div>Tools</div><div>Memory</div><div>Workflow</div></div><div className="af-three-up"><article><h3>One orchestrator, every provider</h3><p>Hot-swap models per task without changing agent logic. Provider coverage and runtime support need validation.</p></article><article><h3>Custom personas, infinite domains</h3><p>Compose clear instructions, tools, memory, and execution limits for the work each agent should do.</p></article><article><h3>Built on flexibility</h3><p>Keep model choice, tools, and workflow logic inspectable so teams can adapt the system to their own stack.</p></article></div></div></section>
    <section className="af-section af-story" id="story"><div className="af-container af-story-grid"><div><span className="af-kicker">The Origin Story</span><h2>Built because we needed it and it didn’t exist</h2><p>In 2024, Elena and Marcus were deploying AI agents for a fintech client but had no way to see what those agents were doing. No debugger, no traces, no replay. So they built the tool themselves.</p><p>Today, thousands of teams use AgentForge to build, test, and deploy AI agents with production-grade rigor.</p><blockquote>“We weren’t building an AI company. We were building a developer tools company — for a new kind of software.”<cite>— Marcus Chen, Co-Founder &amp; CTO</cite></blockquote></div><div className="af-story-plate" aria-label="Draft company story visual"><div className="af-plate-grid" /><div className="af-terminal-card"><span>agentforge / origin.txt</span><pre>trace = missing<br />replay = missing<br />debugger = missing<br /><br />build(tooling=True)</pre><b>STORYBOARD / DRAFT</b></div></div><p className="af-approval-note">Company narrative supplied in the reference inventory. Names, dates, events, and quotation are unverified and require approval.</p></div></section>
    <section className="af-section" id="principles"><div className="af-container"><SectionHeading title="Our Principles" description="A working set of principles from the supplied content inventory." /><div className="af-principles"><div role="tablist" aria-label="Principles">{principles.map(([title], index) => <button key={title} role="tab" aria-selected={principle === index} onClick={() => setPrinciple(index)}><span>0{index + 1}</span>{title}</button>)}</div><article role="tabpanel"><span>0{principle + 1} / PRINCIPLE</span><h3>{principles[principle][0]}</h3><p>{principles[principle][1]}</p><b>“We build for the 10x developer in all of us.”</b></article></div></div></section>
    <section className="af-section af-journey" id="journey"><div className="af-container"><SectionHeading title="Our Journey" description="Two years from garage to 1M+ agents." /><div className="af-approval-banner">DRAFT TIMELINE · All events and metrics below are reference content and are not verified.</div><div className="af-journey-layout"><nav className="af-journey-nav" aria-label="Milestones">{journey.map(([date], index) => <button key={date} aria-current={milestone === index ? 'step' : undefined} onClick={() => setMilestone(index)}>{date}</button>)}</nav><article className="af-journey-card" aria-live="polite"><span>{journey[milestone][0]}</span><h3>{journey[milestone][1]}</h3><p>{journey[milestone][2]}</p><small>Owner review required before publication.</small></article></div></div></section>
    <section className="af-section" id="philosophy"><div className="af-container af-philosophy"><div><span className="af-kicker">Our Philosophy</span><h2>Agents are software.<br />Treat them that way.</h2></div><div><p>The AI industry has a reliability problem. Agents hallucinate, drift, and fail silently. Better engineering means version control, trace logging, deterministic replay, and staging environments.</p><p>Bring software engineering discipline to the AI agent stack. Reliable systems come from observable behavior and careful release practice.</p></div></div></section><div className="af-container"><Community /><Footer /></div></main><div className="af-frame-rule" /><div className="af-rail af-rail--right" /></div></div>
}

export function AgentForgeBlog() {
  const posts = [
    ['Field notes', 'Designing agents you can actually debug', 'Trace every handoff, keep the input visible, and make failures replayable. A practical design note for teams building agent systems.', '8 min read'],
    ['Workflow', 'A useful mental model for multi-agent systems', 'Treat each specialist as a small service with a clear contract. Orchestration becomes easier to review when the edges are explicit.', '6 min read'],
    ['Operations', 'What to measure before deploying an agent', 'Start with completion, latency, token consumption, and failure categories. Decide what a successful run means before choosing a dashboard.', '7 min read'],
  ]
  return <div className="agentforge af-site"><div className="af-frame"><div className="af-rail af-rail--left" /><div className="af-frame-rule" /><div className="af-section-rail"><Link href="/#features">Features</Link><Link href="/#insights">Insights</Link><Link href="/#community">Community</Link></div><div className="af-frame-rule" /><main className="af-main"><div className="af-container"><Header /></div><section className="af-blog-hero af-container"><span className="af-kicker">Notes from the forge</span><h1>Ideas for building<br />agent systems.</h1><p>Technical notes on orchestration, observability, and the craft of reliable agent software.</p></section><div className="af-container af-blog-list">{posts.map(([category, title, summary, read], index) => <article key={title}><span>{category} / 0{index + 1}</span><div><h2>{title}</h2><p>{summary}</p></div><small>{read}</small><button type="button" disabled aria-label={`${title} full article is not published`}>Article draft</button></article>)}<p className="af-blog-note">These editorial notes are original product education, not customer evidence. Full article publishing is not connected yet.</p></div><div className="af-container"><Footer /></div></main><div className="af-frame-rule" /><div className="af-rail af-rail--right" /></div></div>
}

export function AgentForgeDownload({ platform }: { platform: string }) {
  const system = platform === 'windows' ? 'Windows' : 'Mac';
  return <div className="agentforge af-site"><div className="af-container"><Header /><main className="af-download"><span className="af-kicker">AgentForge for {system}</span><h1>The {system} installer<br />is not published yet.</h1><p>No signed application package or release channel was included with this project. We’ll add the correct platform download here when a verified build is available.</p><div className="af-download-spec"><span>Platform</span><b>{system === 'Windows' ? 'Windows 10 or later · pending build' : 'macOS · pending build'}</b><span>Release channel</span><b>Not configured</b><span>Signature verification</span><b>Not available</b></div><ButtonLink href="/app">Open the web workspace</ButtonLink><Link href="/">Return to the public site</Link></main><Footer /></div></div>
}

export function AgentForgeContact() {
  return <div className="agentforge af-site"><div className="af-container"><Header /><main className="af-download"><span className="af-kicker">Contact / sales</span><h1>Let’s talk about your team’s workflow.</h1><p>The sales inbox and scheduling link have not been provided. No request is being sent from this preview.</p><div className="af-download-spec"><span>Sales contact</span><b>Not configured</b><span>Plan terms</span><b>Proposed only · pending approval</b></div><Link className="af-button af-button--dark" href="/register">Create a workspace</Link><Link href="/#pricing">Back to plans</Link></main><Footer /></div></div>
}

export function AgentForgeCommunityPage() {
  return <div className="agentforge af-site"><div className="af-container"><Header /><main className="af-download"><span className="af-kicker">Community</span><h1>Build with other agent developers.</h1><p>The supplied material does not include verified AgentForge community invitations or official social accounts. The cards on the public page are launch placeholders until the owner provides links.</p><div className="af-download-spec"><span>Discord invite</span><b>Not configured</b><span>GitHub repository</span><b>Not configured</b><span>Documentation</span><b>Not configured</b></div><Link className="af-button af-button--dark" href="/blog">Read the field notes</Link></main><Footer /></div></div>
}

export function AgentForgeNotFound() {
  return <div className="agentforge af-site"><div className="af-container"><Header /><main className="af-download"><span className="af-kicker">404 / not found</span><h1>This path isn’t in the forge.</h1><p>The address may have moved or may not exist.</p><Link className="af-button af-button--dark" href="/">Back to Home</Link></main><Footer /></div></div>
}

const legalSections = {
  privacy: { title: 'Privacy', description: 'A draft outline of how AgentForge should handle account and workspace information.', sections: [['Information collected', 'Account information, workspace content, agent configuration, execution traces, and billing records should be collected only when needed to provide the service. The final policy must identify actual processors and retention periods.'], ['How information is used', 'Use account and workspace information to authenticate users, operate product features, secure the service, and respond to support requests. Final uses require owner and legal review.'], ['Your choices', 'Provide a process for reviewing, exporting, and deleting account data. Connect account deletion to a tested data-retention and backup policy before launch.'], ['Contact', 'Add the verified legal contact and applicable jurisdiction before publication.']] },
  terms: { title: 'Terms', description: 'A draft outline of terms that require review and approval before public use.', sections: [['Using the service', 'Set out eligibility, account responsibilities, acceptable use, service limits, and the rules for third-party providers.'], ['Agent outputs', 'Explain that model outputs may be incomplete or inaccurate and describe the customer’s review responsibilities without limiting rights the law protects.'], ['Plans and billing', 'Publish final plan definitions, billing cadence, refunds, cancellations, and payment-failure handling only after the billing provider and offers are configured.'], ['Contact and governing law', 'Add the approved company identity, notice address, and governing law before this page becomes binding.']] },
}

export function AgentForgeLegal({ kind }: { kind: 'privacy' | 'terms' }) {
  const content = legalSections[kind]
  return <div className="agentforge af-site"><div className="af-container"><Header /><main className="af-legal"><span className="af-kicker">Legal / editable draft</span><h1>{content.title}</h1><p>{content.description}</p><div className="af-approval-banner">DRAFT ONLY · Not legal advice and not ready for publication.</div>{content.sections.map(([title, body], index) => <section key={title}><span>0{index + 1}</span><div><h2>{title}</h2><p>{body}</p></div></section>)}</main><Footer /></div></div>
}
