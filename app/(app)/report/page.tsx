'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store/useAppStore'
import { formatAmount } from '@/lib/utils/currency'
import { getPeriodRange } from '@/lib/utils/dates'
import { calculateGrade, GRADE_COLORS } from '@/lib/utils/financialGrade'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie,
} from 'recharts'
import type { Transaction } from '@/lib/types'

const CHART_COLORS = ['#F4622A', '#2a9d99', '#5b8def', '#c8a015', '#9e62d8', '#dd5b00', '#1aae39']

export default function ReportPage() {
  const { currency } = useAppStore()
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month')
  const [rows, setRows] = useState<Transaction[]>([])
  const [trendData, setTrendData] = useState<{ month: string; income: number; expenses: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)

  const supabase = createClient()

  const loadData = useCallback(async (uid: string) => {
    setLoading(true)
    const anchor = new Date()
    const { start, end } = getPeriodRange(period, anchor)

    // Main period rows
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', uid)
      .gte('date', format(start, 'yyyy-MM-dd'))
      .lte('date', format(end, 'yyyy-MM-dd'))
    setRows((data ?? []) as Transaction[])

    // 6-month trend
    const months = Array.from({ length: 6 }, (_, i) => subMonths(anchor, 5 - i))
    const trendPromises = months.map(async (m) => {
      const { data: md } = await supabase
        .from('transactions')
        .select('amount,type')
        .eq('user_id', uid)
        .gte('date', format(startOfMonth(m), 'yyyy-MM-dd'))
        .lte('date', format(endOfMonth(m), 'yyyy-MM-dd'))
      const inc = (md ?? []).filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
      const exp = (md ?? []).filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
      return { month: format(m, 'MMM'), income: inc, expenses: exp }
    })
    setTrendData(await Promise.all(trendPromises))
    setLoading(false)
  }, [period]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) { setUserId(user.id); loadData(user.id) }
    })
  }, [loadData]) // eslint-disable-line react-hooks/exhaustive-deps

  const income   = rows.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
  const expenses = rows.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
  const { grade, savingsRate } = calculateGrade(income, expenses)
  const gradeColor = GRADE_COLORS[grade]

  // Category breakdown
  const catMap: Record<string, number> = {}
  rows.filter(r => r.type === 'expense').forEach(r => {
    catMap[r.category] = (catMap[r.category] ?? 0) + r.amount
  })
  const catData = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 7)
    .map(([name, value]) => ({ name, value }))
  const totalExp = catData.reduce((s, c) => s + c.value, 0)

  // Insights
  const insights: { ico: string; text: string }[] = []
  if (income === 0) insights.push({ ico: '💡', text: 'Add income transactions to see your financial grade.' })
  if (savingsRate >= 0.5) insights.push({ ico: '🎉', text: `Excellent! You're saving ${Math.round(savingsRate * 100)}% of your income.` })
  else if (savingsRate >= 0.2) insights.push({ ico: '👍', text: `You're saving ${Math.round(savingsRate * 100)}% of income. Aim for 50% to reach grade A.` })
  else if (income > 0) insights.push({ ico: '⚠️', text: 'Your expenses are high relative to income. Review your top categories below.' })
  if (catData.length > 0) {
    const top = catData[0]
    if (totalExp > 0 && top.value / totalExp > 0.4)
      insights.push({ ico: '📊', text: `${top.name} makes up ${Math.round(top.value / totalExp * 100)}% of spending — your biggest category.` })
  }
  if (insights.length === 0) insights.push({ ico: '✅', text: 'Keep logging transactions for personalised insights.' })

  const periodLabel = { week: 'This week', month: 'This month', year: 'This year' }[period]

  return (
    <div className="p-6 space-y-5 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Financial Report</h2>
          <p className="text-muted-foreground text-sm mt-0.5">{periodLabel} · where your money is going.</p>
        </div>
        <div className="flex rounded-lg p-0.5 gap-0.5" style={{ background: 'var(--od-bg-warm)' }}>
          {(['week', 'month', 'year'] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className="px-4 py-1.5 rounded-md text-xs font-semibold capitalize transition-all"
              style={{
                background: period === p ? 'var(--background)' : 'transparent',
                color: period === p ? 'var(--foreground)' : 'var(--muted-foreground)',
              }}>{p}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-32 text-center text-muted-foreground text-sm">Loading report…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-5">
            {/* Grade card */}
            <div className="rounded-2xl border p-7 flex flex-col items-center text-center space-y-4" style={{ background: 'var(--card)' }}>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Financial grade</p>

              {/* Ring */}
              <div className="relative w-44 h-44">
                <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                  <circle cx="90" cy="90" r="76" fill="none" stroke="var(--od-bg-warm)" strokeWidth="14" />
                  <circle cx="90" cy="90" r="76" fill="none" stroke={gradeColor} strokeWidth="14" strokeLinecap="round"
                    strokeDasharray={`${Math.max(0.05, savingsRate) * 2 * Math.PI * 76} 999`} />
                </svg>
                <div className="absolute inset-0 grid place-items-center">
                  <div>
                    <p className="text-7xl font-bold leading-none tracking-tight" style={{ color: gradeColor }}>{grade}</p>
                    <p className="text-xs text-muted-foreground mt-1">{Math.round(savingsRate * 100)}% saved</p>
                  </div>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                Saving <strong className="text-foreground">{Math.round(savingsRate * 100)}%</strong> of income.
              </p>

              <div className="w-full grid grid-cols-3 divide-x border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                {[
                  { label: 'Income',   value: income,   color: 'var(--od-income)', prefix: '+' },
                  { label: 'Expenses', value: expenses, color: 'var(--od-expense)', prefix: '−' },
                  { label: 'Net',      value: income - expenses, color: income >= expenses ? 'var(--od-income)' : 'var(--od-expense)', prefix: income >= expenses ? '+' : '' },
                ].map(({ label, value, color, prefix }) => (
                  <div key={label} className="px-2">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="font-mono text-sm font-bold mt-0.5" style={{ color }}>{prefix}{formatAmount(value, currency)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Trend chart */}
            <div className="rounded-2xl border p-6 space-y-4" style={{ background: 'var(--card)' }}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-sm">6-month trend</h3>
                  <p className="text-xs text-muted-foreground">Income vs expenses</p>
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--od-income)' }} /> Income</span>
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--od-expense)' }} /> Expenses</span>
                </div>
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData} barCategoryGap="30%">
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip
                      formatter={(v) => formatAmount(Number(v), currency)}
                      contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12 }}
                    />
                    <Bar dataKey="income" fill="var(--od-income)" radius={[4, 4, 0, 0]} opacity={0.85} />
                    <Bar dataKey="expenses" fill="var(--od-expense)" radius={[4, 4, 0, 0]} opacity={0.85} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5">
            {/* Category breakdown */}
            <div className="rounded-2xl border p-6 space-y-4" style={{ background: 'var(--card)' }}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Spending by category</h3>
                <span className="font-mono text-xs text-muted-foreground">{formatAmount(totalExp, currency)} total</span>
              </div>

              {catData.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No expense data for this period.</p>
              ) : (
                <div className="flex gap-6 items-center">
                  <div className="shrink-0">
                    <PieChart width={160} height={160}>
                      <Pie data={catData} cx={80} cy={80} innerRadius={48} outerRadius={72}
                        dataKey="value" paddingAngle={2}>
                        {catData.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </div>
                  <div className="flex-1 space-y-2">
                    {catData.map((c, i) => (
                      <div key={c.name} className="grid grid-cols-[10px_1fr_auto_auto] items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="text-sm font-medium truncate">{c.name}</span>
                        <span className="font-mono text-xs text-muted-foreground">{formatAmount(c.value, currency)}</span>
                        <span className="font-mono text-xs text-muted-foreground w-8 text-right">{Math.round(c.value / totalExp * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Insights */}
            <div className="rounded-2xl border p-6 space-y-4" style={{ background: 'var(--card)' }}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Insights</h3>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{ background: 'var(--od-accent-tint)', color: 'var(--od-accent-text)' }}>Auto</span>
              </div>
              <div className="space-y-3">
                {insights.map((ins, i) => (
                  <div key={i} className="flex gap-3 items-start p-3 rounded-xl border"
                    style={{ background: 'var(--od-bg-warm)', borderColor: 'var(--border)' }}>
                    <div className="h-8 w-8 shrink-0 rounded-lg grid place-items-center border text-sm"
                      style={{ background: 'var(--background)', borderColor: 'var(--border)' }}>
                      {ins.ico}
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">{ins.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
