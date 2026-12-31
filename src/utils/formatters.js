import { CURRENCIES } from '../constants/categories';

// Format a number as INR or USD currency string (e.g. ₹12,500.00 or $1,250.00)
export function formatCurrency(amount, currencyCode = 'INR') {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const safeAmount = Number(amount) || 0;

  return new Intl.NumberFormat(currency.locale, {
    style: 'currency',
    currency: currency.code,
    minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

// Format a number in a short form for chart axes (e.g. ₹12.5k, $1.2k)
export function formatCompactCurrency(amount, currencyCode = 'INR') {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const value = Number(amount) || 0;
  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (absValue >= 1000000) {
    return `${sign}${currency.symbol}${(absValue / 1000000).toFixed(1)}M`;
  }
  if (absValue >= 1000) {
    return `${sign}${currency.symbol}${(absValue / 1000).toFixed(1)}k`;
  }
  return `${sign}${currency.symbol}${absValue}`;
}

// Convert YYYY-MM-DD into a readable date like "31 Dec 2026"
export function formatDate(dateString) {
  if (!dateString) return '-';
  const parts = dateString.split('-');
  if (parts.length !== 3) return dateString;

  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dateObj = new Date(year, month, day);

  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Convert YYYY-MM into a readable month label like "December 2026"
export function formatMonthLabel(monthKey) {
  if (!monthKey) return '';
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;

  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const dateObj = new Date(year, month, 1);

  return dateObj.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

// Return short month label like "Dec 26"
export function formatShortMonth(monthKey) {
  if (!monthKey) return '';
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;

  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });
}

// Get today's date in YYYY-MM-DD format using local time
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Get current month in YYYY-MM format using local time
export function getCurrentMonthKey() {
  return getTodayDateString().slice(0, 7);
}

// Get previous month key in YYYY-MM format given any YYYY-MM key
export function getPreviousMonthKey(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const dateObj = new Date(year, month - 2, 1);
  const prevYear = dateObj.getFullYear();
  const prevMonth = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `${prevYear}-${prevMonth}`;
}

// Return how many days have elapsed in a month (or full days for past months)
export function getElapsedDaysInMonth(monthKey) {
  const now = new Date();
  const currentKey = getCurrentMonthKey();
  const [year, month] = monthKey.split('-').map(Number);
  const totalDaysInMonth = new Date(year, month, 0).getDate();

  if (monthKey === currentKey) {
    return Math.max(now.getDate(), 1);
  }
  return totalDaysInMonth;
}

// Generate a simple readable unique ID using timestamp + random text
export function createUniqueId(prefix = 'id') {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

// Format a timestamp into a short relative string for notifications
export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(isoString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}
