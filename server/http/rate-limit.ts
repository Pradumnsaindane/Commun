import type { RateLimitResult } from '@/lib/rate-limit'
import { failure, type ServiceFailure } from '@/server/http/result'

/** Maps a limiter decision to an API failure with an honest status code. */
export function rateLimitFailure(
  result: RateLimitResult,
  exceededMessage: string
): ServiceFailure | null {
  if (result.success) return null

  const unavailable = result.unavailable === true
  return failure(
    unavailable ? 'Request protection is temporarily unavailable.' : exceededMessage,
    unavailable ? 503 : 429,
    {
      code: unavailable ? 'RATE_LIMIT_UNAVAILABLE' : 'RATE_LIMITED',
      headers: {
        'cache-control': 'no-store',
        'retry-after': String(result.retryAfter),
      },
    }
  )
}
