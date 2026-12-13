'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, FormEvent, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ForgeMark } from './illustrations'

type Workspace = { id: string; name: string; role: 'owner'|'admin'|'member' }
type AppContextValue = { workspace: Workspace | null; workspaces: Workspace[]; loadingWorkspaces: boolean; workspaceError: string; reloadWorkspaces: () => Promise<void>; setWorkspaceId: (id: string) => void }
const WorkspaceContext = createContext<AppContextValue | null>(null)
const navItems = [
  ['overview','Overview'],['agents','Agents'],['workflows','Workflows'],['runs','Runs'],['analytics','Analytics'],['integrations','Integrations'],['team','Team'],['billing','Billing'],['settings','Settings'],['profile','Profile'],
] as const

async function api<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { 'content-type': 'application/json', ...init?.headers } })
  const body = await response.json().catch(() => ({})) as { error?: string }
  if (!response.ok) throw new Error(body.error ?? 'The request could not be completed.')
  return body as T
}

export function AgentForgeAppShell({ children, email, displayName, setupError }: { children: ReactNode; email: string; displayName: string; setupError?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [workspaceId, setWorkspaceIdState] = useState('')
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true)
  const [workspaceError, setWorkspaceError] = useState(setupError ?? '')
  const setWorkspaceId = useCallback((id: string) => {
    setWorkspaceIdState(id)
    try { window.localStorage.setItem('agentforge.workspace', id) } catch {}
  }, [])
  const reloadWorkspaces = useCallback(async () => {
    setLoadingWorkspaces(true)
    setWorkspaceError('')
    try {
      const result = await api<{ workspaces: Workspace[] }>('/api/agentforge/workspaces')
      setWorkspaces(result.workspaces)
      const preferred = (() => { try { return window.localStorage.getItem('agentforge.workspace') ?? '' } catch { return '' } })()
      const next = result.workspaces.find(item => item.id === preferred)?.id ?? (result.workspaces.some(item => item.id === workspaceId) ? workspaceId : result.workspaces[0]?.id ?? '')
      setWorkspaceId(next)
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : 'Workspaces could not be loaded.')
    } finally { setLoadingWorkspaces(false) }
  }, [workspaceId, setWorkspaceId])
  useEffect(() => { const timer = window.setTimeout(() => { void reloadWorkspaces() }, 0); return () => window.clearTimeout(timer) }, [reloadWorkspaces])
  useEffect(() => { const reload = () => { void reloadWorkspaces() }; window.addEventListener('agentforge:workspace-change', reload); return () => window.removeEventListener('agentforge:workspace-change', reload) }, [reloadWorkspaces])
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const current = workspaces.find(item => item.id === workspaceId) ?? null
  const contextValue = useMemo(() => ({ workspace: current, workspaces, loadingWorkspaces, workspaceError, reloadWorkspaces, setWorkspaceId }), [current, workspaces, loadingWorkspaces, workspaceError, reloadWorkspaces, setWorkspaceId])
  const signOut = async () => { await createClient().auth.signOut(); router.push('/'); router.refresh() }
  const title = navItems.find(([slug]) => pathname === `/app/${slug}`)?.[1] ?? 'Overview'
  return <WorkspaceContext.Provider value={contextValue}><div className="agentforge af-app">
    <header className="af-app-top"><Link href="/" className="af-brand"><ForgeMark /><span>AgentForge</span></Link><button className="af-app-menu" onClick={() => setMenuOpen(value => !value)} aria-expanded={menuOpen} aria-controls="af-app-nav">{menuOpen ? 'Close menu' : 'Menu'}</button><div className="af-app-top-right"><label className="af-workspace-select"><span>Workspace</span><select value={workspaceId} onChange={event => setWorkspaceId(event.target.value)} disabled={!workspaces.length}><option value="">{loadingWorkspaces ? 'Loading…' : workspaces.length ? 'Choose workspace' : 'No workspace'}</option>{workspaces.map(item => <option key={item.id} value={item.id}>{item.name} · {item.role}</option>)}</select></label><Link href="/app/profile" className="af-app-user"><span>{displayName.slice(0,1).toUpperCase()}</span><b>{displayName || email}</b></Link><button type="button" className="af-signout" onClick={() => void signOut()}>Sign out</button></div></header>
    <aside className={`af-app-sidebar${menuOpen ? ' is-open' : ''}`} id="af-app-nav"><div className="af-app-side-label">Workspace</div><nav aria-label="Workspace navigation">{navItems.map(([slug,label]) => <Link key={slug} href={`/app/${slug}`} aria-current={pathname === `/app/${slug}` ? 'page' : undefined} onClick={() => setMenuOpen(false)}><span className="af-nav-code">{String(navItems.findIndex(([key]) => key === slug)+1).padStart(2,'0')}</span>{label}</Link>)}</nav><div className="af-app-side-bottom"><Link href="/">← Public site</Link><span>AgentForge · private preview</span></div></aside>
    <main className="af-app-main"><header className="af-app-page-heading"><div><span className="af-kicker">AgentForge / {title}</span><h1>{title}</h1></div><span className="af-app-environment">EARLY ACCESS</span></header>{workspaceError && <div className="af-app-alert" role="alert"><p>{workspaceError}</p><button type="button" onClick={() => void reloadWorkspaces()}>Retry connection</button></div>}{children}</main>
  </div></WorkspaceContext.Provider>
}

function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('AgentForgeWorkspacePage must be rendered inside AgentForgeAppShell.')
  return context
}

function CreateWorkspace() {
  const { reloadWorkspaces, setWorkspaceId } = useWorkspace()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: FormEvent) { event.preventDefault(); setPending(true); setError(''); try { const result = await api<{workspace:{id:string}}>('/api/agentforge/workspaces', { method: 'POST', body: JSON.stringify({ name }) }); setWorkspaceId(result.workspace.id); setName(''); await reloadWorkspaces() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Workspace could not be created.') } finally { setPending(false) } }
  return <section className="af-app-panel af-create-workspace"><span className="af-kicker">Get started</span><h2>Create your first workspace</h2><p>Workspace data is private to its members. You will be the initial owner.</p><form onSubmit={submit}><label htmlFor="workspace-name">Workspace name</label><div><input id="workspace-name" minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} required placeholder="Studio or project name" /><button disabled={pending}>{pending ? 'Creating…' : 'Create workspace'}</button></div></form>{error && <p className="af-app-error" role="alert">{error}</p>}</section>
}

function useResource<T>(url: string) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState('')
  const [loadedAt, setLoadedAt] = useState(0)
  const reload = useCallback(async () => {
    if (!url) { setData(null); setLoading(false); return }
    setLoading(true); setError('')
    try { setData(await api<T>(url)); setLoadedAt(Date.now()) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Data could not be loaded.') }
    finally { setLoading(false) }
  }, [url])
  useEffect(() => { const timer = window.setTimeout(() => { void reload() }, 0); return () => window.clearTimeout(timer) }, [reload])
  return { data, loading, error, loadedAt, reload }
}

function LoadingState() { return <div className="af-app-loading" role="status"><i /><i /><i /><span>Loading workspace data…</span></div> }
function ErrorState({ error, retry }: { error: string; retry: () => void }) { return <div className="af-app-empty af-app-empty--error" role="alert"><h2>Could not load this view.</h2><p>{error}</p><button onClick={retry}>Try again</button></div> }
function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) { return <div className="af-app-empty"><span>NO RECORDS</span><h2>{title}</h2><p>{detail}</p>{action}</div> }

function WorkspaceGate({ children }: { children: (workspace: Workspace) => ReactNode }) {
  const context = useWorkspace()
  if (context.loadingWorkspaces) return <LoadingState />
  if (context.workspaceError) return <ErrorState error={context.workspaceError} retry={() => void context.reloadWorkspaces()} />
  if (!context.workspace) return <CreateWorkspace />
  return <>{children(context.workspace)}</>
}

type Agent = { id: string; workspace_id: string; created_by: string; name: string; description: string; provider: string; model: string; instructions: string; tools: { id: string; enabled: boolean }[]; memory: { strategy: string; max_tokens?: number }; environment: string; execution_limits: { max_steps: number; timeout_seconds: number }; status: string; version: number; created_at: string }
type Workflow = { id: string; workspace_id: string; created_by: string; name: string; description: string; nodes: unknown[]; edges: unknown[]; status: string; version: number; created_at: string; updated_at: string }
type Run = { id: string; agent_id: string | null; workflow_id: string | null; environment: string; status: string; created_at: string; error_message: string | null }

function Overview({ workspace }: { workspace: Workspace }) {
  const { data, loading, error, reload } = useResource<{ agents: Agent[] }>(`/api/agentforge/agents?workspace_id=${workspace.id}`)
  const workflows = useResource<{ workflows: Workflow[] }>(`/api/agentforge/workflows?workspace_id=${workspace.id}`)
  const runs = useResource<{ runs: Run[] }>(`/api/agentforge/runs?workspace_id=${workspace.id}`)
  if (loading || workflows.loading || runs.loading) return <LoadingState />
  if (error || workflows.error || runs.error) return <ErrorState error={error || workflows.error || runs.error} retry={() => { void reload(); void workflows.reload(); void runs.reload() }} />
  const agentRows = data?.agents ?? []
  const runRows = runs.data?.runs ?? []
  return <div className="af-app-content"><div className="af-app-welcome"><div><span className="af-kicker">Your workspace / {workspace.name}</span><h2>Build something worth trusting.</h2><p>Draft agents, compose workflows, and keep every release inspectable.</p></div><Link href="/app/agents" className="af-app-primary">Create an agent</Link></div><div className="af-app-stat-row">{[['Agents',agentRows.length],['Workflows',workflows.data?.workflows.length ?? 0],['Runs',runRows.length],['Active plan','Free']].map(([label,value])=><div key={String(label)}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="af-app-columns"><section className="af-app-panel"><div className="af-app-panel-head"><div><span className="af-kicker">Configuration</span><h2>Recent agents</h2></div><Link href="/app/agents">All agents</Link></div>{agentRows.length ? <ul className="af-app-record-list">{agentRows.slice(0,5).map(agent=><li key={agent.id}><div><b>{agent.name}</b><span>{agent.provider} · {agent.model || 'model not set'}</span></div><em>{agent.status}</em></li>)}</ul> : <EmptyState title="No agents yet" detail="Create a draft agent before connecting a runtime." action={<Link href="/app/agents" className="af-app-inline-link">Create the first agent</Link>} />}</section><section className="af-app-panel"><div className="af-app-panel-head"><div><span className="af-kicker">Execution history</span><h2>Latest runs</h2></div><Link href="/app/runs">Run history</Link></div>{runRows.length ? <ul className="af-app-record-list">{runRows.slice(0,5).map(run=><li key={run.id}><div><b>{run.agent_id ? 'Agent run' : 'Workflow run'}</b><span>{new Date(run.created_at).toLocaleString()}</span></div><em>{run.status}</em></li>)}</ul> : <EmptyState title="No runs recorded" detail="Runs require an installed and configured execution runtime. No sample activity is shown here." />}</section></div><div className="af-app-note">Database-backed workspace · metrics count saved records only · provider execution is disabled until runtime setup.</div></div>
}

function Agents({ workspace }: { workspace: Workspace }) {
  const url = `/api/agentforge/agents?workspace_id=${workspace.id}`
  const { data, loading, error, reload } = useResource<{ agents: Agent[] }>(url)
  const [createOpen, setCreateOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [name, setName] = useState('')
  const [provider, setProvider] = useState('openai')
  const [model, setModel] = useState('')
  const [instructions, setInstructions] = useState('')
  const [notice, setNotice] = useState('')
  async function create(event: FormEvent) { event.preventDefault(); setPending(true); setFormError(''); try { await api('/api/agentforge/agents',{method:'POST',body:JSON.stringify({workspace_id:workspace.id,name,provider,model,instructions})}); setName('');setModel('');setInstructions('');setCreateOpen(false);setNotice('Draft saved to this workspace.');await reload() } catch(cause){setFormError(cause instanceof Error?cause.message:'Agent could not be saved.')}finally{setPending(false)} }
  async function action(agent: Agent, kind: 'archive'|'duplicate'|'delete') { setNotice('');setFormError(''); try { if(kind==='duplicate') await api('/api/agentforge/agents',{method:'POST',body:JSON.stringify({workspace_id:workspace.id,name:`${agent.name} copy`,description:agent.description,provider:agent.provider,model:agent.model,instructions:agent.instructions,tools:agent.tools,memory:agent.memory,environment:agent.environment,execution_limits:agent.execution_limits})}); else if(kind==='archive') await api(`/api/agentforge/agents/${agent.id}`,{method:'POST',body:JSON.stringify({action:'archive'})}); else { if(!window.confirm(`Delete “${agent.name}”? Historical runs can block deletion.`)) return; await api(`/api/agentforge/agents/${agent.id}`,{method:'DELETE'}) } await reload() }catch(cause){setFormError(cause instanceof Error?cause.message:'Agent action failed.')} }
  if (loading) return <LoadingState />
  if (error) return <ErrorState error={error} retry={() => void reload()} />
  return <div className="af-app-content"><div className="af-app-toolbar"><p>Agent definitions are private workspace records. Saving a draft does not call a model.</p><button className="af-app-primary" onClick={() => setCreateOpen(value=>!value)}>{createOpen?'Close':'New agent'}</button></div>{notice&&<p role="status" className="af-app-success">{notice}</p>}{formError&&<p role="alert" className="af-app-error">{formError}</p>}{createOpen&&<section className="af-app-panel"><h2>New agent draft</h2><form className="af-app-form" onSubmit={create}><label>Name<input value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={100} required /></label><div className="af-app-form-row"><label>Model provider<select value={provider} onChange={e=>setProvider(e.target.value)}><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="google">Google</option><option value="custom">Custom adapter</option></select></label><label>Model identifier<input value={model} onChange={e=>setModel(e.target.value)} maxLength={120} placeholder="Provider model ID" /></label></div><label>System instructions<textarea value={instructions} onChange={e=>setInstructions(e.target.value)} maxLength={20000} rows={5} /></label><button className="af-app-primary" disabled={pending}>{pending?'Saving…':'Save draft'}</button></form></section>}{data?.agents.length ? <div className="af-app-table-wrap"><table className="af-app-table"><thead><tr><th>Agent</th><th>Provider / model</th><th>Environment</th><th>Status</th><th>Version</th><th>Actions</th></tr></thead><tbody>{data.agents.map(agent=><tr key={agent.id}><td><b>{agent.name}</b><span>{agent.description||'No description'}</span></td><td>{agent.provider}<span>{agent.model||'Model not set'}</span></td><td>{agent.environment}</td><td>{agent.status}</td><td>v{agent.version}</td><td><div className="af-row-actions"><button onClick={()=>void action(agent,'duplicate')}>Duplicate</button>{workspace.role!=='member'&&agent.status!=='archived'&&<button onClick={()=>void action(agent,'archive')}>Archive</button>}{workspace.role!=='member'&&<button onClick={()=>void action(agent,'delete')}>Delete</button>}</div></td></tr>)}</tbody></table></div> : !createOpen && <EmptyState title="Your agent registry is empty" detail="Create an agent draft to store its provider, instructions, tools, memory, and execution limits." action={<button className="af-app-primary" onClick={()=>setCreateOpen(true)}>Create agent</button>} />}</div>
}

function Workflows({ workspace }: { workspace: Workspace }) {
  const url = `/api/agentforge/workflows?workspace_id=${workspace.id}`
  const { data, loading, error, reload } = useResource<{ workflows: Workflow[]; versions: {id:string;workflow_id:string;version:number;created_at:string}[] }>(url)
  const agents = useResource<{ agents: Agent[] }>(`/api/agentforge/agents?workspace_id=${workspace.id}`)
  const [creating,setCreating]=useState(false),[name,setName]=useState(''),[formError,setFormError]=useState(''),[notice,setNotice]=useState(''),[pending,setPending]=useState(false)
  async function create(event:FormEvent){event.preventDefault();setPending(true);setFormError('');try{await api('/api/agentforge/workflows',{method:'POST',body:JSON.stringify({workspace_id:workspace.id,name,description:'',nodes:[],edges:[]})});setName('');setCreating(false);setNotice('Draft workflow saved. Add steps in the editor before publishing.');await reload()}catch(cause){setFormError(cause instanceof Error?cause.message:'Workflow could not be saved.')}finally{setPending(false)}}
  async function publish(id:string){setFormError('');setNotice('');try{await api(`/api/agentforge/workflows/${id}/publish`,{method:'POST'});setNotice('A versioned workflow snapshot was published.');await reload()}catch(cause){setFormError(cause instanceof Error?cause.message:'Workflow could not be published.')}}
  async function addStep(workflow:Workflow,type:'agent'|'condition') { setFormError(''); setNotice(''); if(type==='agent'&&!agents.data?.agents.length){setFormError('Create an agent before adding an agent step.');return} const id=`${type}-${crypto.randomUUID()}`;const nodes=[...workflow.nodes,{id,type,label:type==='agent'?(agents.data?.agents[0]?.name??'Agent step'):'Condition',...(type==='agent'?{agent_id:agents.data?.agents[0]?.id}:{}),config:{}}];const previous=workflow.nodes.at(-1) as {id?:string}|undefined;const edges=[...(workflow.edges as {id:string;source:string;target:string;condition?:string}[]),...(previous?.id?[{id:`edge-${crypto.randomUUID()}`,source:previous.id,target:id,...(type==='condition'?{condition:'continue'}:{})}]:[])];try{await api(`/api/agentforge/workflows/${workflow.id}`,{method:'PATCH',body:JSON.stringify({nodes,edges})});setNotice('Workflow step and connection saved.');await reload()}catch(cause){setFormError(cause instanceof Error?cause.message:'Workflow step could not be saved.')} }
  if(loading)return <LoadingState />;if(error)return <ErrorState error={error} retry={()=>void reload()} />
  return <div className="af-app-content"><div className="af-app-toolbar"><p>Drafts persist as structured nodes and edges. Publishing saves an immutable version snapshot.</p><button className="af-app-primary" onClick={()=>setCreating(v=>!v)}>New workflow</button></div>{notice&&<p role="status" className="af-app-success">{notice}</p>}{formError&&<p role="alert" className="af-app-error">{formError}</p>}{creating&&<form className="af-app-inline-form" onSubmit={create}><label>Workflow name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={120}/></label><button disabled={pending}>{pending?'Saving…':'Save draft'}</button></form>}{data?.workflows.length? <div className="af-app-table-wrap"><table className="af-app-table"><thead><tr><th>Workflow</th><th>Steps / connections</th><th>Status</th><th>Version</th><th>Last saved</th><th>Actions</th></tr></thead><tbody>{data.workflows.map(item=><tr key={item.id}><td><b>{item.name}</b><span>{item.description||'No description'}</span></td><td>{item.nodes.length} / {item.edges.length}</td><td>{item.status}</td><td>v{item.version}</td><td>{new Date(item.updated_at).toLocaleDateString()}</td><td><div className="af-row-actions"><button className="af-table-action" disabled={workspace.role==='member'||agents.loading} onClick={()=>void addStep(item,'agent')}>Add agent step</button><button className="af-table-action" disabled={workspace.role==='member'} onClick={()=>void addStep(item,'condition')}>Add condition</button><button className="af-table-action" disabled={!item.nodes.length||workspace.role==='member'} onClick={()=>void publish(item.id)}>Publish</button></div></td></tr>)}</tbody></table></div>:!creating&&<EmptyState title="No workflows yet" detail="Save a draft and add agent steps or conditions to create a connected pipeline." action={<button className="af-app-primary" onClick={()=>setCreating(true)}>Create workflow</button>} />}<p className="af-app-note">Workflow records and version snapshots persist. Runtime execution remains unavailable until an adapter is configured.</p></div>
}

function Runs({workspace}:{workspace:Workspace}){
 const {data,loading,error,loadedAt,reload}=useResource<{runs:Run[]}>(`/api/agentforge/runs?workspace_id=${workspace.id}`)
 if(loading)return <LoadingState/>;if(error)return <ErrorState error={error} retry={()=>void reload()}/>
 return <div className="af-app-content"><div className="af-runtime-callout"><span>Execution runtime</span><h2>Run execution is not connected.</h2><p>Agent and workflow definitions save to Supabase. Run, stop, retry, logs, and outputs require the signed AgentForge runtime adapter and server secret.</p><Link href="/app/settings">View environment setup</Link></div>{data?.runs.length?<div className="af-app-table-wrap"><table className="af-app-table"><thead><tr><th>Run</th><th>Target</th><th>Environment</th><th>Status</th><th>Created</th></tr></thead><tbody>{data.runs.map(run=><tr key={run.id}><td>{run.id.slice(0,8)}</td><td>{run.agent_id?'Agent':'Workflow'}</td><td>{run.environment}</td><td>{run.status}</td><td>{new Date(run.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>:<EmptyState title="No run history" detail="This view reads saved run records only. It will show queued, running, completed, failed, or cancelled runs after a trusted runtime is attached."/>}</div>
}

function Analytics({workspace}:{workspace:Workspace}){
 const {data,loading,error,loadedAt,reload}=useResource<{runs:Run[]}>(`/api/agentforge/runs?workspace_id=${workspace.id}`)
 const [range,setRange]=useState('30')
 if(loading)return <LoadingState/>;if(error)return <ErrorState error={error} retry={()=>void reload()}/>
 const rows=(data?.runs??[]).filter(run=>loadedAt-new Date(run.created_at).getTime()<=Number(range)*86400000)
 const success=rows.filter(run=>run.status==='completed').length
 const failed=rows.filter(run=>run.status==='failed').length
 const metrics=[['Executions',rows.length],['Success rate',rows.length?`${Math.round(success/rows.length*100)}%`:'—'],['Latency','—'],['Token use','—'],['Estimated cost','—']]
 return <div className="af-app-content"><div className="af-app-toolbar"><p>Live values come from this workspace’s run records. Unmeasured data remains blank.</p><label className="af-range">Date range<select value={range} onChange={e=>setRange(e.target.value)}><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select></label></div><div className="af-app-stat-row af-app-stat-row--five">{metrics.map(([label,value])=><div key={String(label)}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="af-app-columns"><section className="af-app-panel"><span className="af-kicker">Run outcomes</span><h2>Completed and failed</h2>{rows.length?<div className="af-analytics-bars" role="img" aria-label={`${success} completed and ${failed} failed saved runs`}><div><i style={{height:`${Math.max(4,success/rows.length*100)}%`}}/><span>Completed {success}</span></div><div><i style={{height:`${Math.max(4,failed/rows.length*100)}%`}}/><span>Failed {failed}</span></div></div>:<EmptyState title="No measured run outcomes" detail="No execution data has been recorded yet."/>}</section><section className="af-app-panel"><span className="af-kicker">Cost and usage</span><h2>Awaiting runtime events</h2><p>Latency, token use, model costs, and failure analysis appear when the execution adapter records those values. No sample metrics are used here.</p>{failed>0&&<p className="af-app-error">{failed} failed run records are within this period. Inspect individual run logs when the runtime is configured.</p>}</section></div></div>
}

function Integrations({workspace}:{workspace:Workspace}){
 const {data,loading,error,reload}=useResource<{integrations:{id:string;provider:string;display_name:string;status:string;last_checked_at:string|null}[]}>(`/api/agentforge/integrations?workspace_id=${workspace.id}`)
 if(loading)return <LoadingState/>;if(error)return <ErrorState error={error} retry={()=>void reload()}/>
 return <div className="af-app-content"><p className="af-app-note">Integration credential storage is server-side only. No credentials are collected in this browser until encryption and provider adapters are configured.</p>{data?.integrations.length?<div className="af-app-table-wrap"><table className="af-app-table"><thead><tr><th>Provider</th><th>Status</th><th>Last checked</th><th>Action</th></tr></thead><tbody>{data.integrations.map(item=><tr key={item.id}><td>{item.display_name}<span>{item.provider}</span></td><td>{item.status}</td><td>{item.last_checked_at?new Date(item.last_checked_at).toLocaleString():'Not tested'}</td><td><button disabled className="af-table-action">Adapter unavailable</button></td></tr>)}</tbody></table></div>:<EmptyState title="No connected providers" detail="Connectors will appear when encrypted credential storage and provider-specific health checks are configured."/>}</div>
}

function Team({workspace}:{workspace:Workspace}){
 const {data,loading,error,reload}=useResource<{members:{user_id:string;role:string;profile:{display_name:string;company:string|null}|null}[];invites:{id:string;email:string;role:string;expires_at:string;accepted_at:string|null}[]}>(`/api/agentforge/team?workspace_id=${workspace.id}`)
 const [email,setEmail]=useState(''),[role,setRole]=useState('member'),[inviteLink,setInviteLink]=useState(''),[message,setMessage]=useState(''),[issue,setIssue]=useState(''),[pending,setPending]=useState(false)
 useEffect(()=>{const token=new URLSearchParams(window.location.hash.slice(1)).get('invite');if(!token)return;let active=true;void api<{workspace_id:string}>('/api/agentforge/team/invites',{method:'PUT',body:JSON.stringify({token})}).then(result=>{if(active){try{window.localStorage.setItem('agentforge.workspace',result.workspace_id)}catch{};window.history.replaceState({},'',`/app/team`);window.dispatchEvent(new Event('agentforge:workspace-change'));setMessage('Invitation accepted. The invited workspace is now selected.');void reload()}}).catch(cause=>{if(active)setIssue(cause instanceof Error?cause.message:'Invitation could not be accepted.')});return()=>{active=false}},[workspace.id,reload])
 async function invite(event:FormEvent){event.preventDefault();setPending(true);setIssue('');setMessage('');setInviteLink('');try{const result=await api<{invitePath:string;delivery:string}>('/api/agentforge/team/invites',{method:'POST',body:JSON.stringify({workspace_id:workspace.id,email,role})});setInviteLink(`${window.location.origin}${result.invitePath}`);setMessage('Invitation created. Copy the link and share it securely; email delivery is not configured.');setEmail('');await reload()}catch(cause){setIssue(cause instanceof Error?cause.message:'Invitation could not be created.')}finally{setPending(false)}}
 if(loading)return <LoadingState/>;if(error)return <ErrorState error={error} retry={()=>void reload()}/>
 return <div className="af-app-content"><div className="af-app-columns"><section className="af-app-panel"><span className="af-kicker">Workspace members</span><h2>{data?.members.length??0} people</h2>{data?.members.length?<ul className="af-app-record-list">{data.members.map(member=><li key={member.user_id}><div><b>{member.profile?.display_name??'AgentForge member'}</b><span>{member.profile?.company??'No company set'}</span></div><em>{member.role}</em></li>)}</ul>:<EmptyState title="No members found" detail="Workspace membership data could not be listed."/>}</section><section className="af-app-panel"><span className="af-kicker">Invitations</span><h2>Invite by secure link</h2><p>Links expire after seven days and only work for the invited, verified email. Delivery must be handled manually until SMTP is configured.</p>{workspace.role!=='member'?<form className="af-app-form" onSubmit={invite}><label>Email address<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required maxLength={320}/></label><label>Permission<select value={role} onChange={e=>setRole(e.target.value)}><option value="member">Member</option><option value="admin">Admin</option></select></label><button className="af-app-primary" disabled={pending}>{pending?'Creating…':'Create invite link'}</button></form>:<p className="af-app-note">Only owners and admins can create invitations.</p>}{message&&<p role="status" className="af-app-success">{message}</p>}{issue&&<p role="alert" className="af-app-error">{issue}</p>}{inviteLink&&<label className="af-app-invite-link">Copy invitation link<input readOnly value={inviteLink} onFocus={event=>event.currentTarget.select()}/></label>}{data?.invites.length? <div className="af-app-invites">{data.invites.map(invite=><p key={invite.id}><b>{invite.email}</b><span>{invite.role} · {invite.accepted_at?'accepted':`expires ${new Date(invite.expires_at).toLocaleDateString()}`}</span></p>)}</div>:null}</section></div></div>
}

function Billing({workspace}:{workspace:Workspace}){
 const {data,loading,error,reload}=useResource<{subscription:{plan:string;status:string;billing_period:string|null;current_period_end:string|null;cancel_at_period_end:boolean}|null;transactions:{id:string;created_at:string;invoice_id:string|null;plan:string;amount_minor:number;currency:string;status:string;invoice_url:string|null}[]}>(`/api/agentforge/billing?workspace_id=${workspace.id}`)
 if(loading)return <LoadingState/>;if(error)return <ErrorState error={error} retry={()=>void reload()}/>
 return <div className="af-app-content"><div className="af-runtime-callout"><span>Subscription state</span><h2>{data?.subscription?`${data.subscription.plan} · ${data.subscription.status}`:'Free · no paid subscription'}</h2><p>Live checkout and subscription changes require approved Stripe price IDs, billing terms, and a configured AgentForge webhook. No purchase is completed from this page.</p><Link href="/#pricing">Review proposed plans</Link></div><section className="af-app-panel"><span className="af-kicker">Invoices and transactions</span><h2>Transaction history</h2>{data?.transactions.length?<div className="af-app-table-wrap"><table className="af-app-table"><thead><tr><th>Date</th><th>Invoice</th><th>Plan</th><th>Amount</th><th>Status</th><th>Invoice</th></tr></thead><tbody>{data.transactions.map(tx=><tr key={tx.id}><td>{new Date(tx.created_at).toLocaleDateString()}</td><td>{tx.invoice_id??'—'}</td><td>{tx.plan}</td><td>{(tx.amount_minor/100).toLocaleString(undefined,{style:'currency',currency:tx.currency.toUpperCase()})}</td><td>{tx.status}</td><td>{tx.invoice_url?<a href={tx.invoice_url} target="_blank" rel="noreferrer">Download</a>:'—'}</td></tr>)}</tbody></table></div>:<EmptyState title="No transactions" detail="Only verified billing-provider events appear here. Checkout has not been enabled."/>}</section></div>
}

function Profile({email}:{email:string}){
 const {data,loading,error,reload}=useResource<{profile:{display_name:string;company:string|null;biography:string|null;timezone:string;notification_preferences:{email:boolean;product:boolean}}|null}>('/api/agentforge/profile')
 if(loading)return <LoadingState/>;if(error)return <ErrorState error={error} retry={()=>void reload()}/>
 if(!data?.profile)return <EmptyState title="Profile is unavailable" detail="Your account profile could not be found." action={<button type="button" onClick={()=>void reload()}>Retry</button>}/>
 return <ProfileForm email={email} profile={data.profile}/>
}

function ProfileForm({email,profile}:{email:string;profile:{display_name:string;company:string|null;biography:string|null;timezone:string;notification_preferences:{email:boolean;product:boolean}}}){
 const [displayName,setDisplayName]=useState(profile.display_name),[company,setCompany]=useState(profile.company??''),[biography,setBiography]=useState(profile.biography??''),[timezone,setTimezone]=useState(profile.timezone),[emailNotices,setEmailNotices]=useState(profile.notification_preferences?.email??true),[productNotices,setProductNotices]=useState(profile.notification_preferences?.product??true),[saving,setSaving]=useState(false),[notice,setNotice]=useState(''),[issue,setIssue]=useState('')
 async function save(event:FormEvent){event.preventDefault();setSaving(true);setNotice('');setIssue('');try{const result=await api<{profile:{display_name:string;company:string|null;biography:string|null;timezone:string;notification_preferences:{email:boolean;product:boolean}}}>('/api/agentforge/profile',{method:'PATCH',body:JSON.stringify({display_name:displayName,company:company||null,biography:biography||null,timezone,notification_preferences:{email:emailNotices,product:productNotices}})});setDisplayName(result.profile.display_name);setCompany(result.profile.company??'');setBiography(result.profile.biography??'');setTimezone(result.profile.timezone);setEmailNotices(result.profile.notification_preferences.email);setProductNotices(result.profile.notification_preferences.product);setNotice('Profile changes saved.')}catch(cause){setIssue(cause instanceof Error?cause.message:'Profile could not be saved.')}finally{setSaving(false)}}
 return <div className="af-app-content"><div className="af-app-columns"><section className="af-app-panel"><span className="af-kicker">Account</span><h2>Your profile</h2><p>{email}</p><form className="af-app-form" onSubmit={save}><label>Name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} required minLength={2} maxLength={100}/></label><label>Company<input value={company} onChange={e=>setCompany(e.target.value)} maxLength={160}/></label><label>Biography<textarea value={biography} onChange={e=>setBiography(e.target.value)} maxLength={1000} rows={4}/></label><label>Timezone<input value={timezone} onChange={e=>setTimezone(e.target.value)} placeholder="Asia/Kolkata"/></label><fieldset><legend>Notifications</legend><label className="af-app-check"><input type="checkbox" checked={emailNotices} onChange={e=>setEmailNotices(e.target.checked)}/>Email updates</label><label className="af-app-check"><input type="checkbox" checked={productNotices} onChange={e=>setProductNotices(e.target.checked)}/>Product notices</label></fieldset><button className="af-app-primary" disabled={saving}>{saving?'Saving…':'Save profile'}</button></form>{notice&&<p className="af-app-success" role="status">{notice}</p>}{issue&&<p className="af-app-error" role="alert">{issue}</p>}</section><section className="af-app-panel"><span className="af-kicker">Account security</span><h2>Email and role</h2><dl className="af-profile-details"><dt>Email</dt><dd>{email}</dd><dt>Workspace permission</dt><dd>See Team for the current workspace role</dd><dt>Connected accounts</dt><dd>No OAuth providers connected</dd></dl><p className="af-app-note">Avatar upload and account deletion need a configured private storage bucket and a reviewed data-retention path. Neither action is offered as a fake button.</p></section></div></div>
}

function Settings({workspace}:{workspace:Workspace}){
 return <div className="af-app-content"><div className="af-app-columns"><section className="af-app-panel"><span className="af-kicker">Workspace settings</span><h2>{workspace.name}</h2><p>Workspace ID <code>{workspace.id}</code></p><p>Permission <b>{workspace.role}</b></p><p>Data lives in the selected Supabase workspace and inherits member access controls.</p></section><section className="af-app-panel"><span className="af-kicker">Service configuration</span><h2>Runtime and payments</h2><ul className="af-setup-list"><li><b>Supabase database</b><span>Required for workspace records</span></li><li><b>AgentForge runtime</b><span>Not connected · run execution disabled</span></li><li><b>Secret encryption</b><span>Not configured · credentials are not collected</span></li><li><b>Stripe AgentForge prices</b><span>Not configured · no paid checkout</span></li><li><b>Email delivery</b><span>Not configured · invitations use expiring links</span></li></ul><p className="af-app-note">Deployment and database instructions are in docs/agentforge-production-setup.md in the repository.</p></section></div></div>
}

export function AgentForgeWorkspacePage({ section, email, displayName }: { section:string; email:string; displayName:string }){
 const context=useWorkspace()
 if(!navItems.some(([slug])=>slug===section)) return <EmptyState title="View not found" detail="Choose a workspace area from the navigation." action={<Link href="/app/overview" className="af-app-inline-link">Back to overview</Link>}/>
 if(context.loadingWorkspaces)return <LoadingState/>
 if(context.workspaceError)return <ErrorState error={context.workspaceError} retry={()=>void context.reloadWorkspaces()}/>
 if(!context.workspace)return <CreateWorkspace/>
 const workspace=context.workspace
 switch(section){
  case 'overview':return <Overview workspace={workspace}/>
  case 'agents':return <Agents workspace={workspace}/>
  case 'workflows':return <Workflows workspace={workspace}/>
  case 'runs':return <Runs workspace={workspace}/>
  case 'analytics':return <Analytics workspace={workspace}/>
  case 'integrations':return <Integrations workspace={workspace}/>
  case 'team':return <Team workspace={workspace}/>
  case 'billing':return <Billing workspace={workspace}/>
  case 'profile':return <Profile email={email}/>
  case 'settings':return <Settings workspace={workspace}/>
  default:return <Overview workspace={workspace}/>
 }
}
