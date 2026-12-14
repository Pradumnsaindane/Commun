import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getRequestContext: vi.fn(),
  enforceRateLimit: vi.fn(),
  requestKey: vi.fn(),
}))

vi.mock('@/server/http/auth', () => ({
  getRequestContext: mocks.getRequestContext,
  isActiveProfile: (profile: { status?: string | null } | null | undefined) => profile?.status === 'ACTIVE',
}))
vi.mock('@/lib/rate-limit', () => ({
  enforceRateLimit: mocks.enforceRateLimit,
  requestKey: mocks.requestKey,
}))

import { createCommunityProject } from './service'

const user = { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-01-01T00:00:00Z' }
const profileQuery = {
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
}
const insert = vi.fn()
const supabase = {
  from: vi.fn((table: string) => table === 'profiles' ? profileQuery : { insert }),
}

function request(body: unknown) {
  return new Request('http://localhost/api/projects', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  profileQuery.select.mockReturnValue(profileQuery)
  profileQuery.eq.mockReturnValue(profileQuery)
  profileQuery.maybeSingle.mockResolvedValue({ data: { status: 'ACTIVE' }, error: null })
  insert.mockResolvedValue({ error: null })
  supabase.from.mockImplementation((table: string) => table === 'profiles' ? profileQuery : { insert })
  mocks.getRequestContext.mockResolvedValue({ supabase, user })
  mocks.enforceRateLimit.mockResolvedValue({ success: true })
  mocks.requestKey.mockReturnValue('local-test')
})

describe('create community project', () => {
  it('creates and returns the server-generated project id without INSERT RETURNING', async () => {
    const result = await createCommunityProject(request({
      title: 'Agent workspace',
      summary: 'A temporary project for a service test.',
      visibility: 'PRIVATE',
    }))

    expect(result).toMatchObject({ ok: true, status: 201 })
    if (!result.ok) return
    const project = (result.data as { project: { id: string; slug: string } }).project
    expect(project.id).toMatch(/^[0-9a-f-]{36}$/i)
    expect(project.slug).toMatch(/^agent-workspace-[0-9a-f]{8}$/)
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      id: project.id,
      owner_id: user.id,
      visibility: 'PRIVATE',
      description: '',
    }))
  })

  it('rejects invalid input before writing', async () => {
    const result = await createCommunityProject(request({ title: 'x', summary: 'short' }))
    expect(result).toMatchObject({ ok: false, status: 422 })
    expect(insert).not.toHaveBeenCalled()
  })

  it('requires an authenticated, verified, active user', async () => {
    mocks.getRequestContext.mockResolvedValueOnce({ supabase, user: null })
    expect(await createCommunityProject(request({ title: 'Project', summary: 'A valid project summary.' }))).toMatchObject({ ok: false, status: 401 })

    mocks.getRequestContext.mockResolvedValueOnce({ supabase, user: { ...user, email_confirmed_at: null } })
    expect(await createCommunityProject(request({ title: 'Project', summary: 'A valid project summary.' }))).toMatchObject({ ok: false, status: 403 })

    profileQuery.maybeSingle.mockResolvedValueOnce({ data: { status: 'PENDING_VERIFICATION' }, error: null })
    expect(await createCommunityProject(request({ title: 'Project', summary: 'A valid project summary.' }))).toMatchObject({ ok: false, status: 403 })
    expect(insert).not.toHaveBeenCalled()
  })

  it('returns a recoverable server error when persistence fails', async () => {
    insert.mockResolvedValueOnce({ error: { code: 'XX000' } })
    const result = await createCommunityProject(request({ title: 'Project', summary: 'A valid project summary.' }))
    expect(result).toMatchObject({ ok: false, status: 500 })
  })
})
