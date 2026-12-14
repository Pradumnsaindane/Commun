import { describe, expect, it, vi } from 'vitest'
import {
  profileCreationSchema,
  profileUpdateSchema,
  PROFILE_NEW_COLUMNS,
} from './profile'
import {
  createOrFinalizeProfile,
  getOwnProfile,
  updateOwnProfile,
} from '@/server/modules/profiles/service'
import {
  createPost,
  updatePost,
  deletePost,
} from '@/server/modules/posts/service'
import * as authContext from '@/server/http/auth'
import * as profileRepo from '@/server/repositories/profiles'
import * as postRepo from '@/server/repositories/posts'

describe('Dual-Identity RLS & Ownership Verification', () => {
  const userA = {
    id: '11111111-1111-4111-a111-111111111111',
    email: 'user-a@example.com',
    email_confirmed_at: '2026-12-14T00:00:00.000Z',
    role: 'authenticated',
    app_metadata: { provider: 'anonymous' },
  }

  const userB = {
    id: '22222222-2222-4222-b222-222222222222',
    email: 'user-b@example.com',
    role: 'authenticated',
    app_metadata: { provider: 'anonymous' },
  }

  it('User A creates a profile and private contact email is segregated', async () => {
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'profiles') {
          return {
            select: vi.fn().mockReturnThis(),
            ilike: vi.fn().mockReturnThis(),
            limit: vi.fn().mockReturnThis(),
            neq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            upsert: vi.fn().mockReturnThis(),
          }
        }
        if (table === 'profile_private_contacts') {
          return {
            upsert: vi.fn().mockReturnThis(),
            select: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: userA.id, email: 'user-a-contact@example.com' },
              error: null,
            }),
          }
        }
        return {}
      }),
    }

    vi.spyOn(authContext, 'getRequestContext').mockResolvedValue({
      supabase: mockSupabase as any,
      user: userA as any,
    })

    const upsertSpy = vi.spyOn(profileRepo, 'upsertProfileWithWriter').mockResolvedValue({
      data: {
        id: userA.id,
        username: 'usera',
        status: 'ACTIVE',
      },
      error: null,
    } as any)

    const privateContactSpy = vi.spyOn(profileRepo, 'upsertPrivateContact').mockResolvedValue({
      data: { id: userA.id, email: 'user-a-contact@example.com' },
      error: null,
    } as any)

    const req = new Request('http://localhost/api/v1/profiles/finalize', {
      method: 'POST',
      body: JSON.stringify({
        displayName: 'User A',
        username: 'usera',
        email: 'user-a-contact@example.com',
        bio: 'Hello from User A',
        technicalBackground: 'React, TypeScript',
      }),
    })

    const res = await createOrFinalizeProfile(req)
    expect(res.status).toBe(200)

    // Verify public profile payload does NOT contain email in table write
    const profilePayloadWritten = upsertSpy.mock.calls[0][1] as any
    expect(profilePayloadWritten.id).toBe(userA.id)
    expect(profilePayloadWritten.username).toBe('usera')
    expect(profilePayloadWritten.email).toBeUndefined()

    // Verify private contact table isolated email write
    expect(privateContactSpy).toHaveBeenCalledWith(
      expect.anything(),
      userA.id,
      'user-a-contact@example.com'
    )
  })

  it('User B CANNOT edit User A profile', async () => {
    // Session is User B
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        return {
          select: vi.fn().mockReturnThis(),
          ilike: vi.fn().mockReturnThis(),
          limit: vi.fn().mockReturnThis(),
          neq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        }
      }),
    }

    vi.spyOn(authContext, 'getRequestContext').mockResolvedValue({
      supabase: mockSupabase as any,
      user: userB as any,
    })

    // Profile update attempts to execute for userB.id, NOT userA.id
    const updateSpy = vi.spyOn(profileRepo, 'updateProfileById').mockResolvedValue({
      data: { id: userB.id, username: 'userb' },
      error: null,
    } as any)

    const req = new Request('http://localhost/api/v1/profiles', {
      method: 'PATCH',
      body: JSON.stringify({
        displayName: 'Malicious Update Attempt',
      }),
    })

    const res = await updateOwnProfile(req)
    expect(res.status).toBe(200)

    // The repository MUST be called with userB's verified auth ID, NEVER userA's ID
    expect(updateSpy).toHaveBeenCalledWith(
      expect.anything(),
      userB.id,
      expect.objectContaining({ display_name: 'Malicious Update Attempt' })
    )
    expect(updateSpy).not.toHaveBeenCalledWith(expect.anything(), userA.id, expect.anything())
  })

  it('User A publishes a post successfully with server-verified session', async () => {
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'profiles') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({ data: { status: 'ACTIVE' }, error: null }),
          }
        }
        if (table === 'posts') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            neq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          }
        }
        return {}
      }),
    }

    vi.spyOn(authContext, 'getRequestContext').mockResolvedValue({
      supabase: mockSupabase as any,
      user: userA as any,
    })

    const insertPostSpy = vi.spyOn(postRepo, 'insertPost').mockResolvedValue({
      data: {
        id: 'post-100',
        author_id: userA.id,
        title: 'Post by User A',
        slug: 'post-by-user-a',
        status: 'PUBLISHED',
      },
      error: null,
    } as any)

    vi.spyOn(postRepo, 'insertPostTopics').mockResolvedValue([] as any)

    const req = new Request('http://localhost/api/v1/posts', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Post by User A',
        body: 'This is an article written by User A with sufficient length for testing.',
        excerpt: 'Short excerpt',
        status: 'PUBLISHED',
        accessLevel: 'FREE',
        topicIds: [],
      }),
    })

    const res = await createPost(req)
    expect(res.status).toBe(201)

    // Verify post author_id is anchored to userA.id
    expect(insertPostSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ author_id: userA.id, title: 'Post by User A' })
    )
  })

  it('User B CANNOT edit User A post', async () => {
    // Current authenticated session is User B
    vi.spyOn(authContext, 'getRequestContext').mockResolvedValue({
      supabase: {} as any,
      user: userB as any,
    })

    // Post exists and is owned by User A
    vi.spyOn(postRepo, 'findPostSlugOwner').mockResolvedValue({
      data: {
        id: 'post-100',
        author_id: userA.id,
        status: 'PUBLISHED',
      },
      error: null,
    } as any)

    const updatePostSpy = vi.spyOn(postRepo, 'updatePostById')

    const req = new Request('http://localhost/api/v1/posts/post-by-user-a', {
      method: 'PATCH',
      body: JSON.stringify({
        title: 'Tampered Title',
        body: 'Tampered content',
        excerpt: 'Tampered',
        status: 'PUBLISHED',
        accessLevel: 'FREE',
        topicIds: [],
      }),
    })

    const res = await updatePost('post-by-user-a', req)
    expect(res.status).toBe(403)
    if (!res.ok) {
      expect(res.error).toBe('You cannot edit this article.')
    }
    expect(updatePostSpy).not.toHaveBeenCalled()
  })

  it('User B CANNOT delete User A post', async () => {
    // Current authenticated session is User B
    vi.spyOn(authContext, 'getRequestContext').mockResolvedValue({
      supabase: {} as any,
      user: userB as any,
    })

    // Post belongs to User A
    vi.spyOn(postRepo, 'findPostSlugOwner').mockResolvedValue({
      data: {
        id: 'post-100',
        author_id: userA.id,
        status: 'PUBLISHED',
      },
      error: null,
    } as any)

    const res = await deletePost('post-by-user-a')
    expect(res.status).toBe(403)
    if (!res.ok) {
      expect(res.error).toBe('You cannot delete this article.')
    }
  })

  it('Unauthenticated requests are rejected for write actions', async () => {
    vi.spyOn(authContext, 'getRequestContext').mockResolvedValue({
      supabase: {} as any,
      user: null,
    })

    const req = new Request('http://localhost/api/v1/posts', {
      method: 'POST',
      body: JSON.stringify({ title: 'Anonymous unauthenticated' }),
    })

    const res = await createPost(req)
    expect(res.status).toBe(401)
  })
})
