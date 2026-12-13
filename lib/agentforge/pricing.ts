export type BillingPeriod = 'Monthly' | 'Yearly'
export type PricingPlan = { name: string; price: string; yearlyPrice: string | null; description: string; action: string; popular?: boolean; items: string[] }

export const pricingPlans: PricingPlan[] = [
  { name: 'Free', price: 'FREE', yearlyPrice: 'FREE', description: 'Local development and prototyping', action: 'Get Started', items: ['Single agent execution', 'Local runtime environment', 'Community support', 'Basic monitoring dashboard'] },
  { name: 'Pro', price: '$29.00', yearlyPrice: null, description: 'Advanced orchestration tools for serious builders', action: 'Start Pro Trial', popular: true, items: ['Unlimited agents', 'Cloud and local execution', 'Priority support', 'Advanced orchestration tools', 'Multi-agent pipelines', 'Custom integrations'] },
  { name: 'Team', price: '$99.00', yearlyPrice: null, description: 'Collaboration and deployment at scale', action: 'Contact Sales', items: ['Everything in Pro', 'Shared workspaces', 'Role-based access control', 'Deployment pipelines', 'SLA guarantees', 'Dedicated support'] },
]

export function priceForPeriod(plan: PricingPlan, period: BillingPeriod) {
  return period === 'Monthly' ? plan.price : plan.yearlyPrice ?? '—'
}
