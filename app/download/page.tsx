import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = { title: 'Downloads' }

export default async function DownloadPage({ searchParams }: { searchParams: Promise<{ platform?: string }> }) {
  await searchParams
  redirect('/')
}
