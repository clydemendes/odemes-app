export type TransactionType = 'income' | 'expense'
export type Frequency = 'monthly' | 'yearly'
export type Period = 'day' | 'week' | 'month' | 'year' | 'overall'
export type Grade = 'A' | 'B' | 'C' | 'D' | 'F'

export interface Transaction {
  id: string
  user_id: string
  amount: number
  type: TransactionType
  category: string
  note: string | null
  date: string
  currency: string
  created_at: string
  updated_at: string
}

export interface RecurringTransaction {
  id: string
  user_id: string
  amount: number
  type: TransactionType
  category: string
  note: string | null
  frequency: Frequency
  next_due_date: string
  is_active: boolean
  last_processed_date: string | null
  currency: string
  created_at: string
  updated_at: string
}

export interface Profile {
  id: string
  currency: string
  language: string
  dark_mode: boolean
  haptics: boolean
  notifications_enabled: boolean
  income_reminders: boolean
  reminder_time: string | null
  daily_reminder_count: number
  created_at: string
  updated_at: string
}
