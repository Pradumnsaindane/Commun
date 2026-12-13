import type { Metadata } from 'next'
import { CommunLearning } from '@/components/commun/site'
import { getDeveloperNews } from '@/lib/news'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Learning paths',
  description: 'Follow live developer stories from technical publishers and discuss what you learn on Commun.dev.',
}

export default async function LearningPage() {
  let supabase = undefined
  try {
    supabase = await createClient()
  } catch {
    // The news reader can fetch current external sources without a configured
    // local database, which keeps this public learning page useful in setup.
  }
  const news = await getDeveloperNews({ supabase, limit: 50 })
  return <CommunLearning items={news.items} lastSynchronizedAt={news.lastSynchronizedAt} />
}
