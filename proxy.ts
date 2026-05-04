import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) =>
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          ),
      },
    },
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  const protectedPaths = ['/home', '/transactions', '/recurring', '/report', '/settings', '/setup']
  const isProtected = protectedPaths.some((p) => pathname.startsWith(p))

  // Auth guards disabled for local testing — re-enable before deploying
  // if (!user && isProtected) {
  //   return NextResponse.redirect(new URL('/login', request.url))
  // }
  // if (user && (pathname === '/login' || pathname === '/signup')) {
  //   return NextResponse.redirect(new URL('/home', request.url))
  // }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
