import { describe, expect, it } from 'vitest'
import {
  profileCreationSchema,
  profileUpdateSchema,
  finalizeProfileSchema,
  normalizeGithub,
  normalizeUrl,
  PROFILE_NEW_COLUMNS,
} from './profile'

describe('Profile-First Open Community Validation', () => {
  it('validates a complete 5-field profile creation payload', () => {
    const input = {
      displayName: 'Pradumn Saindane',
      username: 'pradumn',
      email: 'pradumn@example.com',
      bio: 'Principal SaaS Architect and Engineer',
      technicalBackground: 'TypeScript, Next.js, Node.js, PostgreSQL, Cloud Infrastructure',
    }

    const result = profileCreationSchema.safeParse(input)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.displayName).toBe('Pradumn Saindane')
      expect(result.data.username).toBe('pradumn')
      expect(result.data.email).toBe('pradumn@example.com')
      expect(result.data.bio).toBe('Principal SaaS Architect and Engineer')
      expect(result.data.technicalBackground).toBe(
        'TypeScript, Next.js, Node.js, PostgreSQL, Cloud Infrastructure'
      )
    }
  })

  it('rejects invalid handles or display names', () => {
    // Too short handle
    expect(
      profileCreationSchema.safeParse({
        displayName: 'Pradumn',
        username: 'ab',
        email: 'test@example.com',
      }).success
    ).toBe(false)

    // Invalid characters in handle
    expect(
      profileCreationSchema.safeParse({
        displayName: 'Pradumn',
        username: 'pradumn!bad',
        email: 'test@example.com',
      }).success
    ).toBe(false)

    // Missing display name
    expect(
      profileCreationSchema.safeParse({
        displayName: '',
        username: 'pradumn',
        email: 'test@example.com',
      }).success
    ).toBe(false)
  })

  it('rejects invalid emails', () => {
    expect(
      profileCreationSchema.safeParse({
        displayName: 'Pradumn',
        username: 'pradumn',
        email: 'not-an-email',
      }).success
    ).toBe(false)
  })

  it('includes email and technical_background in PROFILE_NEW_COLUMNS for safe migration retry', () => {
    expect(PROFILE_NEW_COLUMNS).toContain('email')
    expect(PROFILE_NEW_COLUMNS).toContain('technical_background')
  })

  it('normalizes links and github profiles safely', () => {
    expect(normalizeUrl('example.com')).toBe('https://example.com/')
    expect(normalizeUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeGithub('pradumn')).toBe('https://github.com/pradumn')
    expect(normalizeGithub('@pradumn')).toBe('https://github.com/pradumn')
  })
})
