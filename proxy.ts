import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import {
  getSupabasePublishableKey,
  getSupabaseUrl,
  hasSupabaseConfiguration,
} from '@/lib/env'

const protectedPaths = [
  '/app',
  '/dashboard',
  '/tasks',
  '/calendar',
  '/meetings',
  '/notes',
  '/knowledge',
  '/analytics',
  '/profile/me',
  '/settings',
  '/saved',
  '/notifications',
  '/feed',
  '/compose',
  '/write',
  '/moderation',
  '/admin',
]
const authPaths = ['/login', '/register', '/signup']

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const pathname = request.nextUrl.pathname
  const isProtected = protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  )
  const loginRedirect = () => {
    const login = new URL('/login', request.url)
    login.searchParams.set('next', `${pathname}${request.nextUrl.search}`)
    return NextResponse.redirect(login)
  }

  // Without a real Supabase project, no session can be trusted. Fail closed on
  // protected pages instead of silently skipping the auth gate. The previous
  // behaviour treated `.env.example` placeholders as configured and either
  // performed pointless DNS lookups or let requests continue after an error.
  if (!hasSupabaseConfiguration()) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'The data service is not configured.' },
        { status: 503, headers: { 'cache-control': 'no-store' } }
      )
    }
    return isProtected ? loginRedirect() : response
  }

  // Proxy is only an optimistic navigation gate. API routes authorize inside
  // their service boundary, while public routes have no reason to call
  // Supabase Auth. Skipping this network lookup avoids a duplicate auth call
  // on every API request and removes Auth latency from public pages.
  if (!isProtected && !authPaths.includes(pathname)) return response

  try {
    const supabase = createServerClient(
      getSupabaseUrl(),
      getSupabasePublishableKey(),
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookies) => {
            cookies.forEach(({ name, value }) => request.cookies.set(name, value))
            response = NextResponse.next({ request })
            cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          },
        },
      }
    )
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (isProtected && !user) {
      return loginRedirect()
    }

    if (authPaths.includes(pathname) && user) {
      return NextResponse.redirect(new URL('/feed', request.url))
    }
  } catch (err) {
    console.error('Proxy auth check error:', err)
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'The authentication service is temporarily unavailable.' },
        { status: 503, headers: { 'cache-control': 'no-store' } }
      )
    }
    // A failed auth check must not expose protected pages. Public pages keep
    // rendering so an outage does not take down the entire marketing surface.
    if (isProtected) return loginRedirect()
  }

  return response
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
