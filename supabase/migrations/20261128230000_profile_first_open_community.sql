-- Migration: Profile-first Open Community Transformation & Private Contact Isolation
-- 1. Adds technical_background to public.profiles (public professional data)
-- 2. Creates dedicated private table public.profile_private_contacts (email isolation)
-- 3. Configures strict RLS on profile_private_contacts so ONLY the owner or service_role can select/insert/update
-- 4. Prevents public exposure through anon, public queries, or postgrest schema dumps

alter table public.profiles
  add column if not exists technical_background text;

comment on column public.profiles.technical_background is 'Skills, technologies, experience, interests and professional background.';

-- Dedicated private table for contact email:
create table if not exists public.profile_private_contacts (
  id uuid primary key references auth.users(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profile_private_contacts enable row level security;

-- Strict private RLS policies:
-- Only the owner can see their private contact details. Anonymous and other users see 0 rows.
drop policy if exists private_contacts_select_own on public.profile_private_contacts;
create policy private_contacts_select_own on public.profile_private_contacts
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists private_contacts_insert_own on public.profile_private_contacts;
create policy private_contacts_insert_own on public.profile_private_contacts
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists private_contacts_update_own on public.profile_private_contacts;
create policy private_contacts_update_own on public.profile_private_contacts
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Revoke all permissions on profile_private_contacts from anon role
revoke all on public.profile_private_contacts from anon;
grant select, insert, update on public.profile_private_contacts to authenticated;
grant all on public.profile_private_contacts to service_role;

-- Backward-compatibility check: if email column was added on profiles, migrate data and null it out / drop if safe
do $$
begin
  if exists (
    select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'email'
  ) then
    insert into public.profile_private_contacts (id, profile_id, email)
    select id, id, email from public.profiles where email is not null
    on conflict (id) do update set email = excluded.email;

    -- Drop email column from profiles so public REST queries and profiles_select_public never expose it
    alter table public.profiles drop column if exists email;
  end if;
end $$;

-- Ensure profiles insert/update allows authenticated user (including anonymous authenticated) to manage their row
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_insert_own'
  ) then
    create policy profiles_insert_own on public.profiles
      for insert with check ((select auth.uid()) = id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_update_own'
  ) then
    create policy profiles_update_own on public.profiles
      for update using ((select auth.uid()) = id);
  end if;
end $$;

-- Enable posts insert and update for authenticated users (including anonymous authenticated)
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'posts' and policyname = 'posts_insert_own'
  ) then
    create policy posts_insert_own on public.posts
      for insert with check ((select auth.uid()) = author_id);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'posts' and policyname = 'posts_update_own'
  ) then
    create policy posts_update_own on public.posts
      for update using ((select auth.uid()) = author_id);
  end if;
end $$;
