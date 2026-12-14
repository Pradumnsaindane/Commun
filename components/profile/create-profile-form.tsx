'use client'

import React, { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { AlertCircle, CheckCircle2, ShieldCheck, Sparkles, User, AtSign, Mail, FileText, Code2 } from 'lucide-react'

export function CreateProfileForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextParam = searchParams.get('next')

  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [bio, setBio] = useState('')
  const [technicalBackground, setTechnicalBackground] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Auto clean handle
  const handleUsernameChange = (val: string) => {
    // Strip leading @ and normalize to lowercase alphanumeric + underscore
    const cleaned = val.replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_]/g, '')
    setUsername(cleaned)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = displayName.trim()
    const cleanUser = username.trim().toLowerCase()
    const cleanEmail = email.trim().toLowerCase()

    if (!trimmedName || trimmedName.length < 2) {
      setError('Please provide your name (at least 2 characters).')
      return
    }

    if (!cleanUser || cleanUser.length < 3 || cleanUser.length > 24) {
      setError('Unique handle must be between 3 and 24 characters (letters, numbers, and underscores).')
      return
    }

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Please enter a valid private contact email address.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      let { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/register')
        return
      }

      if (!user.email_confirmed_at) {
        router.push('/verify-email')
        return
      }

      // Submit profile creation
      const res = await fetch('/api/v1/profiles/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: trimmedName,
          username: cleanUser,
          email: cleanEmail,
          bio: bio.trim(),
          technicalBackground: technicalBackground.trim(),
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create your profile.')
      }

      setSuccess(true)
      const destination = nextParam && nextParam.startsWith('/') ? nextParam : `/profile/${cleanUser}`
      router.push(destination)
      router.refresh()
    } catch (err: unknown) {
      console.error('Profile creation error:', err)
      const message = err instanceof Error ? err.message : 'An unexpected error occurred while creating your profile.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-xl mx-auto">
      <div className="bg-card/70 backdrop-blur-md border border-border/80 rounded-2xl p-6 sm:p-8 shadow-xl">
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-3">
            <Sparkles className="size-3.5" />
            <span>Open Profile-First Publishing</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Create Your Profile
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
            Join Commun to publish articles, share technical insights, and interact with the developer community without passwords or friction.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-sm flex items-start gap-3">
            <AlertCircle className="size-5 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{error}</div>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-sm flex items-start gap-3">
            <CheckCircle2 className="size-5 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">Profile created successfully! Redirecting to your workspace...</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. Username (Display Name) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <User className="size-3.5 text-primary" />
              <span>Name / Display Name</span>
            </label>
            <Input
              type="text"
              required
              placeholder="e.g. Pradumn Saindane"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="bg-background/80"
              maxLength={80}
            />
            <p className="text-[11px] text-muted-foreground">The public display name shown on your articles and profile.</p>
          </div>

          {/* 2. Unique Name (Handle) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <AtSign className="size-3.5 text-primary" />
              <span>Unique Handle</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-mono">@</span>
              <Input
                type="text"
                required
                placeholder="pradumn"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                className="pl-8 font-mono text-sm bg-background/80"
                maxLength={24}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Your public profile URL: <code className="text-foreground font-mono">/profile/{username || 'handle'}</code>
            </p>
          </div>

          {/* 3. Email (Private) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Mail className="size-3.5 text-primary" />
                <span>Contact Email</span>
              </span>
              <span className="text-[10px] font-normal text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="size-3" /> Private & never public
              </span>
            </label>
            <Input
              type="email"
              required
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-background/80"
              maxLength={120}
            />
            <p className="text-[11px] text-muted-foreground">
              Stored securely for notifications and administrative contact. It is strictly never exposed on public profiles or APIs.
            </p>
          </div>

          {/* 4. Bio */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <FileText className="size-3.5 text-primary" />
              <span>Bio</span>
            </label>
            <Textarea
              rows={2}
              placeholder="Short personal introduction (e.g. Software Architect interested in distributed systems & modern web)."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="bg-background/80 resize-none"
              maxLength={600}
            />
          </div>

          {/* 5. Technical Background */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Code2 className="size-3.5 text-primary" />
              <span>Technical Background</span>
            </label>
            <Textarea
              rows={3}
              placeholder="Skills, technologies, frameworks, and areas of engineering focus (e.g. TypeScript, Next.js, Rust, PostgreSQL, Cloud Infrastructure)."
              value={technicalBackground}
              onChange={(e) => setTechnicalBackground(e.target.value)}
              className="bg-background/80"
              maxLength={1000}
            />
          </div>

          {/* Browser Session Notice */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground leading-relaxed">
            <span className="font-semibold text-foreground">Browser Session Notice: </span>
            Commun uses a frictionless browser-bound identity. Because no password is required, clearing your browser cookies or storage will disconnect this browser from your profile.
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={loading || success}
              className="w-full font-semibold text-sm py-5 shadow-lg shadow-primary/20"
            >
              {loading ? 'Creating Profile...' : 'Complete Profile & Start Publishing'}
            </Button>
          </div>
        </form>

        <div className="mt-6 text-center text-xs text-muted-foreground border-t border-border/50 pt-4">
          Want to explore first?{' '}
          <Link href="/feed" className="text-primary hover:underline font-medium">
            Browse Community Feed & Posts
          </Link>
        </div>
      </div>
    </div>
  )
}
