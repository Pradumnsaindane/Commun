import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AddProjectMemberForm, RemoveProjectMemberButton } from '@/components/projects/project-forms'
import { hasSupabaseConfiguration } from '@/lib/env'
import { createClient } from '@/lib/supabase/server'
import { Wordmark } from '@/components/social/wordmark'

const stages: Record<string, string> = { IDEA: 'Idea', BUILDING: 'Building', SHIPPED: 'Shipped', PAUSED: 'Paused' }

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!hasSupabaseConfiguration()) return <main className="cm-product mx-auto max-w-4xl px-5 py-12"><p className="cm-product-eyebrow">PROJECT DATA / NOT CONNECTED</p><h1>Project details are temporarily unavailable.</h1><p>Connect the Commun Supabase project to load public and private project records.</p><Link href="/projects">Back to Projects</Link></main>
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: project, error } = await supabase.from('community_projects').select('id,owner_id,title,slug,summary,description,repository_url,website_url,visibility,status,created_at,updated_at').eq('id', id).maybeSingle()
  if (!project) {
    if (error?.code === '42P01' || error?.code === 'PGRST205') return <main className="cm-product mx-auto max-w-4xl px-5 py-12"><p className="cm-product-eyebrow">DATABASE SETUP REQUIRED</p><h1>Project spaces are not installed yet.</h1><p>Apply the Commun project migration to Supabase and try again.</p><Link href="/projects">Back to Projects</Link></main>
    if (error) return <main className="cm-product mx-auto max-w-4xl px-5 py-12"><p className="cm-product-eyebrow">PROJECT DATA / UNAVAILABLE</p><h1>Project details could not be loaded.</h1><p>The project data service is temporarily unavailable. Try again in a moment.</p><Link href="/projects">Back to Projects</Link></main>
    notFound()
  }

  const { data: memberRows } = await supabase.from('community_project_members').select('user_id,role,joined_at').eq('project_id', project.id).order('joined_at')
  const memberIds = [...new Set((memberRows ?? []).map((member) => member.user_id))]
  const { data: profiles } = memberIds.length ? await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id', memberIds) : { data: [] as { id: string; display_name: string; username: string | null; avatar_url: string | null }[] }
  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]))
  const isOwner = user?.id === project.owner_id
  const isMember = user ? memberIds.includes(user.id) : false

  return <main className="cm-product workspace-enter mx-auto w-full max-w-6xl space-y-8 px-5 py-8 sm:px-8">
    <div className="cm-product-nav"><Link href="/" aria-label="Commun.dev home"><Wordmark /></Link><nav aria-label="Community navigation"><Link href="/explore">Community</Link><Link href="/learning">Learning</Link>{user ? <Link href="/feed">Your feed</Link> : <Link href={`/login?next=${encodeURIComponent(`/projects/${id}`)}`}>Sign in</Link>}</nav></div>
    <Link href="/projects" className="cm-product-back">← All projects</Link>
    <header className="cm-project-detail-head"><div><p className="cm-product-eyebrow">{project.visibility === 'PUBLIC' ? 'PUBLIC PROJECT' : 'PRIVATE PROJECT'} / {stages[project.status] ?? project.status}</p><h1>{project.title}</h1><p className="cm-project-summary">{project.summary}</p></div><div className="cm-project-links">{project.repository_url && <a href={project.repository_url} target="_blank" rel="noopener noreferrer">Repository ↗</a>}{project.website_url && <a href={project.website_url} target="_blank" rel="noopener noreferrer">Project site ↗</a>}</div></header>
    <div className="cm-project-detail-grid"><section className="cm-project-description"><p className="cm-product-eyebrow">THE IDEA</p><div>{project.description || 'The project owner has not added more details yet.'}</div><p className="cm-project-date">Started {new Date(project.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p><Link className="cm-button cm-button--line" href="/compose">Share a code snippet with the community</Link></section>
      <aside className="cm-project-team"><div className="cm-product-section-heading"><div><p className="cm-product-eyebrow">PEOPLE BUILDING THIS</p><h2>Team</h2></div><span>{memberRows?.length ?? 0}</span></div>
        <ul>{(memberRows ?? []).map((member) => { const profile = profileMap.get(member.user_id); const own = member.user_id === user?.id; return <li key={member.user_id}><span className="cm-team-avatar">{(profile?.display_name ?? 'C').slice(0, 1).toUpperCase()}</span><span className="cm-team-person"><b>{profile?.display_name ?? 'Commun developer'}{own ? ' · you' : ''}</b><small>{profile?.username ? `@${profile.username}` : member.role.toLowerCase()}</small></span>{member.role === 'OWNER' ? <span className="cm-team-role">Owner</span> : isOwner ? <RemoveProjectMemberButton projectId={project.id} userId={member.user_id} /> : own ? <RemoveProjectMemberButton projectId={project.id} userId={member.user_id} leave /> : null}</li> })}</ul>
        {isOwner && <AddProjectMemberForm projectId={project.id} />}
        {!isOwner && !isMember && project.visibility === 'PUBLIC' && (user ? <p className="cm-project-join-note">Ask the owner to add your Commun username to the team.</p> : <p className="cm-project-join-note"><Link href={`/register?next=${encodeURIComponent(`/projects/${id}`)}`}>Create a Commun profile</Link> and ask the owner to add you to the team.</p>)}
      </aside></div>
  </main>
}
