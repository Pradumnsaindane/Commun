import { z } from 'zod'
import { failure, toResponse } from '@/server/http/result'
import { removeCommunityProjectMember } from '@/server/modules/projects/service'

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; userId: string }> }) {
  const { id, userId } = await params
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(userId).success) {
    return toResponse(failure('Team member not found.', 404))
  }
  return toResponse(await removeCommunityProjectMember(id, userId))
}
