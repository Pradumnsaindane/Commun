-- Public engagement counts without exposing individual likes or saves.
-- The function bypasses table RLS only for aggregate counts and only when the
-- caller can already read the requested published post.
create or replace function public.get_post_engagement_counts(p_post_ids uuid[])
returns table (
  post_id uuid,
  like_count bigint,
  comment_count bigint
)
language sql
stable
security definer
set search_path = public
as $function$
  select
    p.id as post_id,
    (
      select count(*)::bigint
      from public.post_likes as likes
      where likes.post_id = p.id
    ) as like_count,
    (
      select count(*)::bigint
      from public.comments as comments
      where comments.post_id = p.id
        and comments.is_removed = false
    ) as comment_count
  from public.posts as p
  where p.id = any(coalesce(p_post_ids, array[]::uuid[]))
    and coalesce(cardinality(p_post_ids), 0) between 1 and 20
    and p.status = 'PUBLISHED'
    and (
      p.access_level = 'FREE'
      or p.author_id = (select auth.uid())
      or public.has_active_membership(p.author_id)
      or (select auth.jwt() -> 'app_metadata' ->> 'role') in ('MODERATOR', 'ADMIN')
    );
$function$;

revoke all on function public.get_post_engagement_counts(uuid[]) from public;
grant execute on function public.get_post_engagement_counts(uuid[]) to anon, authenticated;
comment on function public.get_post_engagement_counts(uuid[]) is
  'Returns aggregate likes/comments for up to 20 published posts visible to the caller; individual interaction rows remain protected by RLS.';
