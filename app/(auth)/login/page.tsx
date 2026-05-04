'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.28-1.93-6.15-4.53H2.18v2.84A11 11 0 0012 23z"/>
      <path fill="#FBBC05" d="M5.85 14.11A6.6 6.6 0 015.5 12c0-.73.13-1.44.35-2.11V7.05H2.18A11 11 0 001 12c0 1.78.43 3.46 1.18 4.95l3.67-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.67 2.84C6.72 7.31 9.14 5.38 12 5.38z"/>
    </svg>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState<'email' | 'google' | null>(null)

  const supabase = createClient()

  const handleGoogle = async () => {
    setError(null)
    setLoading('google')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) { setError(error.message); setLoading(null) }
  }

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading('email')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(null) }
    else router.push('/home')
  }

  return (
    <div className="min-h-screen flex">
      {/* Left — marketing panel */}
      <aside className="hidden lg:flex lg:w-[44%] flex-col justify-between p-12"
        style={{ background: 'linear-gradient(160deg, #1a1a1a 0%, #2c2b28 100%)' }}>
        <div>
          <div className="text-white font-bold text-xl tracking-tight mb-12">Odemes</div>
          <p className="text-zinc-400 text-sm font-medium uppercase tracking-widest mb-4">Personal finance, in plain sight</p>
          <h1 className="text-white text-4xl font-bold leading-tight tracking-tight mb-6">
            Two taps a day.<br/>One honest grade.
          </h1>
          <p className="text-zinc-400 text-base leading-relaxed max-w-sm">
            Log income and expenses in seconds. Odemes scores your month from <strong className="text-white">A to F</strong> so you always know where you stand.
          </p>
        </div>

        {/* Mini receipt card */}
        <div className="rounded-2xl p-6 space-y-4" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div className="flex justify-between text-sm">
            <span className="text-zinc-400">April 2026</span>
            <span className="text-white font-mono font-semibold">$2,800 net</span>
          </div>
          <div className="h-2 rounded-full" style={{ background: 'rgba(255,255,255,0.1)' }}>
            <div className="h-full rounded-full" style={{ width: '78%', background: 'var(--od-income)' }} />
          </div>
          <div className="flex items-center gap-3">
            <div className="text-3xl font-bold" style={{ color: 'var(--od-income)' }}>A</div>
            <div>
              <div className="text-white text-sm font-semibold">You&apos;re on track</div>
              <div className="text-zinc-400 text-xs">Saved 78% of target</div>
            </div>
          </div>
          <div className="border-t pt-4 space-y-1" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            {[['Income', '+$5,420'], ['Expenses', '−$2,620'], ['Net', '+$2,800']].map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-zinc-400">{k}</span>
                <span className="text-white font-mono">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-zinc-500 text-xs">Trusted by 42,000 mindful spenders</p>
      </aside>

      {/* Right — form */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="lg:hidden text-xl font-bold tracking-tight mb-2">Odemes</div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
            <p className="text-muted-foreground text-sm mt-1">Pick up where you left off.</p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            onClick={handleGoogle}
            disabled={loading !== null}
          >
            {loading === 'google' ? <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <GoogleIcon />}
            Continue with Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
            <div className="relative flex justify-center text-xs uppercase text-muted-foreground">
              <span className="bg-background px-2">or with email</span>
            </div>
          </div>

          <form onSubmit={handleEmail} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" autoComplete="email"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <Label htmlFor="password">Password</Label>
                <button type="button" className="text-xs text-muted-foreground hover:text-foreground">Forgot?</button>
              </div>
              <div className="relative">
                <Input id="password" type={showPw ? 'text' : 'password'} placeholder="••••••••"
                  autoComplete="current-password" value={password}
                  onChange={e => setPassword(e.target.value)} required minLength={6} />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs">
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading !== null}
              style={{ background: 'var(--od-accent)' }}>
              {loading === 'email'
                ? <><span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Signing in…</>
                : 'Sign in'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            New to Odemes?{' '}
            <Link href="/signup" className="font-medium text-foreground hover:underline">Create an account</Link>
          </p>
        </div>
      </main>
    </div>
  )
}
