'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store/useAppStore'
import { formatAmount } from '@/lib/utils/currency'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/utils/categories'
import { todayISO, relativeDate } from '@/lib/utils/dates'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Transaction, TransactionType } from '@/lib/types'
import { format } from 'date-fns'

function CheckIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
}
function ArrowUpIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>
}
function ArrowDownIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/></svg>
}

export default function HomePage() {
  const { currency } = useAppStore()
  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [recent, setRecent] = useState<Transaction[]>([])
  const [todayStats, setTodayStats] = useState({ income: 0, expense: 0, count: 0 })
  const [monthStats, setMonthStats] = useState({ income: 0, expense: 0 })
  const [userId, setUserId] = useState<string | null>(null)
  const [userCategories, setUserCategories] = useState<string[]>([])

  const supabase = createClient()

  const loadData = useCallback(async (uid: string) => {
    const today = todayISO()
    const monthStart = today.slice(0, 7) + '-01'

    const [{ data: recentData }, { data: todayData }, { data: monthData }, { data: catData }] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', uid)
        .order('created_at', { ascending: false }).limit(8),
      supabase.from('transactions').select('amount,type').eq('user_id', uid).eq('date', today),
      supabase.from('transactions').select('amount,type').eq('user_id', uid)
        .gte('date', monthStart).lte('date', today),
      supabase.from('transactions').select('category').eq('user_id', uid),
    ])

    setRecent((recentData ?? []) as Transaction[])

    const todayInc = (todayData ?? []).filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
    const todayExp = (todayData ?? []).filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
    setTodayStats({ income: todayInc, expense: todayExp, count: (todayData ?? []).length })

    const mInc = (monthData ?? []).filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
    const mExp = (monthData ?? []).filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
    setMonthStats({ income: mInc, expense: mExp })

    const uniqueCats = [...new Set((catData ?? []).map(r => r.category))]
    setUserCategories(uniqueCats)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) { setUserId(user.id); loadData(user.id) }
    })
  }, [loadData]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async (addAnother = false) => {
    if (!userId || !amount || !category) return
    setSaving(true)
    const { error } = await supabase.from('transactions').insert({
      user_id: userId,
      amount: parseFloat(amount),
      type,
      category,
      note: note || null,
      date,
      currency,
    })
    setSaving(false)
    if (!error) {
      if (addAnother) {
        setAmount(''); setCategory(''); setNote('')
      } else {
        setSaved(true)
        setAmount(''); setCategory(''); setNote('')
        setTimeout(() => setSaved(false), 2000)
      }
      loadData(userId)
    }
  }

  const defaultCats = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES
  const cats = [...new Set([...userCategories, ...defaultCats])]
    .filter(c => type === 'expense' ? !INCOME_CATEGORIES.includes(c) || userCategories.includes(c) : !EXPENSE_CATEGORIES.includes(c) || userCategories.includes(c))
    .slice(0, 12)

  const todayNet = todayStats.income - todayStats.expense
  const savingsRate = monthStats.income > 0
    ? ((monthStats.income - monthStats.expense) / monthStats.income * 100).toFixed(0)
    : '—'

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Quick entry</h2>
        <p className="text-muted-foreground text-sm mt-0.5">
          {format(new Date(), 'EEEE, MMMM d')} · Log income or expenses in seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6">
        {/* Entry form */}
        <div className="rounded-2xl border p-6 space-y-5" style={{ background: 'var(--card)' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">New transaction</h3>
            <span className="text-xs text-muted-foreground font-mono">{relativeDate(date)}</span>
          </div>

          {/* Type toggle */}
          <div className="flex rounded-xl p-1 gap-1" style={{ background: 'var(--od-bg-warm)' }}>
            {(['expense', 'income'] as const).map((t) => (
              <button key={t} onClick={() => { setType(t); setCategory('') }}
                className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all capitalize"
                style={{
                  background: type === t ? 'var(--background)' : 'transparent',
                  color: type === t ? (t === 'expense' ? 'var(--od-expense)' : 'var(--od-income)') : 'var(--muted-foreground)',
                  boxShadow: type === t ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                }}>
                {t}
              </button>
            ))}
          </div>

          {/* Amount */}
          <div className="rounded-xl border-2 px-4 py-4 flex items-baseline gap-2 transition-colors"
            style={{ borderColor: type === 'income' ? 'var(--od-income)' : 'var(--od-expense)' }}>
            <span className="font-mono text-xl text-muted-foreground font-medium">
              {new Intl.NumberFormat(undefined, { style: 'currency', currency }).formatToParts(0).find(p => p.type === 'currency')?.value}
            </span>
            <input
              value={amount}
              onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              placeholder="0.00"
              className="flex-1 bg-transparent border-0 outline-none font-mono text-4xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground/30 w-0"
            />
            <span className="font-mono text-xs text-muted-foreground">{currency}</span>
          </div>

          {/* Category chips */}
          <div className="space-y-2">
            <Label>Category</Label>
            <div className="flex flex-wrap gap-2">
              {cats.map(c => (
                <button key={c} onClick={() => setCategory(c)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
                  style={{
                    background: category === c ? 'var(--od-accent-tint)' : 'var(--od-bg-warm)',
                    borderColor: category === c ? 'var(--od-accent)' : 'transparent',
                    color: category === c ? 'var(--od-accent-text)' : 'var(--muted-foreground)',
                  }}>
                  {c}
                </button>
              ))}
            </div>
            <Input placeholder="Or type a custom category…" value={category}
              onChange={e => setCategory(e.target.value)} className="mt-1" />
          </div>

          {/* Note + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Note</Label>
              <Input placeholder="Optional" value={note} onChange={e => setNote(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="font-mono" />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1 text-sm" onClick={() => handleSave(true)}
              disabled={saving || !amount || !category}>
              Save &amp; add another
            </Button>
            <Button className="flex-1 gap-1.5" onClick={() => handleSave(false)}
              disabled={saving || !amount || !category}
              style={{ background: saved ? 'var(--od-income)' : 'var(--od-accent)' }}>
              {saving
                ? <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : saved ? <><CheckIcon /> Saved!</>
                : <><CheckIcon /> Save</>}
            </Button>
          </div>
        </div>

        {/* Right: summary + recent */}
        <div className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Today's net", value: formatAmount(Math.abs(todayNet), currency), color: todayNet >= 0 ? 'var(--od-income)' : 'var(--od-expense)', prefix: todayNet >= 0 ? '+' : '−', sub: `${todayStats.count} entries` },
              { label: 'This month', value: formatAmount(monthStats.income - monthStats.expense, currency), color: 'var(--foreground)', prefix: '', sub: `${formatAmount(monthStats.income, currency)} in` },
              { label: 'Savings rate', value: savingsRate === '—' ? '—' : `${savingsRate}%`, color: 'var(--od-accent)', prefix: '', sub: savingsRate !== '—' && Number(savingsRate) >= 50 ? 'Grade A' : '' },
            ].map(({ label, value, color, prefix, sub }) => (
              <div key={label} className="rounded-xl border p-4 space-y-1" style={{ background: 'var(--card)' }}>
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
                <p className="font-mono text-lg font-bold tracking-tight" style={{ color }}>{prefix}{value}</p>
                <p className="text-xs text-muted-foreground">{sub}</p>
              </div>
            ))}
          </div>

          {/* Recent */}
          <div className="rounded-2xl border overflow-hidden" style={{ background: 'var(--card)' }}>
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-semibold text-sm">Recent activity</h3>
              <a href="/transactions" className="text-xs text-muted-foreground hover:text-foreground transition-colors">View all →</a>
            </div>
            {recent.length === 0 ? (
              <div className="px-5 py-10 text-center text-muted-foreground text-sm">
                No transactions yet. Add your first one!
              </div>
            ) : (
              <div>
                {recent.map((t) => (
                  <div key={t.id} className="grid grid-cols-[32px_1fr_auto] gap-3 items-center px-5 py-3 border-b last:border-0 transition-colors hover:bg-muted/30"
                    style={{ borderColor: 'var(--border)' }}>
                    <div className="h-8 w-8 rounded-lg grid place-items-center"
                      style={{ background: t.type === 'income' ? 'var(--od-income-tint)' : 'var(--od-expense-tint)', color: t.type === 'income' ? 'var(--od-income)' : 'var(--od-expense)' }}>
                      {t.type === 'income' ? <ArrowDownIcon /> : <ArrowUpIcon />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{t.category}</p>
                      <p className="text-xs text-muted-foreground truncate">{t.note || '—'} · {relativeDate(t.date)}</p>
                    </div>
                    <p className="font-mono text-sm font-semibold" style={{ color: t.type === 'income' ? 'var(--od-income)' : 'var(--od-expense)' }}>
                      {t.type === 'income' ? '+' : '−'}{formatAmount(t.amount, t.currency)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
