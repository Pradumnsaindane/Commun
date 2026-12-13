import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/server/agentforge/http', () => ({
  agentForgeContext: vi.fn(async () => ({ context: { user: { id: 'user-1' } }, response: null })),
  agentForgeDatabaseError: vi.fn(() => Response.json({ error: 'database error' }, { status: 500 })),
  isUuid: (value: string | null): value is string => Boolean(value && /^[0-9a-f-]{36}$/i.test(value)),
}))

import { POST } from './route'

describe('AgentForge run execution gate', () => {
  afterEach(() => {
    delete process.env.AGENTFORGE_RUNTIME_URL
    delete process.env.AGENTFORGE_RUNTIME_SECRET
  })

  it('refuses execution unless the trusted runtime configuration exists', async () => {
    const response = await POST()
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ error: expect.stringContaining('disabled') })
  })

  it('still refuses execution when runtime values exist but no adapter is implemented', async () => {
    process.env.AGENTFORGE_RUNTIME_URL = 'https://runtime.invalid'
    process.env.AGENTFORGE_RUNTIME_SECRET = 'test-only-secret'
    const response = await POST()
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ error: expect.stringContaining('adapter is not implemented') })
  })
})
