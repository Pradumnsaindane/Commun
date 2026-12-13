import { toResponse } from '@/server/http/result'
import { createCommunityProject } from '@/server/modules/projects/service'

export async function POST(request: Request) {
  return toResponse(await createCommunityProject(request))
}
