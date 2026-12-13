export function HalftoneRobot({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 560 500" role="img" aria-labelledby="robot-title robot-desc">
      <title id="robot-title">A friendly printed illustration for Commun.dev</title>
      <desc id="robot-desc">Monochrome technical illustration of a friendly robot head with inked dot texture.</desc>
      <defs>
        <pattern id="robot-ink" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.65" fill="var(--color-ink)" />
        </pattern>
        <pattern id="robot-fine" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.05" fill="var(--color-ink-2)" />
        </pattern>
        <clipPath id="robot-shell">
          <path d="M139 162c0-49 40-89 89-89h104c49 0 89 40 89 89v153c0 31-25 56-56 56H195c-31 0-56-25-56-56z" />
        </clipPath>
      </defs>
      <g fill="none" stroke="var(--color-rule-2)" strokeWidth="1">
        <path d="M42 402h76m328 0h72M280 28v35M280 424v42" />
        <circle cx="280" cy="247" r="214" strokeDasharray="2 7" />
        <circle cx="280" cy="247" r="188" strokeDasharray="1 9" />
        <path d="M72 92h60M428 92h60M74 92v26m414-26v26M72 402v-26m416 26v-26" />
      </g>
      <path d="M280 42v30m-12-15h24M113 244H92m375 0h-20" stroke="var(--color-ink-2)" strokeWidth="2" />
      <path d="M102 244h-17m390 0h-17M280 30V17m0 460v-13" stroke="var(--color-ink-2)" strokeWidth="5" />
      <path d="M248 71h64v31h-64z" fill="url(#robot-ink)" />
      <path d="M181 146c0-31 25-56 56-56h86c31 0 56 25 56 56v20H181z" fill="url(#robot-fine)" />
      <path d="M139 162c0-49 40-89 89-89h104c49 0 89 40 89 89v153c0 31-25 56-56 56H195c-31 0-56-25-56-56z" fill="var(--color-cotton)" stroke="var(--color-ink)" strokeWidth="3" />
      <g clipPath="url(#robot-shell)" opacity=".9">
        <path d="M100 95h380v300H100z" fill="url(#robot-ink)" opacity=".22" />
        <path d="M112 274c90-53 184-49 334-6v129H112z" fill="url(#robot-fine)" opacity=".42" />
        <path d="M148 174h42v-28h-42zm222 0h42v-28h-42z" fill="var(--color-paper-2)" />
      </g>
      <path d="M109 206H77c-16 0-29 13-29 29v28c0 16 13 29 29 29h32m342-86h32c16 0 29 13 29 29v28c0 16-13 29-29 29h-32" fill="var(--color-paper-2)" stroke="var(--color-ink)" strokeWidth="3" />
      <path d="M173 233c0-20 16-36 36-36s36 16 36 36-16 36-36 36-36-16-36-36Zm142 0c0-20 16-36 36-36s36 16 36 36-16 36-36 36-36-16-36-36Z" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="3" />
      <circle cx="209" cy="233" r="14" fill="url(#robot-ink)" />
      <circle cx="351" cy="233" r="14" fill="url(#robot-ink)" />
      <path d="M239 307c23 18 59 18 82 0" fill="none" stroke="var(--color-ink)" strokeWidth="4" strokeLinecap="square" />
      <path d="M199 386v28m162-28v28m-186 0h48m114 0h48" stroke="var(--color-ink)" strokeWidth="4" />
      <g fontFamily="var(--font-mono)" fill="var(--color-ink-2)" fontSize="10">
        <text x="70" y="78">CD / 001</text>
        <text x="420" y="428">FIG. 01</text>
        <text x="72" y="428">COMMUNITY / OPEN</text>
      </g>
    </svg>
  )
}

export function CommunityMap() {
  const nodes = [
    { label: 'Posts', x: 18, y: 20, width: 92 },
    { label: 'Code', x: 18, y: 77, width: 92 },
    { label: 'Projects', x: 18, y: 134, width: 92 },
    { label: 'Commun.dev', x: 168, y: 77, width: 116 },
    { label: 'People', x: 340, y: 48, width: 92 },
    { label: 'Learning', x: 340, y: 105, width: 92 },
  ]
  return (
    <svg viewBox="0 0 450 190" role="img" aria-label="Posts, code, projects, people, and learning meet in the Commun.dev community" className="af-map">
      <g fill="none" stroke="var(--color-ink-2)" strokeWidth="1.5" strokeDasharray="3 5">
        <path d="M110 38h38q20 0 20 20v12h0m-58 35h58m-58 57h38q20 0 20-20v-12m116-15h20q22 0 22-20v-7m-42 27h20q22 0 22 20v7" />
      </g>
      {nodes.map((node) => <g key={node.label} transform={`translate(${node.x} ${node.y})`}>
        <rect width={node.width} height="36" fill={node.label === 'Commun.dev' ? 'var(--color-ink)' : 'var(--color-cotton)'} stroke="var(--color-ink)" />
        <text x="12" y="23" fill={node.label === 'Commun.dev' ? 'var(--color-sand)' : 'var(--color-ink)'} fontSize="11" fontFamily="var(--font-mono)">{node.label}</text>
      </g>)}
      <circle cx="168" cy="95" r="3" fill="var(--color-accent)" />
      <circle cx="284" cy="95" r="3" fill="var(--color-accent)" />
    </svg>
  )
}
