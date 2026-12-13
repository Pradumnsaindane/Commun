import type { Metadata } from 'next'
import { CommunClassicLegal } from '@/components/commun/editorial-site'

export const metadata: Metadata = { title: 'Privacy policy draft' }

export default function PrivacyPage() {
  return <CommunClassicLegal kind="privacy" />
}
