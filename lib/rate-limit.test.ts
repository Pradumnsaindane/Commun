import { afterEach, describe, expect, it, vi } from 'vitest'

const rateLimitMock = vi.hoisted(() => ({ limit: vi.fn() }))

vi.mock('@upstash/redis', () => ({
  Redis: class MockRedis {},
}))

vi.mock('@upstash/ratelimit', () => ({
  Ratelimit: class MockRatelimit {
    static slidingWindow() {
      return {}
    }

    async limit(key: string) {
      return rateLimitMock.limit(key)
    }
  },
}))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
  rateLimitMock.limit.mockReset()
})

describe('enforceRateLimit', () => {
  it('falls back to an in-process window when Upstash is not configured', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'local')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('KV_REST_API_URL', '')
    vi.stubEnv('KV_REST_API_TOKEN', '')

    const { enforceRateLimit } = await import('./rate-limit')
    const key = `test-${Date.now()}`

    await expect(enforceRateLimit(key, 'unit-test', 1, '1 m')).resolves.toMatchObject({ success: true })
    await expect(enforceRateLimit(key, 'unit-test', 1, '1 m')).resolves.toMatchObject({ success: false })
  })

  it('falls back to the in-process window when KV values are placeholders', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'local')
    vi.stubEnv('KV_REST_API_URL', 'https://your-kv.upstash.io')
    vi.stubEnv('KV_REST_API_TOKEN', 'server-only-kv-token')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')

    const { enforceRateLimit } = await import('./rate-limit')
    const key = `placeholder-${Date.now()}`

    await expect(enforceRateLimit(key, 'placeholder-test', 1, '1 m')).resolves.toMatchObject({ success: true })
    await expect(enforceRateLimit(key, 'placeholder-test', 1, '1 m')).resolves.toMatchObject({ success: false })
  })

  it('fails closed with an unavailable result when shared Redis fails in production', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://rate-limit.upstash.io')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    rateLimitMock.limit.mockRejectedValue(new Error('Redis unavailable'))

    const { enforceRateLimit } = await import('./rate-limit')

    await expect(enforceRateLimit('user-1', 'production-test', 5, '1 m')).resolves.toEqual({
      success: false,
      retryAfter: 60,
      available: false,
    })
  })

  it('does not use process-local limits when Redis is missing in staging', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'staging')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('KV_REST_API_URL', '')
    vi.stubEnv('KV_REST_API_TOKEN', '')

    const { enforceRateLimit } = await import('./rate-limit')

    await expect(enforceRateLimit('user-1', 'staging-test', 5, '1 m')).resolves.toEqual({
      success: false,
      retryAfter: 60,
      available: false,
    })
    expect(rateLimitMock.limit).not.toHaveBeenCalled()
  })

  it('uses the last valid forwarded address for a rate-limit key', async () => {
    const { requestKey } = await import('./rate-limit')
    const request = new Request('https://commun.dev/api/auth/availability', {
      headers: { 'x-forwarded-for': 'spoofed, 203.0.113.1, invalid, 198.51.100.8' },
    })

    expect(requestKey(request, 'availability')).toBe('availability:198.51.100.8')
  })
})
