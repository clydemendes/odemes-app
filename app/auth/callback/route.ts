import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        // Check if this user has completed onboarding (currency set to non-default)
        const { data: profile } = await supabase
          .from('profiles')
          .select('currency, created_at, updated_at')
          .eq('id', user.id)
          .single()

        // New user if profile was just created (created_at ≈ updated_at within 5s)
        const isNew = profile
          ? Math.abs(new Date(profile.updated_at).getTime() - new Date(profile.created_at).getTime()) < 5000
          : true

        return NextResponse.redirect(new URL(isNew ? '/setup' : '/home', origin))
      }
    }
  }

  return NextResponse.redirect(new URL('/login?error=auth', origin))
}
