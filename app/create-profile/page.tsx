import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { safeNextPath } from '@/lib/auth/validation'

export const metadata = {
  title: 'Create Your Profile — Commun',
  description: 'Complete your Commun developer profile after verifying your account.',
}

export default async function CreateProfilePage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string }>
}) {
  const params = searchParams ? await searchParams : {}
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const requestedNext = safeNextPath(params.next)
  const nextPath = ['/feed', '/onboarding', '/create-profile'].includes(requestedNext)
    ? '/feed'
    : requestedNext

  if (!user) redirect(`/register?next=${encodeURIComponent(nextPath)}`)
  if (!user.email_confirmed_at) redirect('/verify-email')

  const onboardingUrl = nextPath === '/feed'
    ? '/onboarding'
    : `/onboarding?next=${encodeURIComponent(nextPath)}`
  redirect(onboardingUrl)
}
