import { isIP } from 'node:net'
import { Redis } from '@upstash/redis'
import { Ratelimit } from '@upstash/ratelimit'
import { getUpstashConfiguration, resolveEnvName } from '@/lib/env'

type RateWindow = `${number} s` | `${number} m`
export type RateLimitResult = {
  success: boolean
  retryAfter: number
  /** Shared rate-limit storage is required but unavailable outside local. */
  unavailable?: boolean
}
export type RateLimitKeyScope = 'subject' | 'client-ip'

let redisClient: Redis | null | undefined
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
const lastUnavailableLog = new Map<string, number>()

function environmentName() {
  try {
    return resolveEnvName()
  } catch {
    return null
  }
}

function isLocalRuntime() {
  return environmentName() === 'local'
}

function getRedis() {
  if (redisClient !== undefined) return redisClient
  const configuration = getUpstashConfiguration()
  if (!configuration) {
    redisClient = null
    return redisClient
  }

  try {
    redisClient = new Redis({ ...configuration, signal: () => AbortSignal.timeout(5_000) })
  } catch {
    redisClient = null
  }
  return redisClient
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

function inMemoryLimit(key: string, name: string, requests: number, window: RateWindow): RateLimitResult {
  const memoryKey = `${name}:${key}`
  const now = Date.now()
  const duration = windowToMs(window)
  const current = memoryWindows.get(memoryKey)
  const bucket = current && current.reset > now ? current : { count: 0, reset: now + duration }

  bucket.count += 1
  memoryWindows.set(memoryKey, bucket)

  // A local development server can live for days. Prune expired keys before
  // the map grows without bound during test or scripted traffic.
  if (memoryWindows.size > 2_000) {
    for (const [storedKey, storedValue] of memoryWindows) {
      if (storedValue.reset <= now) memoryWindows.delete(storedKey)
    }
    while (memoryWindows.size > 10_000) {
      const oldest = memoryWindows.keys().next().value
      if (!oldest) break
      memoryWindows.delete(oldest)
    }
  }

  return {
    success: bucket.count <= requests,
    retryAfter: Math.max(1, Math.ceil((bucket.reset - now) / 1_000)),
    available: true,
  }
}

function unavailable(name: string): RateLimitResult {
  const now = Date.now()
  const lastLogged = lastUnavailableLog.get(name) ?? 0
  if (now - lastLogged > 60_000) {
    // Deliberately log only the policy name. Never log the URL, token, or key.
    console.error('[rate-limit] shared store unavailable', { policy: name })
    lastUnavailableLog.set(name, now)
  }
  return { success: false, retryAfter: 60, unavailable: true }
}

/**
 * Local development uses a bounded in-process limiter. Staging and production
 * require Upstash so limits remain shared across serverless instances. Missing
 * or failed shared storage fails closed instead of silently weakening limits.
 */
export async function enforceRateLimit(
  key: string,
  name: string,
  requests = 10,
  window: RateWindow = '1 m'
): Promise<RateLimitResult> {
  const redis = getRedis()
  if (!redis) {
    return isLocalRuntime()
      ? inMemoryLimit(key, name, requests, window)
      : unavailable(name)
  }

  const limiterKey = `${name}:${requests}:${window}`
  const existing = limiters.get(limiterKey)
  const limiter = existing ?? new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    prefix: `commun:${name}`,
  })
  if (!existing) limiters.set(limiterKey, limiter)

  try {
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
    }
  } catch {
    if (isLocalRuntime()) return inMemoryLimit(key, name, requests, window)
    return unavailable(name)
  }
}

/** Performs a bounded, read-only dependency probe for the readiness route. */
export async function checkRateLimitStore(): Promise<boolean> {
  if (isLocalRuntime()) return true
  const redis = getRedis()
  if (!redis) return false
  try {
    return (await redis.ping()) === 'PONG'
  } catch {
    return false
  }
}

/**
 * Authenticated actions should be limited per account, independent of a
 * caller-controlled address. Public anonymous checks can opt into the
 * platform-provided client IP scope.
 */
export function requestKey(
  request: Request,
  subject: string,
  scope: RateLimitKeyScope = 'subject'
) {
  if (scope === 'subject') return subject
  const address =
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-forwarded-for') ??
    request.headers.get('x-real-ip')
  const clientIp = address?.split(',')[0]?.trim()
  return `${subject}:${clientIp || 'unknown'}`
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
