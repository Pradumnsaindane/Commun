import { z } from 'zod'

const httpsUrl = z.preprocess(
  (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().url().max(2048).refine((value) => value.startsWith('https://'), 'Use a secure https:// URL.').optional()
)

export const createCommunityProjectSchema = z.object({
  title: z.string().trim().min(3).max(100),
  summary: z.string().trim().min(10).max(240),
  description: z.string().trim().max(10_000).default(''),
  repositoryUrl: httpsUrl,
  websiteUrl: httpsUrl,
  visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
  status: z.enum(['IDEA', 'BUILDING', 'SHIPPED', 'PAUSED']).default('IDEA'),
})

export const addCommunityProjectMemberSchema = z.object({
  username: z.string().trim().toLowerCase().min(3).max(30).regex(/^[a-z0-9_-]+$/, 'Enter a valid Commun username.'),
})

export function communityProjectSlug(title: string) {
  const base = title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'project'
  return `${base}-${crypto.randomUUID().slice(0, 8)}`
}
