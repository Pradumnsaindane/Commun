import { createClient } from '@/lib/supabase/server'
import {
  demoLandingProfiles,
  type LandingProfile,
  type LandingProfilesResult,
} from '@/lib/landing-profile-utils'

/**
 * Public profiles are used only when the directory has real ACTIVE rows that
 * are not disposable local seed fixtures. The demo fallback keeps the landing
 * composition intact without presenting seed users as community members.
 */
export async function getLandingProfiles(limit = 3): Promise<LandingProfilesResult> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('profiles')
      .select('id,display_name,username,bio,interests')
      .eq('status', 'ACTIVE')
      .not('username', 'is', null)
      .order('display_name')
      .limit(50)

    if (!error && data?.length) {
      const eligible = data.filter((row) => !/-local$/i.test(row.username ?? ''))
      const profiles: LandingProfile[] = eligible.slice(0, limit).map((row) => ({
        id: row.id,
        name: row.display_name || row.username || 'Developer',
        handle: `@${row.username}`,
        bio: row.bio || 'Public profile on Commun.dev.',
        interests: Array.isArray(row.interests)
          ? row.interests.filter((value): value is string => typeof value === 'string')
          : [],
        href: `/profile/${row.username}`,
        linkLabel: 'View public profile',
        isDemo: false,
      }))
      if (profiles.length) return { source: 'live', profiles }
    }
  } catch {
    // A marketing page must still render if Supabase is unavailable.
  }

  return { source: 'demo', profiles: demoLandingProfiles.slice(0, limit) }
}
