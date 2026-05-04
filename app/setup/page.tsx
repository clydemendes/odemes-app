'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { SUPPORTED_CURRENCIES } from '@/lib/utils/currency'
import { useAppStore } from '@/lib/store/useAppStore'

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'pt', label: 'Português' },
  { code: 'fr', label: 'Français' },
]

export default function SetupPage() {
  const router = useRouter()
  const { setCurrency, setLanguage } = useAppStore()
  const [selectedCurrency, setSelectedCurrency] = useState('USD')
  const [selectedLanguage, setSelectedLanguage] = useState('en')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('profiles').update({
        currency: selectedCurrency,
        language: selectedLanguage,
        updated_at: new Date().toISOString(),
      }).eq('id', user.id)
      setCurrency(selectedCurrency)
      setLanguage(selectedLanguage)
    }
    router.push('/home')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md space-y-8">
        <div>
          <div className="text-xl font-bold tracking-tight mb-2">Odemes</div>
          <h2 className="text-2xl font-bold tracking-tight">One quick thing</h2>
          <p className="text-muted-foreground text-sm mt-1">Choose your currency and language to get started.</p>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-semibold">Currency</label>
            <div className="grid grid-cols-2 gap-2">
              {SUPPORTED_CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  onClick={() => setSelectedCurrency(c.code)}
                  className="flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all"
                  style={{
                    background: selectedCurrency === c.code ? 'var(--od-accent-tint)' : 'var(--background)',
                    borderColor: selectedCurrency === c.code ? 'var(--od-accent)' : 'var(--border)',
                    color: selectedCurrency === c.code ? 'var(--od-accent-text)' : 'var(--foreground)',
                  }}
                >
                  <span>{c.name}</span>
                  <span className="font-mono text-xs opacity-60">{c.code}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold">Language</label>
            <div className="flex gap-2 flex-wrap">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setSelectedLanguage(l.code)}
                  className="px-4 py-2 rounded-full border text-sm font-medium transition-all"
                  style={{
                    background: selectedLanguage === l.code ? 'var(--od-accent-tint)' : 'var(--background)',
                    borderColor: selectedLanguage === l.code ? 'var(--od-accent)' : 'var(--border)',
                    color: selectedLanguage === l.code ? 'var(--od-accent-text)' : 'var(--foreground)',
                  }}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Button className="w-full" onClick={handleSave} disabled={saving}
          style={{ background: 'var(--od-accent)' }}>
          {saving
            ? <><span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Saving…</>
            : 'Get started →'}
        </Button>
      </div>
    </div>
  )
}
