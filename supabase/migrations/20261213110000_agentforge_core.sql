-- AgentForge multi-tenant application foundation.
-- Existing Commun tables remain intact; AgentForge data uses its own tables.

create table if not exists public.agentforge_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'AgentForge builder' check (char_length(display_name) between 2 and 100),
  avatar_path text,
  company text check (company is null or char_length(company) <= 160),
  biography text check (biography is null or char_length(biography) <= 1000),
  timezone text not null default 'UTC',
  notification_preferences jsonb not null default '{"email":true,"product":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agentforge_workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agentforge_workspace_members (
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.agentforge_workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  email text not null check (char_length(email) <= 320),
  role text not null check (role in ('admin','member')),
  token_hash text not null unique,
  invited_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists agentforge_invites_workspace_created_idx
  on public.agentforge_workspace_invites(workspace_id, created_at desc);
alter table public.agentforge_workspace_invites enable row level security;

create unique index if not exists agentforge_one_owner_per_workspace
  on public.agentforge_workspace_members(workspace_id) where role = 'owner';
create index if not exists agentforge_members_user_idx
  on public.agentforge_workspace_members(user_id, workspace_id);

create or replace function public.agentforge_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.agentforge_add_workspace_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.agentforge_workspace_members(workspace_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

drop trigger if exists agentforge_workspace_owner_after_insert on public.agentforge_workspaces;
create trigger agentforge_workspace_owner_after_insert
  after insert on public.agentforge_workspaces
  for each row execute function public.agentforge_add_workspace_owner();

create or replace function public.agentforge_can_read_workspace(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.agentforge_workspace_members m
    join public.profiles p on p.id = m.user_id
    where m.workspace_id = target_workspace
      and m.user_id = (select auth.uid())
      and p.status = 'ACTIVE'
  );
$$;

create or replace function public.agentforge_can_manage_workspace(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.agentforge_workspace_members m
    join public.profiles p on p.id = m.user_id
    where m.workspace_id = target_workspace
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
      and p.status = 'ACTIVE'
  );
$$;

revoke all on function public.agentforge_can_read_workspace(uuid) from public;
revoke all on function public.agentforge_can_manage_workspace(uuid) from public;
grant execute on function public.agentforge_can_read_workspace(uuid) to authenticated, service_role;
grant execute on function public.agentforge_can_manage_workspace(uuid) to authenticated, service_role;

create or replace function public.agentforge_bootstrap_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_name text;
begin
  safe_name := left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), nullif(new.raw_user_meta_data ->> 'name', ''), 'AgentForge builder'), 100);
  if char_length(safe_name) < 2 then safe_name := 'AgentForge builder'; end if;
  insert into public.profiles(id, display_name, role, status, onboarding_completed)
  values (
    new.id,
    safe_name,
    'USER',
    case when new.email_confirmed_at is null then 'PENDING_VERIFICATION' else 'ACTIVE' end,
    new.email_confirmed_at is not null
  )
  on conflict (id) do nothing;

  insert into public.agentforge_profiles(user_id, display_name)
  values (
    new.id,
    safe_name
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists agentforge_bootstrap_auth_user_after_insert on auth.users;
create trigger agentforge_bootstrap_auth_user_after_insert
  after insert on auth.users
  for each row execute function public.agentforge_bootstrap_auth_user();

alter table public.agentforge_profiles enable row level security;
alter table public.agentforge_workspaces enable row level security;
alter table public.agentforge_workspace_members enable row level security;

drop policy if exists agentforge_profile_select_own on public.agentforge_profiles;
create policy agentforge_profile_select_own on public.agentforge_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists agentforge_profile_select_collaborators on public.agentforge_profiles;
create policy agentforge_profile_select_collaborators on public.agentforge_profiles
  for select to authenticated using (
    exists (
      select 1 from public.agentforge_workspace_members m
      where m.user_id = agentforge_profiles.user_id
        and public.agentforge_can_read_workspace(m.workspace_id)
    )
  );
drop policy if exists agentforge_profile_update_own on public.agentforge_profiles;
create policy agentforge_profile_update_own on public.agentforge_profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, update on public.agentforge_profiles to authenticated;
grant all on public.agentforge_profiles to service_role;
revoke update on public.agentforge_profiles from authenticated;
grant update (display_name, avatar_path, company, biography, timezone, notification_preferences)
  on public.agentforge_profiles to authenticated;
drop trigger if exists agentforge_profile_touch_updated on public.agentforge_profiles;
create trigger agentforge_profile_touch_updated before update on public.agentforge_profiles
  for each row execute function public.agentforge_touch_updated_at();

drop policy if exists agentforge_workspace_select_member on public.agentforge_workspaces;
create policy agentforge_workspace_select_member on public.agentforge_workspaces
  for select to authenticated using (public.agentforge_can_read_workspace(id));
drop policy if exists agentforge_workspace_insert_self on public.agentforge_workspaces;
create policy agentforge_workspace_insert_self on public.agentforge_workspaces
  for insert to authenticated with check (created_by = (select auth.uid()));
drop policy if exists agentforge_workspace_update_admin on public.agentforge_workspaces;
create policy agentforge_workspace_update_admin on public.agentforge_workspaces
  for update to authenticated using (public.agentforge_can_manage_workspace(id))
  with check (public.agentforge_can_manage_workspace(id));
grant select, insert, update on public.agentforge_workspaces to authenticated;
grant all on public.agentforge_workspaces to service_role;

revoke update (created_by, created_at) on public.agentforge_workspaces from authenticated;
drop trigger if exists agentforge_workspace_touch_updated on public.agentforge_workspaces;
create trigger agentforge_workspace_touch_updated before update on public.agentforge_workspaces
  for each row execute function public.agentforge_touch_updated_at();

drop policy if exists agentforge_member_select_workspace on public.agentforge_workspace_members;
create policy agentforge_member_select_workspace on public.agentforge_workspace_members
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
grant select on public.agentforge_workspace_members to authenticated;
grant all on public.agentforge_workspace_members to service_role;

drop policy if exists agentforge_invites_read_manager on public.agentforge_workspace_invites;
create policy agentforge_invites_read_manager on public.agentforge_workspace_invites
  for select to authenticated using (public.agentforge_can_manage_workspace(workspace_id));
revoke all on public.agentforge_workspace_invites from anon, authenticated;
grant select (id, workspace_id, email, role, invited_by, expires_at, accepted_at, created_at)
  on public.agentforge_workspace_invites to authenticated;
grant all on public.agentforge_workspace_invites to service_role;

create table if not exists public.agentforge_agents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 2 and 100),
  description text not null default '' check (char_length(description) <= 500),
  provider text not null default 'openai' check (provider in ('openai','anthropic','google','custom')),
  model text not null default '' check (char_length(model) <= 120),
  instructions text not null default '' check (char_length(instructions) <= 20000),
  tools jsonb not null default '[]'::jsonb check (jsonb_typeof(tools) = 'array'),
  memory jsonb not null default '{"strategy":"none"}'::jsonb check (jsonb_typeof(memory) = 'object'),
  environment text not null default 'development' check (environment in ('development','staging','production')),
  execution_limits jsonb not null default '{"max_steps":10,"timeout_seconds":120}'::jsonb check (jsonb_typeof(execution_limits) = 'object'),
  status text not null default 'draft' check (status in ('draft','active','archived')),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);

create index if not exists agentforge_agents_workspace_updated_idx
  on public.agentforge_agents(workspace_id, updated_at desc);
alter table public.agentforge_agents enable row level security;
drop policy if exists agentforge_agents_read_member on public.agentforge_agents;
create policy agentforge_agents_read_member on public.agentforge_agents
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
drop policy if exists agentforge_agents_insert_member on public.agentforge_agents;
create policy agentforge_agents_insert_member on public.agentforge_agents
  for insert to authenticated with check (
    created_by = (select auth.uid()) and public.agentforge_can_read_workspace(workspace_id)
  );
drop policy if exists agentforge_agents_update_member on public.agentforge_agents;
create policy agentforge_agents_update_member on public.agentforge_agents
  for update to authenticated using (
    (created_by = (select auth.uid()) or public.agentforge_can_manage_workspace(workspace_id)) and public.agentforge_can_read_workspace(workspace_id)
  ) with check (
    (created_by = (select auth.uid()) or public.agentforge_can_manage_workspace(workspace_id)) and public.agentforge_can_read_workspace(workspace_id)
  );
drop policy if exists agentforge_agents_delete_admin on public.agentforge_agents;
create policy agentforge_agents_delete_admin on public.agentforge_agents
  for delete to authenticated using (public.agentforge_can_manage_workspace(workspace_id));
grant select, insert, update, delete on public.agentforge_agents to authenticated;
grant all on public.agentforge_agents to service_role;
revoke insert on public.agentforge_agents from authenticated;
grant insert (workspace_id, created_by, name, description, provider, model, instructions, tools, memory, environment, execution_limits)
  on public.agentforge_agents to authenticated;

revoke update on public.agentforge_agents from authenticated;
grant update (name, description, provider, model, instructions, tools, memory, environment, execution_limits)
  on public.agentforge_agents to authenticated;

create or replace function public.agentforge_archive_agent(target_agent uuid)
returns public.agentforge_agents
language plpgsql
security definer
set search_path = public
as $$
declare
  agent_row public.agentforge_agents;
begin
  update public.agentforge_agents a
    set status = 'archived', updated_at = now()
    where a.id = target_agent
      and public.agentforge_can_manage_workspace(a.workspace_id)
    returning a.* into agent_row;
  return agent_row;
end;
$$;
revoke all on function public.agentforge_archive_agent(uuid) from public;
grant execute on function public.agentforge_archive_agent(uuid) to authenticated;
drop trigger if exists agentforge_agent_touch_updated on public.agentforge_agents;
create trigger agentforge_agent_touch_updated before update on public.agentforge_agents
  for each row execute function public.agentforge_touch_updated_at();

create table if not exists public.agentforge_workflows (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  nodes jsonb not null default '[]'::jsonb check (jsonb_typeof(nodes) = 'array'),
  edges jsonb not null default '[]'::jsonb check (jsonb_typeof(edges) = 'array'),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);
create index if not exists agentforge_workflows_workspace_updated_idx
  on public.agentforge_workflows(workspace_id, updated_at desc);
alter table public.agentforge_workflows enable row level security;
drop policy if exists agentforge_workflows_read_member on public.agentforge_workflows;
create policy agentforge_workflows_read_member on public.agentforge_workflows
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
drop policy if exists agentforge_workflows_insert_member on public.agentforge_workflows;
create policy agentforge_workflows_insert_member on public.agentforge_workflows
  for insert to authenticated with check (
    created_by = (select auth.uid()) and public.agentforge_can_read_workspace(workspace_id)
  );
drop policy if exists agentforge_workflows_update_member on public.agentforge_workflows;
create policy agentforge_workflows_update_member on public.agentforge_workflows
  for update to authenticated using (
    (created_by = (select auth.uid()) or public.agentforge_can_manage_workspace(workspace_id)) and status = 'draft' and public.agentforge_can_read_workspace(workspace_id)
  ) with check (
    (created_by = (select auth.uid()) or public.agentforge_can_manage_workspace(workspace_id)) and status = 'draft' and public.agentforge_can_read_workspace(workspace_id)
  );
drop policy if exists agentforge_workflows_delete_admin on public.agentforge_workflows;
create policy agentforge_workflows_delete_admin on public.agentforge_workflows
  for delete to authenticated using (public.agentforge_can_manage_workspace(workspace_id));
grant select, insert, update, delete on public.agentforge_workflows to authenticated;
grant all on public.agentforge_workflows to service_role;
revoke insert on public.agentforge_workflows from authenticated;
grant insert (workspace_id, created_by, name, description, nodes, edges)
  on public.agentforge_workflows to authenticated;

revoke update on public.agentforge_workflows from authenticated;
grant update (name, description, nodes, edges)
  on public.agentforge_workflows to authenticated;
drop trigger if exists agentforge_workflow_touch_updated on public.agentforge_workflows;
create trigger agentforge_workflow_touch_updated before update on public.agentforge_workflows
  for each row execute function public.agentforge_touch_updated_at();

create or replace function public.agentforge_publish_workflow(target_workflow uuid)
returns public.agentforge_workflows
language plpgsql
security definer
set search_path = public
as $$
declare
  workflow_row public.agentforge_workflows;
begin
  select * into workflow_row
  from public.agentforge_workflows
  where id = target_workflow
  for update;
  if not found then raise exception 'Workflow not found.' using errcode = 'P0002'; end if;
  if not public.agentforge_can_manage_workspace(workflow_row.workspace_id) then
    raise exception 'Workspace owner or admin permission required.' using errcode = '42501';
  end if;
  if jsonb_array_length(workflow_row.nodes) = 0 then
    raise exception 'Add at least one workflow node before publishing.' using errcode = '22023';
  end if;
  select coalesce(max(v.version), 0) + 1 into workflow_row.version
  from public.agentforge_workflow_versions v
  where v.workflow_id = workflow_row.id;
  workflow_row.status := 'published';
  workflow_row.updated_at := now();
  update public.agentforge_workflows
    set version = workflow_row.version, status = workflow_row.status, updated_at = workflow_row.updated_at
    where id = target_workflow;
  insert into public.agentforge_workflow_versions(workspace_id, workflow_id, version, snapshot, published_by)
    values (
      workflow_row.workspace_id,
      workflow_row.id,
      workflow_row.version,
      jsonb_build_object('name', workflow_row.name, 'description', workflow_row.description, 'nodes', workflow_row.nodes, 'edges', workflow_row.edges),
      (select auth.uid())
    );
  return workflow_row;
end;
$$;
revoke all on function public.agentforge_publish_workflow(uuid) from public;
grant execute on function public.agentforge_publish_workflow(uuid) to authenticated;

create table if not exists public.agentforge_workflow_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  workflow_id uuid not null,
  version integer not null check (version > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  published_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (workflow_id, version),
  foreign key (workspace_id, workflow_id)
    references public.agentforge_workflows(workspace_id, id) on delete cascade
);
alter table public.agentforge_workflow_versions enable row level security;
drop policy if exists agentforge_workflow_versions_read_member on public.agentforge_workflow_versions;
create policy agentforge_workflow_versions_read_member on public.agentforge_workflow_versions
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
grant select on public.agentforge_workflow_versions to authenticated;
grant all on public.agentforge_workflow_versions to service_role;

create table if not exists public.agentforge_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  agent_id uuid,
  workflow_id uuid,
  created_by uuid not null references auth.users(id) on delete restrict,
  environment text not null check (environment in ('development','staging','production')),
  status text not null default 'queued' check (status in ('queued','running','completed','failed','cancelled')),
  input jsonb not null default '{}'::jsonb check (jsonb_typeof(input) = 'object'),
  output jsonb,
  logs jsonb not null default '[]'::jsonb check (jsonb_typeof(logs) = 'array'),
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, agent_id)
    references public.agentforge_agents(workspace_id, id) on delete restrict,
  foreign key (workspace_id, workflow_id)
    references public.agentforge_workflows(workspace_id, id) on delete restrict,
  check (agent_id is not null or workflow_id is not null)
);
create index if not exists agentforge_runs_workspace_created_idx
  on public.agentforge_runs(workspace_id, created_at desc);
create index if not exists agentforge_runs_agent_created_idx
  on public.agentforge_runs(agent_id, created_at desc);
alter table public.agentforge_runs enable row level security;
drop policy if exists agentforge_runs_read_member on public.agentforge_runs;
create policy agentforge_runs_read_member on public.agentforge_runs
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
drop policy if exists agentforge_runs_insert_member on public.agentforge_runs;
create policy agentforge_runs_insert_member on public.agentforge_runs
  for insert to authenticated with check (
    created_by = (select auth.uid()) and public.agentforge_can_read_workspace(workspace_id)
  );
grant select on public.agentforge_runs to authenticated;
revoke insert on public.agentforge_runs from anon, authenticated;
grant all on public.agentforge_runs to service_role;
drop policy if exists agentforge_runs_insert_member on public.agentforge_runs;

create table if not exists public.agentforge_integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  provider text not null check (char_length(provider) between 2 and 80),
  display_name text not null check (char_length(display_name) between 2 and 100),
  status text not null default 'disconnected' check (status in ('disconnected','connected','error')),
  connected_by uuid references auth.users(id) on delete set null,
  last_checked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider)
);
alter table public.agentforge_integrations enable row level security;
drop policy if exists agentforge_integrations_read_member on public.agentforge_integrations;
create policy agentforge_integrations_read_member on public.agentforge_integrations
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
grant select on public.agentforge_integrations to authenticated;
grant all on public.agentforge_integrations to service_role;

-- Credentials live in a separate table with no browser grants or RLS policies.
-- A server-side encryption key and authenticated API route are required before use.
create table if not exists public.agentforge_integration_secrets (
  integration_id uuid primary key references public.agentforge_integrations(id) on delete cascade,
  ciphertext text not null,
  nonce text not null,
  auth_tag text not null,
  key_version text not null,
  updated_at timestamptz not null default now()
);
alter table public.agentforge_integration_secrets enable row level security;
revoke all on public.agentforge_integration_secrets from anon, authenticated;
grant all on public.agentforge_integration_secrets to service_role;

create table if not exists public.agentforge_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  provider text not null default 'stripe',
  customer_id text,
  subscription_id text unique,
  plan text not null check (plan in ('free','pro','team')),
  billing_period text check (billing_period in ('monthly','yearly')),
  status text not null check (status in ('trialing','active','past_due','canceled','incomplete','unpaid')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id)
);
alter table public.agentforge_subscriptions enable row level security;
drop policy if exists agentforge_subscriptions_read_member on public.agentforge_subscriptions;
create policy agentforge_subscriptions_read_member on public.agentforge_subscriptions
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
grant select on public.agentforge_subscriptions to authenticated;
grant all on public.agentforge_subscriptions to service_role;

create table if not exists public.agentforge_transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.agentforge_workspaces(id) on delete cascade,
  provider text not null default 'stripe',
  invoice_id text,
  plan text not null check (plan in ('free','pro','team')),
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null check (char_length(currency) = 3),
  status text not null check (status in ('pending','paid','failed','refunded')),
  invoice_url text,
  created_at timestamptz not null default now(),
  unique (provider, invoice_id)
);
create index if not exists agentforge_transactions_workspace_created_idx
  on public.agentforge_transactions(workspace_id, created_at desc);
alter table public.agentforge_transactions enable row level security;
drop policy if exists agentforge_transactions_read_member on public.agentforge_transactions;
create policy agentforge_transactions_read_member on public.agentforge_transactions
  for select to authenticated using (public.agentforge_can_read_workspace(workspace_id));
grant select on public.agentforge_transactions to authenticated;
grant all on public.agentforge_transactions to service_role;

create table if not exists public.agentforge_webhook_events (
  provider text not null,
  event_id text not null,
  event_type text not null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (provider, event_id)
);
alter table public.agentforge_webhook_events enable row level security;
revoke all on public.agentforge_webhook_events from anon, authenticated;
grant all on public.agentforge_webhook_events to service_role;
