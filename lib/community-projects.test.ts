import { describe, expect, it } from 'vitest'
import { addCommunityProjectMemberSchema, communityProjectSlug, createCommunityProjectSchema } from './community-projects'

describe('Commun project inputs', () => {
  it('trims and validates a project before it reaches the database', () => {
    const result = createCommunityProjectSchema.safeParse({
      title: '  Local Dev Notes  ',
      summary: 'A shared collection of useful local development tips.',
      description: '',
      repositoryUrl: 'https://github.com/commun/local-dev-notes',
      websiteUrl: '',
      visibility: 'PUBLIC',
      status: 'BUILDING',
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.title).toBe('Local Dev Notes')
      expect(result.data.websiteUrl).toBeUndefined()
    }
  })

  it('rejects insecure project links and invalid team names', () => {
    expect(createCommunityProjectSchema.safeParse({
      title: 'Project Name',
      summary: 'This summary has enough characters.',
      repositoryUrl: 'http://example.com/repository',
    }).success).toBe(false)
    expect(addCommunityProjectMemberSchema.safeParse({ username: '../other-user' }).success).toBe(false)
  })

  it('normalizes member usernames and creates URL-safe slugs', () => {
    expect(addCommunityProjectMemberSchema.parse({ username: 'Build_Together' }).username).toBe('build_together')
    expect(addCommunityProjectMemberSchema.parse({ username: 'Bob-Local' }).username).toBe('bob-local')
    expect(communityProjectSlug('Build Together!')).toMatch(/^build-together-[a-f0-9]{8}$/)
  })
})
