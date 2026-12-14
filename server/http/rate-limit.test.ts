import { describe, expect, it } from 'vitest'
import { rateLimitFailure } from './rate-limit'

describe('rateLimitFailure', () => {
  it('returns no failure when the request is allowed', () => {
    expect(rateLimitFailure({ success: true, retryAfter: 1 }, 'Too many requests.')).toBeNull()
  })

  it('returns a retryable 429 when a caller exceeds its limit', () => {
    expect(rateLimitFailure({ success: false, retryAfter: 17 }, 'Too many requests.')).toMatchObject({
      ok: false,
      error: 'Too many requests.',
      status: 429,
      code: 'RATE_LIMITED',
      headers: { 'cache-control': 'no-store', 'retry-after': '17' },
    })
  })

  it('returns 503 when the shared rate-limit store is unavailable', () => {
    expect(rateLimitFailure({ success: false, retryAfter: 60, unavailable: true }, 'Too many requests.')).toMatchObject({
      ok: false,
      error: 'Request protection is temporarily unavailable.',
      status: 503,
      code: 'RATE_LIMIT_UNAVAILABLE',
      headers: { 'cache-control': 'no-store', 'retry-after': '60' },
    })
  })
})
