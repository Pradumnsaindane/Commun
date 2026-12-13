import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const migration = readFileSync(new URL('./20261213110000_agentforge_core.sql', import.meta.url), 'utf8')

describe('AgentForge database authorization contract', () => {
  it('scopes workspace records to active workspace members and managers', () => {
    expect(migration).toMatch(/agentforge_agents_read_member[\s\S]*?agentforge_can_read_workspace\(workspace_id\)/)
    expect(migration).toMatch(/agentforge_workflows_delete_admin[\s\S]*?agentforge_can_manage_workspace\(workspace_id\)/)
    expect(migration).toMatch(/agentforge_publish_workflow[\s\S]*?agentforge_can_manage_workspace\(workflow_row\.workspace_id\)/)
  })

  it('keeps run writes, provider secrets, and invitation token hashes out of browser roles', () => {
    expect(migration).toMatch(/revoke insert on public\.agentforge_runs from anon, authenticated/)
    expect(migration).toMatch(/revoke all on public\.agentforge_integration_secrets from anon, authenticated/)
    expect(migration).toMatch(/revoke all on public\.agentforge_workspace_invites from anon, authenticated/)
    expect(migration).toMatch(/grant select \(id, workspace_id, email, role, invited_by, expires_at, accepted_at, created_at\)[\s\S]*?agentforge_workspace_invites to authenticated/)
  })
})
