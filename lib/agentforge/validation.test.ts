import { describe, expect, it } from 'vitest'
import { safeNextPath } from '@/lib/auth/validation'
import { agentCreateSchema, isValidTimezone, profileUpdateSchema, workflowCreateSchema } from './validation'
import { isUuid } from '@/server/agentforge/http'
import { priceForPeriod, pricingPlans } from './pricing'

describe('AgentForge auth and input boundaries', () => {
  it('allows safe local application paths and rejects external redirect targets', () => {
    expect(safeNextPath('/app/agents')).toBe('/app/agents')
    expect(safeNextPath('//evil.example')).toBe('/feed')
    expect(safeNextPath('https://evil.example')).toBe('/feed')
    expect(safeNextPath('/\\evil.example')).toBe('/feed')
  })

  it('accepts profile updates within limits and rejects invalid timezones', () => {
    expect(profileUpdateSchema.safeParse({ display_name: 'Ada Lovelace', timezone: 'Asia/Kolkata', notification_preferences: { email: true, product: false } }).success).toBe(true)
    expect(profileUpdateSchema.safeParse({ display_name: 'x' }).success).toBe(false)
    expect(isValidTimezone('Asia/Kolkata')).toBe(true)
    expect(isValidTimezone('Mars/Olympus')).toBe(false)
  })

  it('validates agent configuration and workflow node references before persistence', () => {
    const workspace = '11111111-1111-4111-8111-111111111111'
    const agentId = '22222222-2222-4222-8222-222222222222'
    expect(agentCreateSchema.safeParse({ workspace_id: workspace, name: 'Support agent', provider: 'openai', execution_limits: { max_steps: 101, timeout_seconds: 60 } }).success).toBe(false)
    expect(workflowCreateSchema.safeParse({ workspace_id: workspace, name: 'Support flow', nodes: [{ id: 'step-1', type: 'agent', label: 'Support', agent_id: agentId, config: {} }], edges: [] }).success).toBe(true)
    expect(isUuid(agentId)).toBe(true)
    expect(isUuid('not-an-id')).toBe(false)
  })
})

describe('AgentForge pricing selector', () => {
  it('shows the provided monthly prices and leaves unapproved annual prices unset', () => {
    expect(priceForPeriod(pricingPlans[0], 'Yearly')).toBe('FREE')
    expect(priceForPeriod(pricingPlans[1], 'Monthly')).toBe('$29.00')
    expect(priceForPeriod(pricingPlans[2], 'Monthly')).toBe('$99.00')
    expect(priceForPeriod(pricingPlans[1], 'Yearly')).toBe('—')
    expect(priceForPeriod(pricingPlans[2], 'Yearly')).toBe('—')
  })
})
