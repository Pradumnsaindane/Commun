import Stripe from 'stripe'
import { isConfiguredValue, resolveEnvName } from '@/lib/env'

let client: Stripe | null = null

function stripeKeyMode(value: string): 'test' | 'live' | null {
  if (/^(sk|rk)_test_/.test(value)) return 'test'
  if (/^(sk|rk)_live_/.test(value)) return 'live'
  return null
}

function stripeKeyMatchesEnvironment(value: string) {
  const mode = stripeKeyMode(value)
  if (!mode) return false

  try {
    return resolveEnvName() === 'production' ? mode === 'live' : mode === 'test'
  } catch {
    return false
  }
}

export function stripeSecretKey() {
  const key = process.env.STRIPE_SECRET_KEY?.trim() ?? ''
  return isConfiguredValue(key) && stripeKeyMatchesEnvironment(key) ? key : ''
}

export function isStripeConfigured() {
  return Boolean(stripeSecretKey()) && stripeWebhookSecret().startsWith('whsec_')
}

export function hasMembershipPrice() {
  const price = process.env.STRIPE_PRICE_MEMBERSHIP_MONTHLY?.trim() ?? ''
  return isConfiguredValue(price) && price.startsWith('price_')
}

export function canBill() {
  return isStripeConfigured() && hasMembershipPrice()
}

export function getStripe(): Stripe | null {
  const key = stripeSecretKey()
  if (!key) return null
  if (!client) client = new Stripe(key)
  return client
}

export function stripeWebhookSecret() {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? ''
  return isConfiguredValue(secret) && secret.startsWith('whsec_') ? secret : ''
}

export function siteUrl() {
  const environment = resolveEnvName()
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (!configured) {
    if (environment === 'local') return 'http://localhost:3000'
    throw new Error(`NEXT_PUBLIC_SITE_URL is required for the ${environment} environment.`)
  }

  let parsed: URL
  try {
    parsed = new URL(configured)
  } catch {
    throw new Error('NEXT_PUBLIC_SITE_URL must be an absolute URL.')
  }
  if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('NEXT_PUBLIC_SITE_URL must contain only an origin.')
  }
  if (environment !== 'local' && parsed.protocol !== 'https:') {
    throw new Error(`NEXT_PUBLIC_SITE_URL must use https:// in ${environment}.`)
  }
  return parsed.origin
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
}
