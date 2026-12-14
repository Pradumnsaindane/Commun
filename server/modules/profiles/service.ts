import { createAdminClient } from '@/lib/supabase/admin'
import { enforceRateLimit, requestKey } from '@/lib/rate-limit'
import {
  finalizeProfileSchema,
  isMissingColumnError,
  normalizeGithub,
  normalizeUrl,
  profileCreationSchema,
  profileUpdateSchema,
  toLegacyProfileUpdate,
} from '@/lib/profile'
import { getRequestContext } from '@/server/http/auth'
import { failure, success } from '@/server/http/result'
import { readJson } from '@/server/http/response'
import { rateLimitFailure } from '@/server/http/rate-limit'
import {
  findPrivateContact,
  findProfileById,
  findUsernameOwner,
  updateProfileById,
  updateProfileWithWriter,
  upsertPrivateContact,
  upsertProfileWithWriter,
} from '@/server/repositories/profiles'

const privateHeaders = { 'cache-control': 'private, no-store' }

export async function getOwnProfile() {
  const { supabase, user } = await getRequestContext()
  if (!user) return failure('Authentication required.', 401)
  const [{ data, error }, { data: contact }] = await Promise.all([
    findProfileById(supabase, user.id),
    findPrivateContact(supabase, user.id),
  ])
  if (error) return failure('Unable to load your profile.', 500)

  // Attach private email only to the owner's authenticated profile response
  const profileRecord = data as Record<string, unknown> | null
  const profileWithPrivateData = profileRecord
    ? {
        ...profileRecord,
        email: contact?.email ?? profileRecord.email ?? user.email ?? null,
      }
    : null

  return success({ profile: profileWithPrivateData }, 200, privateHeaders)
}

export async function updateOwnProfile(request: Request) {
  const { supabase, user } = await getRequestContext()
  if (!user) return failure('Authentication required.', 401)

  const rateError = rateLimitFailure(
    await enforceRateLimit(requestKey(request, user.id), 'profile-update', 30, '10 m'),
    'You are updating your profile too quickly. Try again shortly.'
  )
  if (rateError) return rateError

  const body = await readJson(request)
  if (body === null) return failure('Invalid request.', 422)

  const parsed = profileUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return failure('Please check the profile fields.', 422, {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  const input = parsed.data
  const payload: Record<string, unknown> = {}
  const invalid: string[] = []

  if (input.displayName !== undefined) payload.display_name = input.displayName
  if (input.technicalBackground !== undefined) payload.technical_background = input.technicalBackground || null
  if (input.bio !== undefined) payload.bio = input.bio || null
  if (input.headline !== undefined) payload.headline = input.headline || null
  if (input.location !== undefined) payload.location = input.location || null
  if (input.coverImagePath !== undefined) payload.cover_image_path = input.coverImagePath || null
  if (input.skills !== undefined) payload.skills = input.skills
  if (input.technologies !== undefined) payload.technologies = input.technologies
  if (input.interests !== undefined) payload.interests = input.interests

  for (const [key, value] of [
    ['website', input.website],
    ['github', input.github],
    ['portfolio_url', input.portfolioUrl],
    ['avatar_url', input.avatarUrl],
  ] as const) {
    if (value === undefined) continue
    if (!value.trim()) {
      payload[key] = null
      continue
    }
    const normalized = key === 'github' ? normalizeGithub(value) : normalizeUrl(value)
    if (!normalized) {
      invalid.push(key)
      continue
    }
    payload[key] = normalized
  }

  if (invalid.length) {
    return failure(`Enter a valid link for: ${invalid.join(', ')}.`, 422)
  }

  if (input.username !== undefined) {
    const rawUsername = input.username.replace(/^@/, '').trim().toLowerCase()
    const { data: taken, error: lookupError } = await findUsernameOwner(supabase, rawUsername, user.id)
    if (lookupError) return failure('Unable to validate your username. Please try again.', 503)
    if (taken) return failure('That username is already taken.', 409)
    payload.username = rawUsername
  }

  if (!Object.keys(payload).length) {
    if (input.email !== undefined) {
      const writer = createAdminClient() ?? supabase
      const { error: contactError } = await upsertPrivateContact(writer, user.id, input.email)
      if (contactError) {
        return failure('Unable to save your private contact email. Please try again.', 503, {
          code: 'CONTACT_WRITE_FAILED',
        })
      }
      return success({ ok: true, email: input.email }, 200, privateHeaders)
    }
    return failure('Nothing to update.', 422)
  }

  let result = await updateProfileById(supabase, user.id, payload)
  let skipped: string[] = []

  if (result.error && isMissingColumnError(result.error)) {
    const { legacy, skipped: removed } = toLegacyProfileUpdate(payload)
    skipped = removed
    if (Object.keys(legacy).length) {
      result = await updateProfileById(supabase, user.id, legacy)
    } else {
      return failure('Those profile fields need the latest database update.', 409, {
        code: 'SCHEMA_REQUIRED',
        skipped,
      })
    }
  }

  if (result.error?.code === '23505') return failure('That username is already taken.', 409)
  if (result.error) return failure('Unable to save your profile.', 500)

  if (input.email !== undefined) {
    const writer = createAdminClient() ?? supabase
    const { error: contactError } = await upsertPrivateContact(writer, user.id, input.email)
    if (contactError) {
      return failure('Profile changes were saved, but your private contact email was not. Retry the email update.', 503, {
        code: 'CONTACT_WRITE_FAILED',
      })
    }
  }

  return success({ profile: result.data ?? null, skipped }, 200, privateHeaders)
}

export async function createOrFinalizeProfile(request: Request) {
  const { supabase, user } = await getRequestContext()
  if (!user) return failure('Authentication required.', 401)
  if (!user.email_confirmed_at) return failure('Verify your email before completing your profile.', 403)

  const rateError = rateLimitFailure(
    await enforceRateLimit(requestKey(request, user.id), 'profile-finalize', 5, '10 m'),
    'You are submitting profile setup too quickly. Try again shortly.'
  )
  if (rateError) return rateError

  const body = await readJson(request)
  if (body === null) return failure('Invalid request.', 422)

  // Support both profileCreationSchema (5 core fields) and finalizeProfileSchema
  const createParsed = profileCreationSchema.safeParse(body)
  const finalizeParsed = finalizeProfileSchema.safeParse(body)

  if (!createParsed.success && !finalizeParsed.success) {
    return failure(
      createParsed.error?.issues[0]?.message ?? finalizeParsed.error?.issues[0]?.message ?? 'Please check your profile details.',
      422
    )
  }

  const rawUsername = (createParsed.data?.username ?? finalizeParsed.data?.username ?? '')
    .replace(/^@/, '')
    .trim()
    .toLowerCase()

  const { data: taken, error: lookupError } = await findUsernameOwner(supabase, rawUsername, user.id)
  if (lookupError) return failure('Unable to validate your username. Please try again.', 503)
  if (taken) return failure('That username is already taken.', 409)

  const displayName = createParsed.data?.displayName ?? finalizeParsed.data?.displayName ?? 'Community Member'
  const email = (createParsed.data?.email ?? finalizeParsed.data?.email ?? user.email ?? '').toLowerCase().trim()
  const bio = createParsed.data?.bio ?? finalizeParsed.data?.bio ?? ''
  const technicalBackground = createParsed.data?.technicalBackground ?? finalizeParsed.data?.technicalBackground ?? ''

  const website = finalizeParsed.data?.website ? normalizeUrl(finalizeParsed.data.website) : null
  const github = finalizeParsed.data?.github ? normalizeGithub(finalizeParsed.data.github) : null
  if (finalizeParsed.data?.website && !website) return failure('Enter a valid website URL.', 422)
  if (finalizeParsed.data?.github && !github) return failure('Enter a valid GitHub profile.', 422)

  const payload: Record<string, unknown> = {
    id: user.id,
    display_name: displayName,
    username: rawUsername,
    technical_background: technicalBackground || null,
    bio: bio || null,
    headline: finalizeParsed.data?.headline || null,
    github,
    website,
    interests: finalizeParsed.data?.interests ?? [],
    onboarding_completed: true,
    status: 'ACTIVE',
  }

  const admin = createAdminClient()
  const writer = admin ?? supabase

  let result = await upsertProfileWithWriter(writer, payload)
  let skipped: string[] = []

  if (result.error && isMissingColumnError(result.error)) {
    const { legacy, skipped: removed } = toLegacyProfileUpdate(payload)
    skipped = removed
    result = await upsertProfileWithWriter(writer, legacy)
  }

  if (result.error?.code === '23505') return failure('That username is already taken.', 409)
  if (result.error) return failure('Unable to finish setting up your profile.', 500)

  if (email) {
    const { error: contactError } = await upsertPrivateContact(writer, user.id, email)
    if (contactError) {
      return failure('Your profile was created, but private contact details could not be saved. Please retry profile setup.', 503, {
        code: 'CONTACT_WRITE_FAILED',
      })
    }
  }

  return success({
    ok: true,
    profile: result.data ?? null,
    skipped,
    elevated: Boolean(admin),
  })
}

export const finalizeProfile = createOrFinalizeProfile
