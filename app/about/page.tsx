import type { Metadata } from 'next'
import { CommunClassicAbout } from '@/components/commun/editorial-site'

export const metadata: Metadata = { title: 'About us', description: 'What Commun.dev is for and how developers use it to learn and build together.' }

export default function AboutPage() {
  return <CommunClassicAbout />
}
