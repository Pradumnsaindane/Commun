import type { Metadata } from 'next'
import { CommunLearning } from '@/components/commun/site'
import { getDeveloperNews } from '@/lib/news'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Learning paths',
  description: 'Follow public developer stories from technical publishers and discuss what you learn on Commun.dev.',
}

export default async function LearningPage() {
  let supabase = undefined
  try {
    supabase = await createClient()
  } catch {
    // External source reads remain available when Supabase has not been configured.
  }
  const news = await getDeveloperNews({ supabase, limit: 50 })
  return (
    <CommunLearning
      items={news.items}
      lastSynchronizedAt={news.lastSynchronizedAt}
      sources={news.sources}
    />
  )
}
