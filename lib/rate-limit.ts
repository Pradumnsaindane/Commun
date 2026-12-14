import { isIP } from 'node:net'
import { Redis } from '@upstash/redis'
import { Ratelimit } from '@upstash/ratelimit'
import { hasUpstashConfiguration, resolveEnvName } from '@/lib/env'

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN

/**
 * Local development can use an in-process fallback. Staging and production
 * fail closed when shared Redis is missing or unavailable so serverless
 * instances cannot silently enforce different limits.
 */
const redis = (() => {
  if (!hasUpstashConfiguration() || !redisUrl || !redisToken) return null
  try {
    return new Redis({ url: redisUrl, token: redisToken })
  } catch {
    return null
  }
})()
const limiters = new Map<string, Ratelimit>()
const memoryWindows = new Map<string, { count: number; reset: number }>()

type RateWindow = `${number} s` | `${number} m`
export type RateLimitResult = { success: boolean; retryAfter: number; available: boolean }

function allowLocalFallback() {
  try {
    return resolveEnvName() === 'local'
  } catch {
    return false
  }
}

function windowToMs(value: RateWindow) {
  const [amount, unit] = value.split(' ')
  return Number(amount) * (unit === 'm' ? 60_000 : 1_000)
}

function inMemoryLimit(key: string, name: string, requests: number, window: RateWindow) {
  const memoryKey = `${name}:${key}`
  const now = Date.now()
  const duration = windowToMs(window)
  const current = memoryWindows.get(memoryKey)
  const bucket =
    current && current.reset > now ? current : { count: 0, reset: now + duration }

  bucket.count += 1
  memoryWindows.set(memoryKey, bucket)

  return {
    success: bucket.count <= requests,
    retryAfter: Math.max(1, Math.ceil((bucket.reset - now) / 1_000)),
    available: true,
  }
}

export async function enforceRateLimit(
  key: string,
  name: string,
  requests = 10,
  window: RateWindow = '1 m'
) {
  if (!redis) {
    return allowLocalFallback()
      ? inMemoryLimit(key, name, requests, window)
      : { success: false, retryAfter: 60, available: false }
  }

  try {
    const existing = limiters.get(name)
    const limiter =
      existing ??
      new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(requests, window), prefix: `commun:${name}` })
    if (!existing) limiters.set(name, limiter)

    const result = await limiter.limit(key)
    return {
      success: result.success,
      retryAfter: result.reset ? Math.max(1, Math.ceil((result.reset - Date.now()) / 1_000)) : 60,
      available: true,
    }
  } catch {
    return allowLocalFallback()
      ? inMemoryLimit(key, name, requests, window)
      : { success: false, retryAfter: 60, available: false }
  }
}

export function requestKey(request: Request, subject: string) {
  const forwarded = request.headers
    .get('x-forwarded-for')
    ?.split(',')
    .map((value) => value.trim())
    .filter((value) => isIP(value))
    .at(-1)
  const realIp = request.headers.get('x-real-ip')?.trim()
  return `${subject}:${forwarded || (realIp && isIP(realIp) ? realIp : 'unknown')}`
}
