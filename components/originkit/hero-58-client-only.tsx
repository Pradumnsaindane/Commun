'use client'

import dynamic from 'next/dynamic'

// The CLI source reads `window.location` at module scope, so it must not be
// evaluated during server prerendering. The generated files stay untouched.
const Hero58 = dynamic(() => import('@/components/originkit/hero-58'), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#eef0f3]" aria-hidden="true" />,
})

export default function Hero58ClientOnly() {
  return <Hero58 />
}
