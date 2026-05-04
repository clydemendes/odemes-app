'use client'
import { useState, useEffect, useCallback } from 'react'
import { addMonths, addYears, differenceInCalendarDays, format } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store/useAppStore'
import { formatAmount } from '@/lib/utils/currency'
import { todayISO } from '@/lib/utils/dates'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { RecurringTransaction, TransactionType, Frequency } from '@/lib/types'

function PlusIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg> }
function CheckIcon() { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg> }
function EditIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> }
function TrashIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg> }

function dueBadge(nextDue: string): { label: string; color: string; bg: string } | null {
  const days = differenceInCalendarDays(new Date(nextDue), new Date())
  if (days <= 0) return { label: 'Due today', color: 'var(--od-expense)', bg: 'var(--od-expense-tint)' }
  if (days <= 7)  return { label: `In ${days}d`,   color: 'var(--od-warn)',    bg: 'var(--od-warn-tint)' }
  return null
}

interface FormState {
  type: TransactionType
  amount: string
  category: string
  frequency: Frequency
  next_due_date: string
  note: string
}

const emptyForm = (): FormState => ({
  type: 'expense', amount: '', category: '', frequency: 'monthly',
  next_due_date: format(addMonths(new Date(), 1), 'yyyy-MM-dd'), note: '',
})

export default function RecurringPage() {
  const { currency } = useAppStore()
  const [rows, setRows] = useState<RecurringTransaction[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState<string | null>(null)

  const supabase = createClient()

  const loadData = useCallback(async (uid: string) => {
    setLoading(true)
    const { data } = await supabase
      .from('recurring_transactions')
      .select('*')
      .eq('user_id', uid)
      .eq('is_active', true)
      .order('next_due_date', { ascending: true })
    setRows((data ?? []) as RecurringTransaction[])
    setLoading(false)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) { setUserId(user.id); loadData(user.id) }
    })
  }, [loadData]) // eslint-disable-line react-hooks/exhaustive-deps

  const openNew = () => { setForm(emptyForm()); setEditingId(null); setDialogOpen(true) }

  const openEdit = (r: RecurringTransaction) => {
    setForm({
      type: r.type, amount: r.amount.toFixed(2), category: r.category,
      frequency: r.frequency, next_due_date: r.next_due_date, note: r.note ?? '',
    })
    setEditingId(r.id)
    setDialogOpen(true)
  }

  const saveForm = async () => {
    if (!userId || !form.amount || !form.category) return
    setSaving(true)
    const payload = {
      user_id: userId,
      amount: parseFloat(form.amount),
      type: form.type,
      category: form.category,
      frequency: form.frequency,
      next_due_date: form.next_due_date,
      note: form.note || null,
      currency,
    }
    if (editingId) {
      await supabase.from('recurring_transactions').update(payload).eq('id', editingId).eq('user_id', userId)
    } else {
      await supabase.from('recurring_transactions').insert(payload)
    }
    setSaving(false)
    setDialogOpen(false)
    loadData(userId)
  }

  const deleteRow = async (id: string) => {
    if (!userId) return
    await supabase.from('recurring_transactions').update({ is_active: false }).eq('id', id).eq('user_id', userId)
    loadData(userId)
  }

  const confirmPayment = async (r: RecurringTransaction) => {
    if (!userId) return
    setConfirming(r.id)
    const today = todayISO()
    const nextDate = r.frequency === 'monthly'
      ? format(addMonths(new Date(r.next_due_date), 1), 'yyyy-MM-dd')
      : format(addYears(new Date(r.next_due_date), 1), 'yyyy-MM-dd')

    await Promise.all([
      supabase.from('transactions').insert({
        user_id: userId, amount: r.amount, type: r.type,
        category: r.category, note: r.note, date: today, currency: r.currency,
      }),
      supabase.from('recurring_transactions')
        .update({ next_due_date: nextDate, last_processed_date: today })
        .eq('id', r.id).eq('user_id', userId),
    ])
    setConfirming(null)
    loadData(userId)
  }

  const monthlyOut = rows.filter(r => r.type === 'expense' && r.frequency === 'monthly').reduce((s, r) => s + r.amount, 0)
  const monthlyIn  = rows.filter(r => r.type === 'income'  && r.frequency === 'monthly').reduce((s, r) => s + r.amount, 0)

  return (
    <div className="p-6 space-y-5 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Recurring</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Bills, subscriptions, and regular income.</p>
        </div>
        <Button className="gap-1.5 text-sm" style={{ background: 'var(--od-accent)' }} onClick={openNew}>
          <PlusIcon /> New recurring
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Monthly outgoing', value: monthlyOut, color: 'var(--od-expense)', prefix: '−', sub: `${rows.filter(r => r.type === 'expense' && r.frequency === 'monthly').length} active` },
          { label: 'Monthly incoming', value: monthlyIn,  color: 'var(--od-income)',  prefix: '+', sub: `${rows.filter(r => r.type === 'income'  && r.frequency === 'monthly').length} active` },
          { label: 'Net per month',    value: Math.abs(monthlyIn - monthlyOut), color: monthlyIn - monthlyOut >= 0 ? 'var(--od-income)' : 'var(--od-expense)', prefix: monthlyIn - monthlyOut >= 0 ? '+' : '−', sub: 'After fixed expenses' },
        ].map(({ label, value, color, prefix, sub }) => (
          <div key={label} className="rounded-2xl border p-5 space-y-1" style={{ background: 'var(--card)' }}>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
            <p className="font-mono text-2xl font-bold mt-1" style={{ color }}>{prefix}{formatAmount(value, currency)}</p>
            <p className="text-xs text-muted-foreground">{sub}</p>
          </div>
        ))}
      </div>

      {/* List */}
      <div className="rounded-2xl border overflow-hidden" style={{ background: 'var(--card)' }}>
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="font-semibold text-sm">All recurring · {rows.length}</h3>
          <span className="text-xs text-muted-foreground font-mono">sorted by next due</span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-muted-foreground text-sm">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted-foreground text-sm">No recurring transactions yet.</p>
            <button onClick={openNew} className="text-sm mt-2 font-medium" style={{ color: 'var(--od-accent)' }}>Add one →</button>
          </div>
        ) : rows.map(r => {
          const badge = dueBadge(r.next_due_date)
          const isConfirming = confirming === r.id
          return (
            <div key={r.id} className="flex items-center gap-4 px-5 py-4 border-b last:border-0"
              style={{ borderColor: 'var(--border)' }}>
              {/* Avatar */}
              <div className="h-10 w-10 rounded-xl grid place-items-center text-sm font-bold shrink-0"
                style={{ background: r.type === 'income' ? 'var(--od-income-tint)' : 'var(--od-bg-warm)', color: r.type === 'income' ? 'var(--od-income)' : 'var(--od-text-2)' }}>
                {r.category[0]}
              </div>
              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{r.category}</p>
                <p className="text-xs text-muted-foreground truncate">{r.note || r.frequency}</p>
              </div>
              {/* Frequency */}
              <span className="text-xs font-medium px-2.5 py-1 rounded-full capitalize hidden sm:block"
                style={{ background: 'var(--od-bg-warm)', color: 'var(--muted-foreground)' }}>
                {r.frequency}
              </span>
              {/* Due badge */}
              {badge ? (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full shrink-0"
                  style={{ background: badge.bg, color: badge.color }}>
                  {badge.label}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground font-mono shrink-0">
                  {format(new Date(r.next_due_date), 'MMM d')}
                </span>
              )}
              {/* Amount */}
              <span className="font-mono text-sm font-bold shrink-0"
                style={{ color: r.type === 'income' ? 'var(--od-income)' : 'var(--od-expense)' }}>
                {r.type === 'income' ? '+' : '−'}{formatAmount(r.amount, r.currency)}
              </span>
              {/* Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                {badge && badge.label === 'Due today' && (
                  <Button size="sm" className="gap-1 text-xs" style={{ background: 'var(--od-accent)' }}
                    onClick={() => confirmPayment(r)} disabled={isConfirming}>
                    {isConfirming
                      ? <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : <><CheckIcon /> Confirm</>}
                  </Button>
                )}
                <button onClick={() => openEdit(r)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                  <EditIcon />
                </button>
                <button onClick={() => deleteRow(r.id)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                  <TrashIcon />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit recurring' : 'New recurring'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Type toggle */}
            <div className="flex rounded-xl p-1 gap-1" style={{ background: 'var(--od-bg-warm)' }}>
              {(['expense', 'income'] as const).map(t => (
                <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                  className="flex-1 py-2 rounded-lg text-sm font-semibold capitalize transition-all"
                  style={{
                    background: form.type === t ? 'var(--background)' : 'transparent',
                    color: form.type === t ? (t === 'expense' ? 'var(--od-expense)' : 'var(--od-income)') : 'var(--muted-foreground)',
                  }}>{t}</button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value.replace(/[^0-9.]/g, '') }))} placeholder="0.00" className="font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="e.g. Spotify" />
              </div>
              <div className="space-y-1.5">
                <Label>Frequency</Label>
                <div className="flex rounded-xl p-0.5 gap-0.5" style={{ background: 'var(--od-bg-warm)' }}>
                  {(['monthly', 'yearly'] as const).map(freq => (
                    <button key={freq} onClick={() => setForm(f => ({ ...f, frequency: freq }))}
                      className="flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all"
                      style={{
                        background: form.frequency === freq ? 'var(--background)' : 'transparent',
                        color: form.frequency === freq ? 'var(--foreground)' : 'var(--muted-foreground)',
                      }}>{freq}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Next due date</Label>
              <Input type="date" value={form.next_due_date} onChange={e => setForm(f => ({ ...f, next_due_date: e.target.value }))} className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>Note</Label>
              <Input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="Optional" />
            </div>
            <div className="flex gap-2 pt-2 justify-end">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={saveForm} disabled={saving || !form.amount || !form.category}
                style={{ background: 'var(--od-accent)' }}>
                {saving ? 'Saving…' : editingId ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
