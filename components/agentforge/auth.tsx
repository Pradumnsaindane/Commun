'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ForgeMark } from './illustrations'

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'verify'

export function AgentForgeAuth({ mode }: { mode: Mode }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    setMessage('')
    try {
      const supabase = createClient()
      if (mode === 'register') {
        if (name.trim().length < 2) throw new Error('Enter a name with at least two characters.')
        if (!email.includes('@')) throw new Error('Enter a valid email address.')
        if (password.length < 10) throw new Error('Use a password with at least 10 characters.')
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/app`,
            data: { name: name.trim(), display_name: name.trim() },
          },
        })
        if (signupError) throw signupError
        if (!data.session) {
          setMessage('Check your inbox to verify your email. Your workspace will be ready after you confirm and sign in.')
          setPending(false)
          return
        }
        const bootstrap = await fetch('/api/agentforge/bootstrap', { method: 'POST' })
        if (!bootstrap.ok) throw new Error('Account created, but workspace setup did not finish. Sign in again to retry.')
        router.push('/app')
        router.refresh()
        return
      }
      if (mode === 'forgot') {
        if (!email.includes('@')) throw new Error('Enter a valid email address.')
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` })
        if (resetError) throw resetError
        setMessage('If an account uses this email, a password reset link will arrive shortly.')
        setPending(false)
        return
      }
      if (mode === 'reset') {
        if (password.length < 10) throw new Error('Use a password with at least 10 characters.')
        const { error: updateError } = await supabase.auth.updateUser({ password })
        if (updateError) throw updateError
        setMessage('Password updated. You can now sign in with the new password.')
        setPending(false)
        return
      }
      if (!email.includes('@') || !password) throw new Error('Enter your email and password.')
      const { data, error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (loginError) throw loginError
      if (!data.user.email_confirmed_at) {
        await supabase.auth.signOut()
        throw new Error('Verify your email before opening your workspace.')
      }
      const bootstrap = await fetch('/api/agentforge/bootstrap', { method: 'POST' })
      if (!bootstrap.ok) throw new Error('Your session is valid, but workspace setup needs attention. Try again or contact the workspace owner.')
      const next = new URLSearchParams(window.location.search).get('next')
      router.push(next?.startsWith('/app') ? next : '/app')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The request could not be completed. Try again.')
      setPending(false)
    }
  }

  const title = mode === 'register' ? 'Create your workspace' : mode === 'forgot' ? 'Reset your password' : mode === 'reset' ? 'Choose a new password' : mode === 'verify' ? 'Verify your email' : 'Welcome back'
  return <main className="agentforge af-auth-page"><Link href="/" className="af-brand"><ForgeMark /><span>AgentForge</span></Link><div className="af-auth-grid"><section className="af-auth-intro"><span className="af-kicker">AgentForge / identity</span><h1>Build agents<br />with intention.</h1><p>A considered workspace for authoring, organizing, and reviewing agent systems.</p><div className="af-auth-stamp">EARLY ACCESS · WORKSPACE PREVIEW</div></section><section className="af-auth-card"><span className="af-kicker">{mode === 'register' ? 'Start building' : mode === 'login' ? 'Sign in' : 'Account recovery'}</span><h2>{title}</h2>
    {mode === 'verify' ? <><p>Use the confirmation link sent to your inbox, then return here to sign in.</p><Link className="af-auth-submit" href="/login">Return to sign in</Link></> : <form onSubmit={submit} noValidate>
      {mode === 'register' && <label>Name<input autoComplete="name" value={name} onChange={event => setName(event.target.value)} required minLength={2} /></label>}
      {(mode === 'register' || mode === 'login' || mode === 'forgot') && <label>Email<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required /></label>}
      {(mode === 'register' || mode === 'login' || mode === 'reset') && <label>{mode === 'reset' ? 'New password' : 'Password'}<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} required minLength={10} /></label>}
      {mode === 'login' && <Link className="af-auth-subtle-link" href="/forgot-password">Forgot password?</Link>}
      {error && <p className="af-auth-error" role="alert">{error}</p>}{message && <p className="af-auth-message" role="status">{message}</p>}
      {!message && <button className="af-auth-submit" disabled={pending}>{pending ? 'Working…' : mode === 'register' ? 'Create workspace' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Update password' : 'Sign in'}</button>}
      <p className="af-auth-switch">{mode === 'register' ? <>Already have an account? <Link href="/login">Sign in</Link></> : mode === 'login' ? <>New to AgentForge? <Link href="/register">Create an account</Link></> : <Link href="/login">Back to sign in</Link>}</p>
    </form>}
    <p className="af-auth-disclaimer">Sign-in requires a configured Supabase project and confirmed email.</p></section></div><Link href="/" className="af-auth-back">← Back to AgentForge</Link></main>
}
