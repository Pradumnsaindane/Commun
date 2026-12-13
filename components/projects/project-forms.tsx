'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

const fieldClass = 'w-full border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-accent'

export function CreateProjectForm() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())
    try {
      const response = await fetch('/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Project could not be created.')
      router.push(`/projects/${body.project.id}`)
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Project could not be created. Please retry.')
      setPending(false)
    }
  }

  return <form onSubmit={submit} className="cm-product-form">
    <label>Project name<input className={fieldClass} name="title" required minLength={3} maxLength={100} placeholder="A small tool that solves a real problem" /></label>
    <label>Short description<input className={fieldClass} name="summary" required minLength={10} maxLength={240} placeholder="Who it helps and what it does" /></label>
    <label>What are you building?<textarea className={fieldClass} name="description" rows={4} maxLength={10000} placeholder="Add the context you would want before joining the project." /></label>
    <div className="cm-product-form-row"><label>Repository URL<input className={fieldClass} name="repositoryUrl" type="url" placeholder="https://github.com/you/project" /></label><label>Website URL<input className={fieldClass} name="websiteUrl" type="url" placeholder="https://example.com" /></label></div>
    <div className="cm-product-form-row"><label>Visibility<select className={fieldClass} name="visibility" defaultValue="PUBLIC"><option value="PUBLIC">Public — listed for developers</option><option value="PRIVATE">Private — members only</option></select></label><label>Current stage<select className={fieldClass} name="status" defaultValue="IDEA"><option value="IDEA">Idea</option><option value="BUILDING">Building</option><option value="SHIPPED">Shipped</option><option value="PAUSED">Paused</option></select></label></div>
    {error && <p className="cm-product-error" role="alert">{error}</p>}
    <button className="cm-button cm-button--dark" disabled={pending}>{pending ? 'Creating project…' : 'Create project'}</button>
  </form>
}

export function AddProjectMemberForm({ projectId }: { projectId: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setMessage('')
    setError('')
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    try {
      const response = await fetch(`/api/projects/${projectId}/members`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: form.get('username') }) })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Could not add this developer.')
      formElement.reset()
      setMessage('Developer added to the team.')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add this developer. Please retry.')
    } finally {
      setPending(false)
    }
  }

  return <form onSubmit={submit} className="cm-member-form"><label htmlFor="project-member-username">Add a Commun username</label><div><input id="project-member-username" className={fieldClass} name="username" minLength={3} maxLength={30} pattern="[a-zA-Z0-9_]+" required placeholder="developer_name" /><button className="cm-button cm-button--dark" disabled={pending}>{pending ? 'Adding…' : 'Add member'}</button></div><p>They need an active Commun account. You can remove them from the team later.</p>{error && <p className="cm-product-error" role="alert">{error}</p>}{message && <p className="cm-product-success" role="status">{message}</p>}</form>
}

export function RemoveProjectMemberButton({ projectId, userId, leave = false }: { projectId: string; userId: string; leave?: boolean }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function remove() {
    setPending(true)
    setError('')
    try {
      const response = await fetch(`/api/projects/${projectId}/members/${userId}`, { method: 'DELETE' })
      const body = response.status === 204 ? null : await response.json()
      if (!response.ok) throw new Error(body?.error || 'Could not remove this team member.')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove this team member.')
      setPending(false)
    }
  }
  return <span className="cm-remove-member"><button type="button" onClick={remove} disabled={pending}>{pending ? 'Working…' : leave ? 'Leave team' : 'Remove'}</button>{error && <small role="alert">{error}</small>}</span>
}
