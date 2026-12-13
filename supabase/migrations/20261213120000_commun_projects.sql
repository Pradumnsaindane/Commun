-- Commun.dev identity bootstrap and collaborative project spaces.
-- Membership writes are owner-authorized and remain protected by RLS.

create or replace function public.bootstrap_commun_profile_from_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  candidate_name text;
  candidate_status text;
begin
  candidate_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Commun member'
  );
  candidate_status := case when new.email_confirmed_at is null
    then 'PENDING_VERIFICATION' else 'ACTIVE' end;

  insert into public.profiles (id, display_name, status)
  values (new.id, left(candidate_name, 100), candidate_status)
  on conflict (id) do update
  set display_name = case
        when public.profiles.display_name = 'Commun member' then excluded.display_name
        else public.profiles.display_name
      end,
      status = case
        when public.profiles.status = 'PENDING_VERIFICATION' then excluded.status
        else public.profiles.status
      end,
      updated_at = now();
  return new;
end;
$$;

revoke all on function public.bootstrap_commun_profile_from_auth_user() from public, anon, authenticated;

drop trigger if exists commun_profile_after_auth_insert on auth.users;
create trigger commun_profile_after_auth_insert
  after insert on auth.users
  for each row execute function public.bootstrap_commun_profile_from_auth_user();

create table if not exists public.community_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  summary text not null check (char_length(btrim(summary)) between 10 and 240),
  description text not null default '' check (char_length(description) <= 10000),
  repository_url text check (repository_url is null or repository_url ~* '^https://'),
  website_url text check (website_url is null or website_url ~* '^https://'),
  visibility text not null default 'PUBLIC' check (visibility in ('PUBLIC', 'PRIVATE')),
  status text not null default 'IDEA' check (status in ('IDEA', 'BUILDING', 'SHIPPED', 'PAUSED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists community_projects_owner_updated_idx
  on public.community_projects (owner_id, updated_at desc);
create index if not exists community_projects_public_updated_idx
  on public.community_projects (visibility, updated_at desc);

create table if not exists public.community_project_members (
  project_id uuid not null references public.community_projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'MEMBER' check (role in ('OWNER', 'MEMBER')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index if not exists community_project_members_user_idx
  on public.community_project_members (user_id, joined_at desc);

create or replace function public.add_community_project_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.community_project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'OWNER')
  on conflict (project_id, user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.add_community_project_owner() from public, anon, authenticated;
drop trigger if exists community_project_owner_membership on public.community_projects;
create trigger community_project_owner_membership
  after insert on public.community_projects
  for each row execute function public.add_community_project_owner();

create or replace function public.touch_community_project_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists community_projects_updated_at on public.community_projects;
create trigger community_projects_updated_at
  before update on public.community_projects
  for each row execute function public.touch_community_project_updated_at();

alter table public.community_projects enable row level security;
alter table public.community_project_members enable row level security;

drop policy if exists community_projects_read_visible on public.community_projects;
create policy community_projects_read_visible on public.community_projects
  for select to anon, authenticated
  using (
    visibility = 'PUBLIC'
    or owner_id = (select auth.uid())
    or exists (
      select 1 from public.community_project_members m
      where m.project_id = id and m.user_id = (select auth.uid())
    )
  );

drop policy if exists community_projects_create_own on public.community_projects;
create policy community_projects_create_own on public.community_projects
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_active_user()));

drop policy if exists community_projects_update_owner on public.community_projects;
create policy community_projects_update_owner on public.community_projects
  for update to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_active_user()))
  with check (owner_id = (select auth.uid()) and (select public.is_active_user()));

drop policy if exists community_projects_delete_owner on public.community_projects;
create policy community_projects_delete_owner on public.community_projects
  for delete to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_active_user()));

drop policy if exists community_project_members_read_visible on public.community_project_members;
create policy community_project_members_read_visible on public.community_project_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.community_projects p
      where p.id = project_id
        and (p.visibility = 'PUBLIC' or p.owner_id = (select auth.uid()))
    )
  );

drop policy if exists community_project_members_add_by_owner on public.community_project_members;
create policy community_project_members_add_by_owner on public.community_project_members
  for insert to authenticated
  with check (
    role = 'MEMBER'
    and user_id <> (select auth.uid())
    and (select public.is_active_user())
    and exists (
      select 1 from public.community_projects p
      where p.id = project_id and p.owner_id = (select auth.uid())
    )
  );

drop policy if exists community_project_members_remove_owner_or_self on public.community_project_members;
create policy community_project_members_remove_owner_or_self on public.community_project_members
  for delete to authenticated
  using (
    (user_id = (select auth.uid()) and role = 'MEMBER')
    and (select public.is_active_user())
    or (
      (select public.is_active_user())
      and exists (
      select 1 from public.community_projects p
      where p.id = project_id
        and p.owner_id = (select auth.uid())
        and p.owner_id <> community_project_members.user_id
      )
    )
  );

grant select on public.community_projects to anon, authenticated;
grant insert, update, delete on public.community_projects to authenticated;
grant select on public.community_project_members to anon, authenticated;
grant insert, delete on public.community_project_members to authenticated;

-- Keep project and membership RLS policies from recursively invoking one
-- another. This helper reads both tables as its owner, then returns only the
-- visibility decision for the current viewer.
create or replace function public.can_view_community_project(target_project uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.community_projects p
    where p.id = target_project
      and (
        p.visibility = 'PUBLIC'
        or p.owner_id = (select auth.uid())
        or exists (
          select 1 from public.community_project_members m
          where m.project_id = p.id and m.user_id = (select auth.uid())
        )
      )
  );
$$;

revoke all on function public.can_view_community_project(uuid) from public;
grant execute on function public.can_view_community_project(uuid) to anon, authenticated;

drop policy if exists community_projects_read_visible on public.community_projects;
create policy community_projects_read_visible on public.community_projects
  for select to anon, authenticated
  using (public.can_view_community_project(id));

drop policy if exists community_project_members_read_visible on public.community_project_members;
create policy community_project_members_read_visible on public.community_project_members
  for select to anon, authenticated
  using (
    user_id = (select auth.uid())
    or public.can_view_community_project(project_id)
  );
