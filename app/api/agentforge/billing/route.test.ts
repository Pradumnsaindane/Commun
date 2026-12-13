import { describe, expect, it, vi } from 'vitest'

const records = {
  subscription: { id: 'sub-1', plan: 'free', status: 'active', billing_period: null, current_period_end: null, cancel_at_period_end: false },
  transactions: [
    { id: 'txn-1', created_at: '2026-12-01T12:00:00Z', invoice_id: 'inv-1', plan: 'pro', amount_minor: 2900, currency: 'usd', status: 'paid', invoice_url: null },
    { id: 'txn-2', created_at: '2026-12-02T12:00:00Z', invoice_id: 'inv-2', plan: 'pro', amount_minor: 2900, currency: 'usd', status: 'failed', invoice_url: null },
  ],
}
const tableCalls: string[] = []

vi.mock('@/server/agentforge/http', () => ({
  agentForgeContext: vi.fn(async () => ({ context: { user: { id: 'member-1' }, supabase: { from: (table: string) => {
    tableCalls.push(table)
    const builder = { select: () => builder, eq: () => builder, order: () => builder, limit: async () => ({ data: records.transactions, error: null }), maybeSingle: async () => ({ data: records.subscription, error: null }) }
    return builder
  } } }, response: null })),
  agentForgeDatabaseError: vi.fn(() => Response.json({ error: 'database error' }, { status: 500 })),
  isUuid: (value: string | null): value is string => Boolean(value && /^[0-9a-f-]{36}$/i.test(value)),
}))

import { GET } from './route'

describe('AgentForge billing history', () => {
  it('reads only the selected workspace subscription and stored transaction states', async () => {
    tableCalls.length = 0
    const response = await GET(new Request('https://agentforge.test/api/agentforge/billing?workspace_id=11111111-1111-4111-8111-111111111111'))
    expect(response.status).toBe(200)
    expect(tableCalls).toEqual(['agentforge_subscriptions', 'agentforge_transactions'])
    expect(await response.json()).toMatchObject({ subscription: { plan: 'free' }, transactions: [{ status: 'paid' }, { status: 'failed' }] })
  })
})
