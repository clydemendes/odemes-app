import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/Sidebar'
import { BottomNav } from '@/components/layout/BottomNav'
import type { Profile } from '@/lib/types'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let profile: Profile | null = null
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    // Auth redirect disabled for local testing — uncomment before deploying:
    // if (!user) redirect('/login')
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single<Profile>()
      profile = data
    }
  } catch {
    // Supabase unreachable (no real env vars yet) — render shell without data
  }

  return (
    <div className="flex h-full min-h-screen">
      <Sidebar profile={profile} />
      <main className="flex-1 min-w-0 flex flex-col pb-16 md:pb-0 overflow-y-auto">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
