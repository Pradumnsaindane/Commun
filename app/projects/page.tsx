import Link from 'next/link'
import { hasSupabaseConfiguration } from '@/lib/env'
import { createClient } from '@/lib/supabase/server'
import { CreateProjectForm } from '@/components/projects/project-forms'
import { Wordmark } from '@/components/social/wordmark'

const stages: Record<string, string> = { IDEA: 'Idea', BUILDING: 'Building', SHIPPED: 'Shipped', PAUSED: 'Paused' }

function SetupNotice() {
  return <section className="cm-product-notice" role="status"><p className="cm-product-eyebrow">SUPABASE SETUP REQUIRED</p><h2>Project spaces need a connected database.</h2><p>Configure the Commun Supabase URL and public key, then apply <code>supabase/migrations/20261213120000_commun_projects.sql</code> and reload this page.</p></section>
}

export default async function ProjectsPage() {
  if (!hasSupabaseConfiguration()) return <main className="cm-product mx-auto w-full max-w-6xl space-y-8 px-5 py-8 sm:px-8"><div className="cm-product-nav"><Link href="/" aria-label="Commun.dev home"><Wordmark /></Link><nav aria-label="Community navigation"><Link href="/explore">Community</Link><Link href="/learning">Learning</Link><Link href="/login?next=/projects">Sign in</Link></nav></div><header className="cm-product-header"><div><p className="cm-product-eyebrow">COMMUN / BUILD TOGETHER</p><h1>Projects</h1><p>See what developers are making. Share your idea and bring a team together around it.</p></div></header><SetupNotice /></main>
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: projects, error }, { data: memberships }] = await Promise.all([
    supabase.from('community_projects').select('id,owner_id,title,slug,summary,visibility,status,updated_at').order('updated_at', { ascending: false }).limit(100),
    user ? supabase.from('community_project_members').select('project_id,role').eq('user_id', user.id) : Promise.resolve({ data: [] as { project_id: string; role: string }[] }),
  ])

  const missingSchema = error?.code === '42P01' || error?.code === 'PGRST205' || error?.code === 'PGRST200'
  const rows = projects ?? []
  const memberProjectIds = new Set((memberships ?? []).map((item) => item.project_id))
  const yourProjects = user ? rows.filter((project) => project.owner_id === user.id || memberProjectIds.has(project.id)) : []
  const otherProjects = rows.filter((project) => project.visibility === 'PUBLIC' && (!user || (!memberProjectIds.has(project.id) && project.owner_id !== user.id)))
  const projectIds = rows.map((project) => project.id)
  const { data: memberCounts } = projectIds.length ? await supabase.from('community_project_members').select('project_id').in('project_id', projectIds) : { data: [] as { project_id: string }[] }
  const counts = new Map<string, number>()
  for (const member of memberCounts ?? []) counts.set(member.project_id, (counts.get(member.project_id) ?? 0) + 1)
  const { data: profile } = user ? await supabase.from('profiles').select('status').eq('id', user.id).maybeSingle() : { data: null }

  return <main className="cm-product workspace-enter mx-auto w-full max-w-6xl space-y-10 px-5 py-8 sm:px-8">
    <div className="cm-product-nav"><Link href="/" aria-label="Commun.dev home"><Wordmark /></Link><nav aria-label="Community navigation"><Link href="/explore">Community</Link><Link href="/learning">Learning</Link>{user ? <Link href="/feed">Your feed</Link> : <Link href="/login?next=/projects">Sign in</Link>}</nav></div>
    <header className="cm-product-header"><div><p className="cm-product-eyebrow">COMMUN / BUILD TOGETHER</p><h1>Projects</h1><p>See what developers are making. Share your idea and bring a team together around it.</p></div><Link className="cm-button cm-button--dark" href={user ? '#new-project' : '/register?next=%2Fprojects%23new-project'}>Start a project <span aria-hidden="true">+</span></Link></header>
    {missingSchema ? <SetupNotice /> : error ? <section className="cm-product-notice" role="alert"><h2>Projects could not load.</h2><p>Check the database connection and try again.</p></section> : <>
      {user && <section aria-labelledby="your-projects-heading"><div className="cm-product-section-heading"><div><p className="cm-product-eyebrow">YOUR WORKSPACE</p><h2 id="your-projects-heading">Your projects</h2></div><span>{yourProjects.length} project{yourProjects.length === 1 ? '' : 's'}</span></div>
        {yourProjects.length ? <ProjectList projects={yourProjects} counts={counts} /> : <div className="cm-product-empty"><h3>Nothing in your workspace yet.</h3><p>Start with the idea you keep coming back to. Add a repository and bring other Commun members onto the team.</p><a href="#new-project">Create the first project →</a></div>}
      </section>}
      <section aria-labelledby="discover-projects-heading"><div className="cm-product-section-heading"><div><p className="cm-product-eyebrow">OPEN TO THE COMMUNITY</p><h2 id="discover-projects-heading">Projects to explore</h2></div><span>{otherProjects.length} public</span></div>
        {otherProjects.length ? <ProjectList projects={otherProjects} counts={counts} /> : <div className="cm-product-empty"><h3>Public projects will show up here.</h3><p>When someone shares a project, this is where other developers can find it and join the conversation.</p><Link href="/explore">Read community posts →</Link></div>}
      </section>
      <section id="new-project" className="cm-product-create"><div><p className="cm-product-eyebrow">NEW PROJECT</p><h2>Give the idea a home.</h2><p>Start a public project to find collaborators, or keep it private for the team you already have.</p></div>{profile?.status === 'ACTIVE' ? <CreateProjectForm /> : user ? <div className="cm-product-empty"><h3>Finish your profile before starting a project.</h3><Link href="/onboarding">Complete your profile →</Link></div> : <div className="cm-product-empty"><h3>Make a Commun profile to create a project.</h3><p>Then add a summary, repo link, current stage, and teammates.</p><Link href="/register?next=%2Fprojects%23new-project">Create your profile →</Link></div>}</section>
    </>}
  </main>
}

function ProjectList({ projects, counts }: { projects: { id: string; title: string; slug: string; summary: string; visibility: string; status: string; updated_at: string }[]; counts: Map<string, number> }) {
  return <div className="cm-project-grid">{projects.map((project) => <article className="cm-project-card" key={project.id}><div className="cm-project-card-top"><span>{stages[project.status] ?? project.status}</span><span>{project.visibility === 'PUBLIC' ? 'Public' : 'Private'}</span></div><h3><Link href={`/projects/${project.id}`}>{project.title}</Link></h3><p>{project.summary}</p><div className="cm-project-card-bottom"><span>{counts.get(project.id) ?? 1} team member{(counts.get(project.id) ?? 1) === 1 ? '' : 's'}</span><Link href={`/projects/${project.id}`}>Open project →</Link></div></article>)}</div>
}
