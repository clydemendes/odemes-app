import {
  startOfDay, endOfDay,
  startOfWeek, endOfWeek,
  startOfMonth, endOfMonth,
  startOfYear, endOfYear,
  format, differenceInCalendarDays,
} from 'date-fns'
import type { Period } from '@/lib/types'

export function getPeriodRange(period: Period, anchor: Date): { start: Date; end: Date } {
  switch (period) {
    case 'day':     return { start: startOfDay(anchor),   end: endOfDay(anchor) }
    case 'week':    return { start: startOfWeek(anchor, { weekStartsOn: 1 }), end: endOfWeek(anchor, { weekStartsOn: 1 }) }
    case 'month':   return { start: startOfMonth(anchor), end: endOfMonth(anchor) }
    case 'year':    return { start: startOfYear(anchor),  end: endOfYear(anchor) }
    case 'overall': return { start: new Date(2000, 0, 1), end: new Date(2099, 11, 31) }
  }
}

export function getPeriodLabel(period: Period, anchor: Date): string {
  switch (period) {
    case 'day':     return format(anchor, 'MMM d, yyyy')
    case 'week':    return `Week of ${format(startOfWeek(anchor, { weekStartsOn: 1 }), 'MMM d')}`
    case 'month':   return format(anchor, 'MMMM yyyy')
    case 'year':    return format(anchor, 'yyyy')
    case 'overall': return 'All time'
  }
}

export function advancePeriod(period: Period, anchor: Date, direction: 1 | -1): Date {
  const d = new Date(anchor)
  switch (period) {
    case 'day':   d.setDate(d.getDate() + direction); break
    case 'week':  d.setDate(d.getDate() + 7 * direction); break
    case 'month': d.setMonth(d.getMonth() + direction); break
    case 'year':  d.setFullYear(d.getFullYear() + direction); break
  }
  return d
}

export function relativeDate(dateStr: string): string {
  const d = new Date(dateStr)
  const diff = differenceInCalendarDays(d, new Date())
  if (diff === 0)  return 'Today'
  if (diff === -1) return 'Yesterday'
  if (diff === 1)  return 'Tomorrow'
  if (diff > 1 && diff <= 7)  return `In ${diff}d`
  if (diff < -1 && diff >= -7) return `${-diff}d ago`
  return format(d, 'MMM d')
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd')
}
