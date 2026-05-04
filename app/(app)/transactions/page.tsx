'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store/useAppStore'
import { formatAmount } from '@/lib/utils/currency'
import { cn } from '@/lib/utils'
import { getPeriodRange, getPeriodLabel, advancePeriod, relativeDate } from '@/lib/utils/dates'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import type { Transaction, TransactionType, Period } from '@/lib/types'
import { format } from 'date-fns'

function DownloadIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg> }
function PlusIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg> }
function ArrowLeftIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg> }
function ArrowRightIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg> }
function TrashIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg> }
function ArrowUpIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg> }
function ArrowDownIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/></svg> }

const PERIODS: Period[] = ['day', 'week', 'month', 'year', 'overall']

export default function TransactionsPage() {
  const { currency } = useAppStore()
  const [period, setPeriod] = useState<Period>('month')
  const [anchor, setAnchor] = useState(new Date())
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState<Transaction[]>([])
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Edit form state
  const [editAmount, setEditAmount] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [editNote, setEditNote] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editSaving, setEditSaving] = useState(false)

  const supabase = createClient()

  const loadData = useCallback(async (uid: string) => {
    setLoading(true)
    const { start, end } = getPeriodRange(period, anchor)
    let query = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', uid)
      .gte('date', format(start, 'yyyy-MM-dd'))
      .lte('date', format(end, 'yyyy-MM-dd'))
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })

    if (typeFilter !== 'all') query = query.eq('type', typeFilter)
    if (search) query = query.ilike('category', `%${search}%`)

    const { data } = await query
    setRows((data ?? []) as Transaction[])
    setLoading(false)
  }, [period, anchor, typeFilter, search]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) { setUserId(user.id); loadData(user.id) }
    })
  }, [loadData]) // eslint-disable-line react-hooks/exhaustive-deps

  const income   = rows.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
  const expenses = rows.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
  const net      = income - expenses

  // Group by date
  const groups: Record<string, Transaction[]> = {}
  rows.forEach(r => { (groups[r.date] = groups[r.date] || []).push(r) })
  const dates = Object.keys(groups).sort((a, b) => b.localeCompare(a))

  const openEdit = (t: Transaction) => {
    setEditing(t)
    setEditAmount(t.amount.toFixed(2))
    setEditCategory(t.category)
    setEditNote(t.note ?? '')
    setEditDate(t.date)
  }

  const saveEdit = async () => {
    if (!editing || !userId) return
    setEditSaving(true)
    await supabase.from('transactions')
      .update({ amount: parseFloat(editAmount), category: editCategory, note: editNote || null, date: editDate })
      .eq('id', editing.id).eq('user_id', userId)
    setEditSaving(false)
    setEditing(null)
    loadData(userId)
  }

  const deleteRow = async () => {
    if (!editing || !userId) return
    await supabase.from('transactions').delete().eq('id', editing.id).eq('user_id', userId)
    setEditing(null)
    loadData(userId)
  }

  const exportCSV = () => {
    const header = 'date,type,category,amount,note,currency'
    const lines = rows.map(r =>
      `${r.date},${r.type},${r.category},${r.amount},"${r.note ?? ''}",${r.currency}`,
    )
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `odemes-${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-6 space-y-5 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Search, filter, and edit your history.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-1.5 text-sm" onClick={exportCSV}><DownloadIcon /> Export CSV</Button>
          <Button className="gap-1.5 text-sm bg-od-accent text-white hover:bg-od-accent/90"
            onClick={() => window.location.href = '/home'}><PlusIcon /> Add</Button>
        </div>
      </div>

      {/* Summary */}
      <div className="rounded-2xl border overflow-hidden bg-card">
        <div className="grid grid-cols-3 divide-x divide-border">
          {[
            { label: 'Income', value: income, textClass: 'text-od-income', prefix: '+' },
            { label: 'Expenses', value: expenses, textClass: 'text-od-expense', prefix: '−' },
            {
              label: 'Net',
              value: Math.abs(net),
              textClass: net >= 0 ? 'text-od-income' : 'text-od-expense',
              prefix: net >= 0 ? '+' : '−',
            },
          ].map(({ label, value, textClass, prefix }) => (
            <div key={label} className="px-6 py-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
              <p className={cn('font-mono text-2xl font-bold mt-1.5', textClass)}>
                {prefix}{formatAmount(value, currency)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter bar */}
      <div className="rounded-2xl border px-4 py-3 flex flex-wrap gap-3 items-center bg-card">
        {/* Period */}
        <div className="flex rounded-lg p-0.5 gap-0.5 bg-od-bg-warm">
          {PERIODS.map(p => (
            <button key={p} onClick={() => { setPeriod(p); setAnchor(new Date()) }}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all',
                period === p ? 'bg-background text-foreground' : 'bg-transparent text-muted-foreground',
              )}>{p}</button>
          ))}
        </div>

        {/* Date nav */}
        {period !== 'overall' && (
          <div className="flex items-center gap-1">
            <button onClick={() => setAnchor(a => advancePeriod(period, a, -1))}
              className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-muted transition-colors">
              <ArrowLeftIcon />
            </button>
            <span className="font-mono text-xs font-semibold px-1 min-w-[110px] text-center">
              {getPeriodLabel(period, anchor)}
            </span>
            <button onClick={() => setAnchor(a => advancePeriod(period, a, 1))}
              className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-muted transition-colors">
              <ArrowRightIcon />
            </button>
          </div>
        )}

        <div className="flex-1" />

        {/* Type filter */}
        <div className="flex gap-1.5">
          {(['all', 'income', 'expense'] as const).map(f => (
            <button key={f} onClick={() => setTypeFilter(f)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-semibold border capitalize transition-all',
                typeFilter === f
                  ? 'bg-od-accent-tint border-od-accent text-od-accent-text'
                  : 'bg-od-bg-warm border-transparent text-muted-foreground',
              )}>{f}</button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
          <Input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm w-48" />
        </div>
      </div>

      {/* List */}
      <div className="rounded-2xl border overflow-hidden bg-card">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">Loading…</div>
        ) : dates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-muted-foreground text-sm">No transactions found.</p>
            <a href="/home" className="text-sm mt-2 font-medium text-od-accent">Add one →</a>
          </div>
        ) : dates.map(d => {
          const list = groups[d]
          const dayNet = list.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
          return (
            <div key={d}>
              {/* Date group header */}
              <div className="flex justify-between items-center px-5 py-2.5 border-y bg-od-bg-warm border-border">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {relativeDate(d)} <span className="opacity-60 ml-1">{format(new Date(d), 'MMM d')}</span>
                </span>
                <span className={cn('font-mono text-xs font-semibold', dayNet >= 0 ? 'text-od-income' : 'text-od-expense')}>
                  {dayNet >= 0 ? '+' : '−'}{formatAmount(Math.abs(dayNet), currency)}
                </span>
              </div>
              {/* Rows */}
              {list.map(t => (
                <button key={t.id} onClick={() => openEdit(t)}
                  className="w-full grid grid-cols-[32px_1fr_90px_100px] gap-4 items-center px-5 py-3 border-b border-border last:border-0 text-left hover:bg-muted/30 transition-colors">
                  <div
                    className={cn(
                      'h-8 w-8 rounded-lg grid place-items-center',
                      t.type === 'income' ? 'bg-od-income-tint text-od-income' : 'bg-od-expense-tint text-od-expense',
                    )}>
                    {t.type === 'income' ? <ArrowDownIcon /> : <ArrowUpIcon />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.category}</p>
                    <p className="text-xs text-muted-foreground truncate">{t.note || '—'}</p>
                  </div>
                  <Badge variant="outline" className="text-xs capitalize justify-self-start">{t.type}</Badge>
                  <p
                    className={cn(
                      'font-mono text-sm font-semibold text-right',
                      t.type === 'income' ? 'text-od-income' : 'text-od-expense',
                    )}>
                    {t.type === 'income' ? '+' : '−'}{formatAmount(t.amount, t.currency)}
                  </p>
                </button>
              ))}
            </div>
          )
        })}
      </div>

      {/* Edit Modal */}
      <Dialog open={!!editing} onOpenChange={o => { if (!o) setEditing(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit transaction</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input value={editAmount} onChange={e => setEditAmount(e.target.value)} className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input value={editCategory} onChange={e => setEditCategory(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Note</Label>
                <Input value={editNote} onChange={e => setEditNote(e.target.value)} placeholder="Optional" />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className="font-mono" />
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="destructive" className="gap-1.5" onClick={deleteRow}><TrashIcon /> Delete</Button>
                <div className="flex-1" />
                <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                <Button onClick={saveEdit} disabled={editSaving} className="bg-od-accent text-white hover:bg-od-accent/90">
                  {editSaving ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
