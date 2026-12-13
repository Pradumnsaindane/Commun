import { z } from 'zod'

export const agentCreateSchema = z.object({
  workspace_id: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).default(''),
  provider: z.enum(['openai','anthropic','google','custom']),
  model: z.string().trim().max(120).default(''),
  instructions: z.string().max(20000).default(''),
  tools: z.array(z.object({ id: z.string().min(1).max(80), enabled: z.boolean().default(true) }).strict()).max(30).default([]),
  memory: z.object({ strategy: z.enum(['none','session','workspace']), max_tokens: z.number().int().min(0).max(100000).optional() }).strict().default({ strategy: 'none' }),
  environment: z.enum(['development','staging','production']).default('development'),
  execution_limits: z.object({ max_steps: z.number().int().min(1).max(100), timeout_seconds: z.number().int().min(5).max(1800) }).strict().default({ max_steps: 10, timeout_seconds: 120 }),
}).strict()

export const agentUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  provider: z.enum(['openai','anthropic','google','custom']).optional(),
  model: z.string().trim().max(120).optional(),
  instructions: z.string().max(20000).optional(),
  tools: agentCreateSchema.shape.tools.optional(),
  memory: agentCreateSchema.shape.memory.optional(),
  environment: z.enum(['development','staging','production']).optional(),
  execution_limits: agentCreateSchema.shape.execution_limits.optional(),
}).strict()

export const workflowNodeSchema = z.object({ id: z.string().trim().min(1).max(80), type: z.enum(['agent','condition','input','output']), label: z.string().trim().min(1).max(100), agent_id: z.string().uuid().optional(), config: z.record(z.string(), z.unknown()).default({}) }).strict()
export const workflowEdgeSchema = z.object({ id: z.string().trim().min(1).max(80), source: z.string().trim().min(1).max(80), target: z.string().trim().min(1).max(80), condition: z.string().max(300).optional() }).strict()
export const workflowCreateSchema = z.object({ workspace_id: z.string().uuid(), name: z.string().trim().min(2).max(120), description: z.string().trim().max(1000).default(''), nodes: z.array(workflowNodeSchema).max(100).default([]), edges: z.array(workflowEdgeSchema).max(200).default([]) }).strict()
export const workflowUpdateSchema = z.object({ name: z.string().trim().min(2).max(120).optional(), description: z.string().trim().max(1000).optional(), nodes: z.array(workflowNodeSchema).max(100).optional(), edges: z.array(workflowEdgeSchema).max(200).optional() }).strict()

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(2).max(100).optional(),
  company: z.string().trim().max(160).nullable().optional(),
  biography: z.string().trim().max(1000).nullable().optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  notification_preferences: z.object({ email: z.boolean(), product: z.boolean() }).strict().optional(),
}).strict()

export function isValidTimezone(timezone: string) {
  try { new Intl.DateTimeFormat('en', { timeZone: timezone }); return true }
  catch { return false }
}
