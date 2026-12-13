#!/usr/bin/env node

import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { createClient } from '@supabase/supabase-js'

function required(name) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} is required.`)
  return value
}

const environment = required('NEXT_PUBLIC_APP_ENV')
if (!['staging', 'production'].includes(environment)) {
  throw new Error('Admin bootstrap is allowed only for explicit staging or production environments.')
}

const supabaseUrl = required('NEXT_PUBLIC_SUPABASE_URL')
const serviceRoleKey = required('SUPABASE_SERVICE_ROLE_KEY')
const projectRef = required('SUPABASE_PROJECT_REF')

if (!/^[a-z0-9]{20}$/.test(projectRef)) throw new Error('SUPABASE_PROJECT_REF must be a 20-character project ref.')
const parsedUrl = new URL(supabaseUrl)
if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== `${projectRef}.supabase.co`) {
  throw new Error('The Supabase URL does not match SUPABASE_PROJECT_REF. No changes were made.')
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const prompt = createInterface({ input: stdin, output: stdout })

try {
  stdout.write(`Target environment: ${environment}\nTarget Supabase project: ${projectRef}\n`)
  const userId = (await prompt.question('Verified user UUID to promote: ')).trim()
  const expectedEmail = (await prompt.question('Exact email address on that account: ')).trim().toLowerCase()

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    throw new Error('A valid user UUID is required.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(expectedEmail)) {
    throw new Error('A valid email address is required.')
  }

  const { data: userResult, error: userError } = await supabase.auth.admin.getUserById(userId)
  if (userError || !userResult.user) throw new Error('Could not find that Auth user.')
  const user = userResult.user
  if (user.email?.trim().toLowerCase() !== expectedEmail) throw new Error('The UUID and email do not identify the same user.')
  if (!user.email_confirmed_at) throw new Error('That account must verify its email before admin promotion.')

  const { data: profile, error: profileReadError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()
  if (profileReadError || !profile) throw new Error('That verified Auth user has no profile row. No changes were made.')

  const confirmation = (await prompt.question(`Type PROMOTE ${expectedEmail} for ${projectRef} to continue: `)).trim()
  if (confirmation !== `PROMOTE ${expectedEmail} for ${projectRef}`) throw new Error('Confirmation did not match. No changes were made.')

  const { error: profileUpdateError } = await supabase
    .from('profiles')
    .update({ role: 'ADMIN', status: 'ACTIVE', updated_at: new Date().toISOString() })
    .eq('id', user.id)
  if (profileUpdateError) throw new Error('Could not activate the profile. Auth metadata was not changed.')

  const { error: metadataError } = await supabase.auth.admin.updateUserById(user.id, {
    app_metadata: { ...user.app_metadata, role: 'ADMIN', status: 'ACTIVE' },
  })
  if (metadataError) {
    throw new Error('Profile is active, but admin metadata was not changed. Rerun this script to finish safely.')
  }

  const { error: auditError } = await supabase.from('audit_logs').insert({
    actor_id: user.id,
    action: 'INITIAL_ADMIN_BOOTSTRAPPED',
    target_type: 'PROFILE',
    target_id: user.id,
    metadata: { environment, project_ref: projectRef },
  })

  stdout.write(auditError
    ? 'Admin role is active. The audit row could not be written; inspect audit_logs before closing setup.\n'
    : 'Admin role is active and the bootstrap action was recorded in audit_logs. Sign out and sign back in to refresh the session.\n')
  if (auditError) process.exitCode = 1
} finally {
  prompt.close()
}
