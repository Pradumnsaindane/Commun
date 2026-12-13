import { z } from 'zod'
import { toResponse, failure } from '@/server/http/result'
import { addCommunityProjectMember } from '@/server/modules/projects/service'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.string().uuid().safeParse(id).success) return toResponse(failure('Project not found.', 404))
  return toResponse(await addCommunityProjectMember(id, request))
}
