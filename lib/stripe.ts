import Stripe from 'stripe'
import { isConfiguredValue, resolveEnvName } from '@/lib/env'

let client: Stripe | null = null

export function stripeSecretKey() {
  return isConfiguredValue(process.env.STRIPE_SECRET_KEY) ? process.env.STRIPE_SECRET_KEY : ''
}

export function isStripeConfigured() {
  return stripeSecretKey().startsWith('sk_') && isConfiguredValue(process.env.STRIPE_WEBHOOK_SECRET)
}

export function hasMembershipPrice() {
  return isConfiguredValue(process.env.STRIPE_PRICE_MEMBERSHIP_MONTHLY)
}

export function canBill() {
  return isStripeConfigured() && hasMembershipPrice()
}

export function getStripe(): Stripe | null {
  const key = stripeSecretKey()
  if (!key.startsWith('sk_')) return null
  if (!client) client = new Stripe(key)
  return client
}

export function stripeWebhookSecret() {
  return isConfiguredValue(process.env.STRIPE_WEBHOOK_SECRET) ? process.env.STRIPE_WEBHOOK_SECRET : ''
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
}
