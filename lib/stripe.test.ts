import { afterEach, describe, expect, it, vi } from 'vitest'
import { siteUrl } from './stripe'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('Stripe configuration guards', () => {
  it('treats .env.example values as unconfigured', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'local')
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_your-secret-key')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_your-webhook-secret')
    vi.stubEnv('STRIPE_PRICE_MEMBERSHIP_MONTHLY', 'price_your-monthly-membership')

    const { canBill, getStripe, hasMembershipPrice, isStripeConfigured, stripeSecretKey, stripeWebhookSecret } =
      await import('./stripe')

    expect(stripeSecretKey()).toBe('')
    expect(stripeWebhookSecret()).toBe('')
    expect(hasMembershipPrice()).toBe(false)
    expect(isStripeConfigured()).toBe(false)
    expect(canBill()).toBe(false)
    expect(getStripe()).toBeNull()
  })

  it('enables billing only with a test secret, webhook secret, and price', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'local')
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_51Nabcdefghijklmnop')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_abcdefghijklmnop')
    vi.stubEnv('STRIPE_PRICE_MEMBERSHIP_MONTHLY', 'price_1Nabcdefghijklmnop')

    const { canBill, getStripe, isStripeConfigured } = await import('./stripe')

    expect(isStripeConfigured()).toBe(true)
    expect(canBill()).toBe(true)
    expect(getStripe()).not.toBeNull()
  })

  it('accepts restricted test keys in staging', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'staging')
    vi.stubEnv('STRIPE_SECRET_KEY', 'rk_test_51Nabcdefghijklmnop')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_abcdefghijklmnop')
    vi.stubEnv('STRIPE_PRICE_MEMBERSHIP_MONTHLY', 'price_1Nabcdefghijklmnop')

    const { canBill, getStripe, isStripeConfigured } = await import('./stripe')

    expect(isStripeConfigured()).toBe(true)
    expect(canBill()).toBe(true)
    expect(getStripe()).not.toBeNull()
  })

  it('rejects live keys in staging and test keys in production', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'staging')
    vi.stubEnv('STRIPE_SECRET_KEY', 'rk_live_51Nabcdefghijklmnop')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_abcdefghijklmnop')
    vi.stubEnv('STRIPE_PRICE_MEMBERSHIP_MONTHLY', 'price_1Nabcdefghijklmnop')

    let stripe = await import('./stripe')
    expect(stripe.stripeSecretKey()).toBe('')
    expect(stripe.canBill()).toBe(false)

    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_51Nabcdefghijklmnop')

    stripe = await import('./stripe')
    expect(stripe.stripeSecretKey()).toBe('')
    expect(stripe.canBill()).toBe(false)
  })
})

describe('siteUrl', () => {
  it('uses localhost only in local development', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'local')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    expect(siteUrl()).toBe('http://localhost:3000')
  })

  it('refuses to create hosted billing links without a configured site origin', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    expect(() => siteUrl()).toThrow(/required for the production environment/)
  })

  it('requires HTTPS and returns only the configured origin outside local', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://commun.dev/')
    expect(siteUrl()).toBe('https://commun.dev')

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://commun.dev')
    expect(() => siteUrl()).toThrow(/must use https/)
  })
})
