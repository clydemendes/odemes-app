export const EXPENSE_CATEGORIES = [
  'Groceries', 'Dining', 'Coffee', 'Transport', 'Rent', 'Utilities',
  'Subscriptions', 'Entertainment', 'Health', 'Shopping', 'Travel',
  'Education', 'Insurance', 'Clothing', 'Gym', 'Personal Care',
]

export const INCOME_CATEGORIES = [
  'Salary', 'Freelance', 'Dividend', 'Refund', 'Gift',
  'Rental', 'Investment', 'Bonus', 'Business',
]

export function getCategoryEmoji(category: string): string {
  const map: Record<string, string> = {
    Groceries: '🛒', Dining: '🍽️', Coffee: '☕', Transport: '🚗',
    Rent: '🏠', Utilities: '⚡', Subscriptions: '📱', Entertainment: '🎬',
    Health: '💊', Shopping: '🛍️', Travel: '✈️', Education: '📚',
    Insurance: '🛡️', Clothing: '👕', Gym: '💪', 'Personal Care': '✂️',
    Salary: '💼', Freelance: '💻', Dividend: '📈', Refund: '↩️',
    Gift: '🎁', Rental: '🏘️', Investment: '💰', Bonus: '🎯', Business: '🏢',
  }
  return map[category] ?? '💳'
}
