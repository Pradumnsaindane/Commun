-- Production write guards for direct Supabase/PostgREST access.
--
-- This migration is additive and preserves existing rows. It closes privilege
-- and ownership gaps in the original policies. Existing cross-parent comment
-- or reply data is not validated by the NOT VALID foreign keys; clean and
-- validate those constraints after reviewing any legacy rows.

-- The profile is the account's application-level active flag. Also honor a
-- server-written suspension/deactivation claim immediately, even while a
-- user's existing access token remains valid.
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((select auth.jwt() -> 'app_metadata' ->> 'status'), 'ACTIVE') = 'ACTIVE'
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.status = 'ACTIVE'
    );
$$;

revoke all on function public.is_active_user() from public;
grant execute on function public.is_active_user() to authenticated;

-- A user may create only an ordinary, incomplete profile. Role and status are
-- managed by trusted server-side operations after verification.
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (
    (select auth.uid()) = id
    and role = 'USER'
    and status = 'PENDING_VERIFICATION'
    and onboarding_completed = false
  );

-- Publishing is allowed only for active accounts, even when a client bypasses
-- the Next.js API and writes directly through PostgREST.
drop policy if exists posts_insert_own on public.posts;
create policy posts_insert_own on public.posts
  for insert to authenticated
  with check ((select auth.uid()) = author_id and (select public.is_active_user()));

drop policy if exists posts_update_own on public.posts;
create policy posts_update_own on public.posts
  for update to authenticated
  using ((select auth.uid()) = author_id and (select public.is_active_user()))
  with check ((select auth.uid()) = author_id and (select public.is_active_user()));

-- Social interactions are visible to their owners only. In particular, the
-- DELETE policy for follows must be based on follower_id; being followed does
-- not authorize deleting someone else's follow row.
drop policy if exists post_likes_own on public.post_likes;
create policy post_likes_select_own on public.post_likes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy post_likes_insert_active_own on public.post_likes
  for insert to authenticated
  with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy post_likes_delete_own on public.post_likes
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists post_saves_own on public.post_saves;
create policy post_saves_select_own on public.post_saves
  for select to authenticated using ((select auth.uid()) = user_id);
create policy post_saves_insert_active_own on public.post_saves
  for insert to authenticated
  with check ((select auth.uid()) = user_id and (select public.is_active_user()));
create policy post_saves_delete_own on public.post_saves
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists follows_own on public.follows;
create policy follows_select_parties on public.follows
  for select to authenticated
  using ((select auth.uid()) = follower_id or (select auth.uid()) = following_id);
create policy follows_insert_active_own on public.follows
  for insert to authenticated
  with check (
    (select auth.uid()) = follower_id
    and follower_id <> following_id
    and (select public.is_active_user())
  );
create policy follows_delete_own on public.follows
  for delete to authenticated using ((select auth.uid()) = follower_id);

-- Keep user-editable comment fields narrow. Soft deletion remains available to
-- the author, but the owner cannot move a comment, change its author/parent, or
-- pin it. A removed comment cannot be restored through a client session.
drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_active_own on public.comments
  for insert to authenticated
  with check ((select auth.uid()) = author_id and (select public.is_active_user()));

drop policy if exists comments_update_own on public.comments;
create policy comments_update_own on public.comments
  for update to authenticated
  using ((select auth.uid()) = author_id and (select public.is_active_user()))
  with check ((select auth.uid()) = author_id and (select public.is_active_user()));

revoke update on public.comments from authenticated;
grant update (content, is_removed) on public.comments to authenticated;

create or replace function public.prevent_comment_restore()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.is_removed and not new.is_removed
    and coalesce(auth.role(), '') <> 'service_role'
    and session_user not in ('postgres', 'supabase_admin') then
    raise exception 'Removed comments cannot be restored by a user.';
  end if;
  return new;
end;
$$;

drop trigger if exists comments_prevent_restore on public.comments;
create trigger comments_prevent_restore
  before update on public.comments
  for each row execute function public.prevent_comment_restore();

-- Prevent cross-post comment nesting, including direct PostgREST inserts.
create unique index if not exists comments_id_post_id_unique
  on public.comments (id, post_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'comments_parent_same_post_fk'
      and conrelid = 'public.comments'::regclass
  ) then
    alter table public.comments
      add constraint comments_parent_same_post_fk
      foreign key (parent_id, post_id)
      references public.comments (id, post_id)
      on delete cascade
      not valid;
  end if;
end;
$$;

-- Discussion and reply owners do not have user-facing edit actions. Revoke
-- direct UPDATE so they cannot set pinned/closed/removed/solution flags.
drop policy if exists discussions_write_own on public.discussions;
create policy discussions_insert_active_own on public.discussions
  for insert to authenticated
  with check ((select auth.uid()) = author_id and (select public.is_active_user()));
create policy discussions_delete_own on public.discussions
  for delete to authenticated using ((select auth.uid()) = author_id);
revoke update on public.discussions from authenticated;

drop policy if exists replies_write_own on public.replies;
create policy replies_insert_active_own on public.replies
  for insert to authenticated
  with check ((select auth.uid()) = author_id and (select public.is_active_user()));
create policy replies_delete_own on public.replies
  for delete to authenticated using ((select auth.uid()) = author_id);
revoke update on public.replies from authenticated;

-- Ensure reply parent and child belong to the same discussion. NOT VALID keeps
-- legacy rows in place while enforcing all new and changed rows.
create unique index if not exists replies_id_discussion_id_unique
  on public.replies (id, discussion_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'replies_parent_same_discussion_fk'
      and conrelid = 'public.replies'::regclass
  ) then
    alter table public.replies
      add constraint replies_parent_same_discussion_fk
      foreign key (parent_id, discussion_id)
      references public.replies (id, discussion_id)
      on delete cascade
      not valid;
  end if;
end;
$$;

-- Database-level reports are user-submitted evidence, never user-managed
-- moderation state.
drop policy if exists reports_reporter_insert on public.reports;
create policy reports_reporter_insert on public.reports
  for insert to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and status = 'OPEN'
    and assigned_to is null
    and resolution_note is null
    and (select public.is_active_user())
  );

-- Notification authors must be trusted server-side producers. The app uses
-- the service-role client for notifications generated by validated actions.
drop policy if exists notifications_actor_insert on public.notifications;
revoke insert on public.notifications from authenticated;
grant insert on public.notifications to service_role;

-- Post media may only be written by active authors to their own posts.
drop policy if exists post_media_write_own on public.post_media;
create policy post_media_write_active_own on public.post_media
  for all to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id
        and p.author_id = (select auth.uid())
        and (select public.is_active_user())
    )
  )
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_id
        and p.author_id = (select auth.uid())
        and (select public.is_active_user())
    )
  );
