import type { Metadata } from 'next'
import { CommunClassicBlog } from '@/components/commun/editorial-site'

export const metadata: Metadata = { title: 'Blog', description: 'Community field notes about sharing code, learning, and building projects together.' }

export default function BlogPage() {
  return <CommunClassicBlog />
}
