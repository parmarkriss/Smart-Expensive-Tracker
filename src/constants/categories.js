// Shared categories, chart colors, and currency options used across the app.

export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Transport',
  'Rent & Housing',
  'Utilities & Bills',
  'Shopping',
  'Healthcare',
  'Entertainment',
  'Education',
  'Travel',
  'Subscriptions',
  'Other Expense',
];

// Used by the Monthly Savings Planner to separate essential vs non-essential spending
export const ESSENTIAL_EXPENSE_CATEGORIES = [
  'Rent & Housing',
  'Groceries',
  'Utilities & Bills',
  'Transport',
  'Healthcare',
  'Education',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investments',
  'Bonus',
  'Gift',
  'Refund',
  'Other Income',
];

// All categories combined (useful for filters)
export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

// Consistent colors for charts and category badges
export const CATEGORY_COLORS = {
  'Food & Dining': '#F97316',
  Groceries: '#10B981',
  Transport: '#3B82F6',
  'Rent & Housing': '#6366F1',
  'Utilities & Bills': '#06B6D4',
  Shopping: '#EC4899',
  Healthcare: '#EF4444',
  Entertainment: '#8B5CF6',
  Education: '#14B8A6',
  Travel: '#0EA5E9',
  Subscriptions: '#A855F7',
  'Other Expense': '#64748B',
  Salary: '#10B981',
  Freelance: '#059669',
  Business: '#0D9488',
  Investments: '#2563EB',
  Bonus: '#16A34A',
  Gift: '#D946EF',
  Refund: '#0284C7',
  'Other Income': '#475569',
  Overall: '#4F46E5',
};

// Fallback chart palette if a category is missing from CATEGORY_COLORS
export const CHART_FALLBACK_COLORS = [
  '#4F46E5',
  '#10B981',
  '#F97316',
  '#06B6D4',
  '#EC4899',
  '#8B5CF6',
  '#EF4444',
  '#3B82F6',
  '#14B8A6',
  '#64748B',
];

// Helper function to get a color for any category
export function getCategoryColor(category, index = 0) {
  if (CATEGORY_COLORS[category]) {
    return CATEGORY_COLORS[category];
  }
  return CHART_FALLBACK_COLORS[index % CHART_FALLBACK_COLORS.length];
}

// Supported currencies (display formatting only; amounts are stored as entered)
export const CURRENCIES = {
  INR: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    label: 'Indian Rupee (₹)',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    locale: 'en-US',
    label: 'US Dollar ($)',
  },
};
