import type { Metadata } from 'next'
import { CommunClassicLegal } from '@/components/commun/editorial-site'

export const metadata: Metadata = { title: 'Terms of use draft' }

export default function TermsPage() {
  return <CommunClassicLegal kind="terms" />
}
