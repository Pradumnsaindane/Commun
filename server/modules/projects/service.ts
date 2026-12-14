import { getRequestContext, isActiveProfile } from '@/server/http/auth'
import { enforceRateLimit, requestKey } from '@/lib/rate-limit'
import { addCommunityProjectMemberSchema, communityProjectSlug, createCommunityProjectSchema } from '@/lib/community-projects'
import { rateLimitFailure } from '@/server/http/rate-limit'
import { failure, success } from '@/server/http/result'
import { readJson } from '@/server/http/response'

const privateHeaders = { 'cache-control': 'private, no-store' }

export async function createCommunityProject(request: Request) {
  const { supabase, user } = await getRequestContext()
  if (!user) return failure('Sign in to create a project.', 401)
  if (!user.email_confirmed_at) return failure('Verify your email before creating a project.', 403)

  const rate = await enforceRateLimit(requestKey(request, user.id), 'community-projects', 5, '10 m')
  const rateError = rateLimitFailure(rate, 'You have created projects too quickly. Try again in a few minutes.')
  if (rateError) return rateError
  if (!rate.available) return failure('Project creation is temporarily unavailable. Please retry shortly.', 503)
  if (!rate.success) return failure('You have created projects too quickly. Try again in a few minutes.', 429)

  const parsed = createCommunityProjectSchema.safeParse(await readJson(request))
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? 'Check the project details.', 422)

  const { data: profile } = await supabase.from('profiles').select('status').eq('id', user.id).maybeSingle()
  if (!isActiveProfile(profile)) return failure('Complete your profile before creating a project.', 403)

  const input = parsed.data
  const project = {
    id: crypto.randomUUID(),
    owner_id: user.id,
    title: input.title,
    slug: communityProjectSlug(input.title),
    summary: input.summary,
    description: input.description,
    repository_url: input.repositoryUrl ?? null,
    website_url: input.websiteUrl ?? null,
    visibility: input.visibility,
    status: input.status,
  }
  const { error } = await supabase.from('community_projects').insert(project)

  if (error) return failure('Unable to save this project. Please try again.', 500)
  return success({ project: { id: project.id, slug: project.slug } }, 201, privateHeaders)
}

export async function addCommunityProjectMember(projectId: string, request: Request) {
  const { supabase, user } = await getRequestContext()
  if (!user) return failure('Sign in to manage project members.', 401)
  if (!user.email_confirmed_at) return failure('Verify your email before managing project members.', 403)

  const rate = await enforceRateLimit(requestKey(request, user.id), 'community-project-members', 12, '10 m')
  const rateError = rateLimitFailure(rate, 'You are adding members too quickly. Try again shortly.')
  if (rateError) return rateError
  if (!rate.available) return failure('Team changes are temporarily unavailable. Please retry shortly.', 503)
  if (!rate.success) return failure('You are adding members too quickly. Try again shortly.', 429)

  const parsed = addCommunityProjectMemberSchema.safeParse(await readJson(request))
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? 'Enter a valid username.', 422)

  const { data: project } = await supabase.from('community_projects').select('id,owner_id').eq('id', projectId).maybeSingle()
  if (!project) return failure('Project not found.', 404)
  if (project.owner_id !== user.id) return failure('Only the project owner can add a team member.', 403)

  const { data: member } = await supabase.from('profiles').select('id,status').eq('username', parsed.data.username).maybeSingle()
  if (!member || member.status !== 'ACTIVE') return failure('No active Commun profile has that username.', 404)
  if (member.id === user.id) return failure('You already own this project.', 422)

  const { error } = await supabase.from('community_project_members').insert({ project_id: projectId, user_id: member.id, role: 'MEMBER' })
  if (error?.code === '23505') return failure('That developer is already on this team.', 409)
  if (error) return failure('Unable to add that team member. Please try again.', 500)
  return success({ added: true }, 201, privateHeaders)
}

export async function removeCommunityProjectMember(projectId: string, targetUserId: string) {
  const { supabase, user } = await getRequestContext()
  if (!user) return failure('Sign in to manage project members.', 401)

  const { data: project } = await supabase.from('community_projects').select('id,owner_id').eq('id', projectId).maybeSingle()
  if (!project) return failure('Project not found.', 404)

  const { data: member } = await supabase.from('community_project_members').select('user_id,role').eq('project_id', projectId).eq('user_id', targetUserId).maybeSingle()
  if (!member) return failure('Team member not found.', 404)
  if (member.role === 'OWNER') return failure('The project owner cannot be removed. Delete the project to close this team.', 422)
  if (project.owner_id !== user.id && targetUserId !== user.id) return failure('Only the project owner can remove another member.', 403)

  const { error } = await supabase.from('community_project_members').delete().eq('project_id', projectId).eq('user_id', targetUserId)
  if (error) return failure('Unable to remove this team member.', 500)
  return success(null, 204, privateHeaders)
}
