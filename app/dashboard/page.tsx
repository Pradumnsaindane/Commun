import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getDeveloperNews } from '@/lib/news'
import { ProductivityDashboard } from '@/components/dashboard/productivity-dashboard'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/dashboard')

  const [
    profileResult,
    activityResult,
    unreadResult,
    publishedPostsResult,
    followersResult,
    followingResult,
    savedPostsResult,
    recentPostsResult,
    newsResult,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('display_name,username,bio,avatar_url')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('product_events')
      .select('id,event_name,path,created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', user.id)
      .eq('read', false),
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', user.id)
      .eq('status', 'PUBLISHED'),
    supabase
      .from('follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('following_id', user.id),
    supabase
      .from('follows')
      .select('following_id', { count: 'exact', head: true })
      .eq('follower_id', user.id),
    supabase
      .from('post_saves')
      .select('post_id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    supabase
      .from('posts')
      .select('id,title,slug,post_type,published_at,created_at')
      .eq('author_id', user.id)
      .eq('status', 'PUBLISHED')
      .order('published_at', { ascending: false })
      .limit(4),
    getDeveloperNews({ supabase, limit: 4 }),
  ])

  const safeProfile = {
    display_name: profileResult.data?.display_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Developer',
    username: profileResult.data?.username || user.user_metadata?.username || null,
    bio: profileResult.data?.bio || null,
    avatar_url: profileResult.data?.avatar_url || null,
  }

  return (
    <ProductivityDashboard
      profile={safeProfile}
      userEmail={user.email ?? ''}
      recentActivity={activityResult.error ? [] : activityResult.data ?? []}
      recentActivityError={activityResult.error ? 'Recent activity could not be loaded.' : null}
      unreadNotificationsCount={unreadResult.error ? null : unreadResult.count ?? 0}
      publishedPostsCount={publishedPostsResult.error ? null : publishedPostsResult.count ?? 0}
      followersCount={followersResult.error ? null : followersResult.count ?? 0}
      followingCount={followingResult.error ? null : followingResult.count ?? 0}
      savedPostsCount={savedPostsResult.error ? null : savedPostsResult.count ?? 0}
      recentPosts={recentPostsResult.error ? [] : recentPostsResult.data ?? []}
      recentPostsError={recentPostsResult.error ? 'Your posts could not be loaded.' : null}
      recentNews={newsResult.items}
    />
  )
}
