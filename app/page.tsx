import type { Metadata } from 'next'
import { CommunClassicHome } from '@/components/commun/editorial-site'

/**
 * Public Commun.dev homepage.
 */
export const metadata: Metadata = {
  title: { absolute: 'Commun.dev — Make something. Learn out loud.' },
  description: 'Share code, find your people, learn in public, and build together on Commun.dev.',
}

export default function HomePage() {
  return <CommunClassicHome />
}
