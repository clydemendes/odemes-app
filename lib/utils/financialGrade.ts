import type { Grade } from '@/lib/types'

export function calculateGrade(
  income: number,
  expenses: number,
): { grade: Grade; score: number; savingsRate: number } {
  if (income === 0) return { grade: 'F', score: 0, savingsRate: 0 }
  const savingsRate = (income - expenses) / income
  const score = Math.round(savingsRate * 100)
  let grade: Grade
  if (savingsRate >= 0.5) grade = 'A'
  else if (savingsRate >= 0.35) grade = 'B'
  else if (savingsRate >= 0.2) grade = 'C'
  else if (savingsRate >= 0.05) grade = 'D'
  else grade = 'F'
  return { grade, score: Math.max(0, score), savingsRate }
}

export const GRADE_COLORS: Record<Grade, string> = {
  A: 'var(--od-income)',
  B: 'var(--od-teal)',
  C: '#c8a015',
  D: 'var(--od-warn)',
  F: 'var(--od-expense)',
}
