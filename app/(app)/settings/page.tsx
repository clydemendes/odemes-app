'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store/useAppStore'
import { SUPPORTED_CURRENCIES } from '@/lib/utils/currency'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import type { Profile } from '@/lib/types'

const LANGUAGES = [
  { code: 'en', label: 'English' }, { code: 'es', label: 'Español' },
  { code: 'pt', label: 'Português' }, { code: 'fr', label: 'Français' },
]

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on}
      className="relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors"
      style={{ background: on ? 'var(--od-accent)' : 'var(--border)' }}>
      <span className="h-5 w-5 rounded-full bg-white shadow transition-transform"
        style={{ transform: on ? 'translateX(20px)' : 'translateX(0)' }} />
    </button>
  )
}

function Row({ title, sub, control }: { title: string; sub?: string; control: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  )
}

export default function SettingsPage() {
  const router = useRouter()
  const { currency, darkMode, density, setCurrency, setDarkMode, setDensity } = useAppStore()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [email, setEmail] = useState('')
  const [haptics, setHaptics] = useState(true)
  const [notifs, setNotifs] = useState(false)
  const [reminders, setReminders] = useState(false)
  const [selectedCurrency, setSelectedCurrency] = useState(currency)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      setEmail(user.email ?? '')
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single<Profile>()
      if (data) {
        setProfile(data)
        setSelectedCurrency(data.currency)
        setNotifs(data.notifications_enabled)
        setReminders(data.income_reminders)
        setHaptics(data.haptics)
      }
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const saveProfile = async (updates: Partial<Profile>) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('profiles').update(updates).eq('id', user.id)
  }

  const handleCurrencyChange = async (code: string) => {
    setSelectedCurrency(code)
    setCurrency(code)
    await saveProfile({ currency: code })
  }

  const handleDarkMode = async (v: boolean) => {
    setDarkMode(v)
    document.documentElement.classList.toggle('dark', v)
    await saveProfile({ dark_mode: v })
  }

  const handleExport = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('transactions').select('*').eq('user_id', user.id)
    if (!data) return
    const header = 'date,type,category,amount,note,currency'
    const lines = data.map(r => `${r.date},${r.type},${r.category},${r.amount},"${r.note ?? ''}",${r.currency}`)
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url
    a.download = `odemes-export-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return
    const text = await file.text()
    const lines = text.split('\n').slice(1).filter(Boolean)
    const rows = lines.map(line => {
      const [date, type, category, amount, note, curr] = line.split(',')
      return { user_id: user.id, date: date?.trim(), type: type?.trim(), category: category?.trim(), amount: parseFloat(amount), note: note?.replace(/"/g, '').trim() || null, currency: curr?.trim() || currency }
    }).filter(r => r.date && r.type && r.category && !isNaN(r.amount))
    if (rows.length) await supabase.from('transactions').upsert(rows, { onConflict: 'user_id,date,category,amount' })
    e.target.value = ''
    alert(`Imported ${rows.length} transactions.`)
  }

  const handleDeleteAll = async () => {
    if (!deleteConfirm) { setDeleteConfirm(true); return }
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return
    setSaving(true)
    await Promise.all([
      supabase.from('transactions').delete().eq('user_id', user.id),
      supabase.from('recurring_transactions').delete().eq('user_id', user.id),
    ])
    setSaving(false)
    setDeleteConfirm(false)
    alert('All data deleted.')
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground text-sm mt-0.5">Manage preferences and your data.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Account */}
        <div className="rounded-2xl border p-5 space-y-1" style={{ background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Account</p>

          <div className="flex items-center gap-3 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
            <div className="h-11 w-11 rounded-xl grid place-items-center text-white font-bold shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--od-accent), var(--od-accent-deep))' }}>
              {email.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm truncate">{email}</p>
              <p className="text-xs text-muted-foreground">
                Joined {profile ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '—'}
              </p>
            </div>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pt-3 pb-1">Currency</p>
            <select
              value={selectedCurrency}
              onChange={e => handleCurrencyChange(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm bg-background"
            >
              {SUPPORTED_CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>{c.name} ({c.code})</option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground pt-1">Existing amounts are not converted.</p>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pt-3 pb-1">Language</p>
            <select
              value={profile?.language ?? 'en'}
              onChange={async e => await saveProfile({ language: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm bg-background"
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </div>
        </div>

        {/* Appearance & Notifications */}
        <div className="rounded-2xl border p-5" style={{ background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Appearance &amp; Notifications</p>
          <Separator className="mb-1" />
          <Row title="Dark mode" sub="Toggle dark theme"
            control={<Toggle on={darkMode} onClick={() => handleDarkMode(!darkMode)} />} />
          <Separator />
          <Row title="Compact density" sub="Tighter spacing in lists"
            control={<Toggle on={density === 'compact'} onClick={() => setDensity(density === 'compact' ? 'comfortable' : 'compact')} />} />
          <Separator />
          <Row title="Haptic feedback" sub="On supported devices"
            control={<Toggle on={haptics} onClick={async () => { setHaptics(!haptics); await saveProfile({ haptics: !haptics }) }} />} />
          <Separator />
          <Row title="Notifications" sub="Daily summary + weekly recap"
            control={<Toggle on={notifs} onClick={async () => { setNotifs(!notifs); await saveProfile({ notifications_enabled: !notifs }) }} />} />
          <Separator />
          <Row title="Income reminders" sub="Nudge to log income"
            control={<Toggle on={reminders} onClick={async () => { setReminders(!reminders); await saveProfile({ income_reminders: !reminders }) }} />} />
        </div>

        {/* Data */}
        <div className="rounded-2xl border p-5" style={{ background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Data</p>
          <Separator className="mb-1" />
          <Row title="Export CSV" sub="All transactions, all time"
            control={<Button variant="outline" size="sm" onClick={handleExport}>Export</Button>} />
          <Separator />
          <Row title="Import CSV" sub="Skips duplicates automatically"
            control={
              <Label className="cursor-pointer">
                <span className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-muted transition-colors">Import</span>
                <input type="file" accept=".csv" className="sr-only" onChange={handleImport} />
              </Label>
            } />
          <Separator />
          <Row title="Delete all data" sub="Cannot be undone"
            control={
              <Button variant="destructive" size="sm" onClick={handleDeleteAll} disabled={saving}>
                {deleteConfirm ? 'Tap again to confirm' : 'Delete'}
              </Button>
            } />
        </div>

        {/* Security */}
        <div className="rounded-2xl border p-5" style={{ background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Security</p>
          <Separator className="mb-1" />
          <Row title="Email" control={<span className="text-sm text-muted-foreground font-mono truncate max-w-[180px]">{email}</span>} />
          <Separator />
          <Row title="Supabase Auth" sub="Your session is encrypted"
            control={<span className="text-xs px-2 py-1 rounded-full font-medium" style={{ background: 'var(--od-income-tint)', color: 'var(--od-income)' }}>Active</span>} />
          <Separator />
          <Row title="Sign out everywhere" sub="Revokes all sessions"
            control={<Button variant="outline" size="sm" onClick={handleSignOut}>Sign out</Button>} />

          <div className="pt-4 mt-2 text-xs text-muted-foreground border-t" style={{ borderColor: 'var(--border)' }}>
            Odemes Web · v1.0.0 · Next.js 16 + Supabase
          </div>
        </div>
      </div>
    </div>
  )
}
