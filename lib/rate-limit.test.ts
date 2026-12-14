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
  vi.restoreAllMocks()
  vi.doUnmock('@upstash/redis')
  vi.doUnmock('@upstash/ratelimit')
  rateLimitMock.limit.mockReset()
})

describe('enforceRateLimit', () => {
  it('uses an in-process window for local development without Upstash', async () => {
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

  it('uses local memory when KV values are placeholders', async () => {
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

  it('fails closed when shared storage is missing outside local', async () => {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('KV_REST_API_URL', '')
    vi.stubEnv('KV_REST_API_TOKEN', '')

    const { enforceRateLimit } = await import('./rate-limit')
    await expect(enforceRateLimit('user-1', 'production-missing-store')).resolves.toMatchObject({
      success: false,
      retryAfter: 60,
      unavailable: true,
    })
  })

  it('fails closed when the configured shared store is unavailable', async () => {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://test.upstash.io')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    vi.doMock('@upstash/redis', () => ({ Redis: class {} }))
    vi.doMock('@upstash/ratelimit', () => ({
      Ratelimit: class {
        static slidingWindow() { return {} }
        async limit() { throw new Error('the upstream token must not be logged') }
      },
    }))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const { enforceRateLimit } = await import('./rate-limit')
    await expect(enforceRateLimit('user-1', 'production-store-outage')).resolves.toMatchObject({
      success: false,
      retryAfter: 60,
      unavailable: true,
    })
    expect(log).toHaveBeenCalledWith('[rate-limit] shared store unavailable', {
      policy: 'production-store-outage',
    })
    expect(log.mock.calls.flat().join(' ')).not.toContain('upstream token')
  })
})

describe('requestKey', () => {
  it('uses account identity for authenticated requests', async () => {
    vi.resetModules()
    const { requestKey } = await import('./rate-limit')
    const request = new Request('https://commun.dev/api/check', {
      headers: { 'x-forwarded-for': '198.51.100.9' },
    })
    expect(requestKey(request, 'user-1')).toBe('user-1')
  })

  it('uses the Vercel-supplied client IP for anonymous checks', async () => {
    vi.resetModules()
    const { requestKey } = await import('./rate-limit')
    const request = new Request('https://commun.dev/api/check', {
      headers: {
        'x-vercel-forwarded-for': '203.0.113.8',
        'x-forwarded-for': '198.51.100.9',
      },
    })
    expect(requestKey(request, 'availability', 'client-ip')).toBe('availability:203.0.113.8')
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
