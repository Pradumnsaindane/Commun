#!/usr/bin/env node

/**
 * Phase 11 local community-project API integration check.
 *
 * Safety: this script refuses to run unless the app environment and Supabase
 * URL are local loopback values. It creates one private project with the
 * seeded Alice account, exercises team membership as Alice and Bob, then
 * removes the project. It never targets a hosted database.
 */

import { readFileSync } from 'node:fs'
import { createServerClient } from '@supabase/ssr'

const LOCAL_USERS = {
  alice: {
    email: 'alice@local.commun.test',
    password: 'LocalTest123!',
    id: '11111111-1111-4111-8111-111111111111',
    username: 'alice-local',
  },
  bob: {
    email: 'bob@local.commun.test',
    password: 'LocalTest123!',
    id: '22222222-2222-4222-8222-222222222222',
    username: 'bob-local',
  },
}

function readLocalEnv() {
  const values = {}
  try {
    const contents = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
      if (match) values[match[1]] = match[2].replace(/^["']|["']$/g, '')
    }
  } catch {
    // The explicit local configuration gate below reports missing setup.
  }
  return values
}

function isLoopbackHttp(value) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' && ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname.replace(/^\[|\]$/g, ''))
  } catch {
    return false
  }
}

const env = readLocalEnv()
const baseUrl = (process.env.PROJECT_API_TEST_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '')
const supabaseUrl = String(env.NEXT_PUBLIC_SUPABASE_URL || '')
const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (env.NEXT_PUBLIC_APP_ENV !== 'local' || !isLoopbackHttp(supabaseUrl) || !isLoopbackHttp(baseUrl) || !publishableKey) {
  console.error('BLOCKED: local app/Supabase configuration is missing or not loopback-only.')
  process.exit(2)
}

const checks = []
let projectId = null
let ownerClient = null

function record(name, pass, detail = '') {
  checks.push({ name, pass })
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`)
}

function createLocalUserClient() {
  const cookieJar = new Map()
  const client = createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return [...cookieJar].map(([name, value]) => ({ name, value }))
      },
      setAll(cookies) {
        for (const { name, value } of cookies) cookieJar.set(name, value)
      },
    },
  })
  return {
    client,
    cookieHeader() {
      return [...cookieJar].map(([name, value]) => `${name}=${value}`).join('; ')
    },
  }
}

async function api(path, session, method, body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(session ? { cookie: session.cookieHeader() } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  return { response, json: response.status === 204 ? null : await response.json().catch(() => null) }
}

async function signIn(user) {
  const session = createLocalUserClient()
  const { error } = await session.client.auth.signInWithPassword({ email: user.email, password: user.password })
  if (error) throw new Error('Local seed sign-in failed.')
  return session
}

async function main() {
  const anonymous = await api('/api/projects', null, 'POST', {
    title: 'No session',
    summary: 'This anonymous request must not create a project.',
  })
  record('anonymous project creation is denied', anonymous.response.status === 401, `HTTP ${anonymous.response.status}`)

  const alice = await signIn(LOCAL_USERS.alice)
  ownerClient = alice.client
  const invalid = await api('/api/projects', alice, 'POST', { title: 'x', summary: 'short' })
  record('invalid project input is rejected', invalid.response.status === 422, `HTTP ${invalid.response.status}`)

  const created = await api('/api/projects', alice, 'POST', {
    title: `Local project API QA ${Date.now()}`,
    summary: 'Temporary private project for local API verification.',
    visibility: 'PRIVATE',
    status: 'BUILDING',
  })
  projectId = created.json?.project?.id ?? null
  record('verified user can persist a private project', created.response.status === 201 && !!projectId, `HTTP ${created.response.status}`)
  if (!projectId) return

  const ownerRead = await alice.client.from('community_projects')
    .select('id,owner_id,visibility').eq('id', projectId).single()
  record('project owner can read their private project', !ownerRead.error && ownerRead.data.owner_id === LOCAL_USERS.alice.id)

  const bob = await signIn(LOCAL_USERS.bob)
  const hiddenRead = await bob.client.from('community_projects').select('id').eq('id', projectId).maybeSingle()
  record('private project is hidden from non-members', !hiddenRead.error && hiddenRead.data === null)

  const denied = await api(`/api/projects/${projectId}/members`, bob, 'POST', { username: LOCAL_USERS.alice.username })
  record('non-owner cannot manage an unseen private project', denied.response.status === 404, `HTTP ${denied.response.status}`)

  const added = await api(`/api/projects/${projectId}/members`, alice, 'POST', { username: LOCAL_USERS.bob.username })
  record('owner can add an existing member by username', added.response.status === 201, `HTTP ${added.response.status}`)

  const memberRead = await bob.client.from('community_projects').select('id').eq('id', projectId).maybeSingle()
  record('membership grants access to the private project', !memberRead.error && memberRead.data?.id === projectId)

  const removed = await api(`/api/projects/${projectId}/members/${LOCAL_USERS.bob.id}`, alice, 'DELETE')
  record('owner can remove a project member', removed.response.status === 204, `HTTP ${removed.response.status}`)

  const afterRemoval = await bob.client.from('community_projects').select('id').eq('id', projectId).maybeSingle()
  record('removed member loses private project access', !afterRemoval.error && afterRemoval.data === null)
}

try {
  await main()
} catch {
  record('local project API integration', false, 'request failed; details suppressed')
} finally {
  if (projectId && ownerClient) {
    const { error } = await ownerClient.from('community_projects').delete().eq('id', projectId)
    record('temporary local project is removed', !error)
  }
  const failures = checks.filter((check) => !check.pass).length
  console.log(`\nSummary: ${checks.length - failures} PASS, ${failures} FAIL`)
  process.exitCode = failures ? 1 : 0
}
