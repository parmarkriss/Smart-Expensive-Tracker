import { getCategoryColor } from '../constants/categories';
import {
  formatShortMonth,
  getElapsedDaysInMonth,
  getPreviousMonthKey,
} from './formatters';

// Calculate total income using filter() and reduce()
export function calculateTotalIncome(transactions) {
  return transactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + Number(item.amount), 0);
}

// Calculate total expenses using filter() and reduce()
export function calculateTotalExpenses(transactions) {
  return transactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + Number(item.amount), 0);
}

// Calculate net balance (Total Income - Total Expenses)
export function calculateBalance(transactions) {
  const income = calculateTotalIncome(transactions);
  const expenses = calculateTotalExpenses(transactions);
  return income - expenses;
}

// Filter transactions belonging to a specific month (format: YYYY-MM)
export function getTransactionsForMonth(transactions, monthKey) {
  return transactions.filter((item) => item.date && item.date.startsWith(monthKey));
}

// Group expense transactions by category and return sorted array for charts
export function calculateCategoryBreakdown(transactions, type = 'expense') {
  const totalsByCategory = {};

  const filtered = transactions.filter((item) => item.type === type);
  filtered.forEach((item) => {
    const category = item.category || 'Other';
    if (!totalsByCategory[category]) {
      totalsByCategory[category] = 0;
    }
    totalsByCategory[category] += Number(item.amount);
  });

  const grandTotal = Object.values(totalsByCategory).reduce(
    (sum, value) => sum + value,
    0
  );

  // Convert object into an array that Recharts can use
  const breakdown = Object.keys(totalsByCategory).map((category, index) => {
    const value = totalsByCategory[category];
    const percentage = grandTotal > 0 ? (value / grandTotal) * 100 : 0;

    return {
      name: category,
      value: Number(value.toFixed(2)),
      percentage: Number(percentage.toFixed(1)),
      color: getCategoryColor(category, index),
    };
  });

  // Sort from highest amount to lowest
  breakdown.sort((a, b) => b.value - a.value);
  return breakdown;
}

// Find the highest spending category from a list of transactions
export function getHighestSpendingCategory(transactions) {
  const breakdown = calculateCategoryBreakdown(transactions, 'expense');
  if (breakdown.length === 0) {
    return null;
  }
  return breakdown[0];
}

// Build monthly Income vs Expense summary for the last N months (default: 6 months)
export function buildMonthlyChartData(transactions, referenceMonthKey, monthsCount = 6) {
  const result = [];
  const [refYear, refMonth] = referenceMonthKey.split('-').map(Number);

  for (let i = monthsCount - 1; i >= 0; i--) {
    const dateObj = new Date(refYear, refMonth - 1 - i, 1);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const monthKey = `${year}-${month}`;

    const monthTransactions = getTransactionsForMonth(transactions, monthKey);
    const income = calculateTotalIncome(monthTransactions);
    const expense = calculateTotalExpenses(monthTransactions);

    result.push({
      monthKey,
      label: formatShortMonth(monthKey),
      income: Number(income.toFixed(2)),
      expense: Number(expense.toFixed(2)),
      savings: Number((income - expense).toFixed(2)),
    });
  }

  return result;
}

// Build daily spending trend for a specific month (e.g. for Dashboard & Monthly Analytics)
export function buildDailyTrendForMonth(transactions, monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthTransactions = getTransactionsForMonth(transactions, monthKey);

  const dailyData = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const dayStr = String(day).padStart(2, '0');
    const fullDate = `${monthKey}-${dayStr}`;

    const dayTransactions = monthTransactions.filter((t) => t.date === fullDate);
    const income = calculateTotalIncome(dayTransactions);
    const expense = calculateTotalExpenses(dayTransactions);

    dailyData.push({
      label: String(day),
      date: fullDate,
      income: Number(income.toFixed(2)),
      expense: Number(expense.toFixed(2)),
    });
  }

  return dailyData;
}

// Build Weekly report data (last 7 days including today)
export function buildWeeklyReportData(transactions) {
  const result = [];
  const today = new Date();
  const filteredTransactions = [];

  for (let i = 6; i >= 0; i--) {
    const dateObj = new Date(today);
    dateObj.setDate(today.getDate() - i);

    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;

    const dayItems = transactions.filter((t) => t.date === dateString);
    dayItems.forEach((item) => filteredTransactions.push(item));

    result.push({
      label: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      date: dateString,
      income: Number(calculateTotalIncome(dayItems).toFixed(2)),
      expense: Number(calculateTotalExpenses(dayItems).toFixed(2)),
    });
  }

  return {
    chartData: result,
    transactions: filteredTransactions,
    daysCount: 7,
  };
}

// Build Monthly report data for a given YYYY-MM month
export function buildMonthlyReportData(transactions, monthKey) {
  const monthItems = getTransactionsForMonth(transactions, monthKey);
  const chartData = buildDailyTrendForMonth(transactions, monthKey);
  const daysCount = getElapsedDaysInMonth(monthKey);

  return {
    chartData,
    transactions: monthItems,
    daysCount,
  };
}

// Build Yearly report data (Jan to Dec for selected year)
export function buildYearlyReportData(transactions, year) {
  const chartData = [];
  const yearTransactions = transactions.filter(
    (t) => t.date && t.date.startsWith(`${year}-`)
  );

  for (let month = 1; month <= 12; month++) {
    const monthStr = String(month).padStart(2, '0');
    const monthKey = `${year}-${monthStr}`;
    const monthItems = getTransactionsForMonth(yearTransactions, monthKey);
    const label = new Date(Number(year), month - 1, 1).toLocaleDateString('en-US', {
      month: 'short',
    });

    chartData.push({
      label,
      monthKey,
      income: Number(calculateTotalIncome(monthItems).toFixed(2)),
      expense: Number(calculateTotalExpenses(monthItems).toFixed(2)),
    });
  }

  const now = new Date();
  let daysCount = 365;
  if (Number(year) === now.getFullYear()) {
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const diffMs = now - startOfYear;
    daysCount = Math.max(Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1, 1);
  }

  return {
    chartData,
    transactions: yearTransactions,
    daysCount,
  };
}

// Calculate budget progress (spent, remaining, percentage, status)
export function calculateBudgetStatus(budget, transactions) {
  const monthTransactions = getTransactionsForMonth(transactions, budget.month);
  const monthExpenses = monthTransactions.filter((t) => t.type === 'expense');

  // "Overall" tracks all expenses in the month; category budgets track just that category
  const matchingExpenses =
    budget.category === 'Overall'
      ? monthExpenses
      : monthExpenses.filter((t) => t.category === budget.category);

  const spent = matchingExpenses.reduce((sum, t) => sum + Number(t.amount), 0);
  const limit = Number(budget.amount) || 0;
  const remaining = limit - spent;
  const percentage = limit > 0 ? (spent / limit) * 100 : 0;

  let status = 'safe'; // Under 80%
  if (percentage >= 100) {
    status = 'exceeded';
  } else if (percentage >= 80) {
    status = 'warning';
  }

  return {
    spent: Number(spent.toFixed(2)),
    limit: Number(limit.toFixed(2)),
    remaining: Number(remaining.toFixed(2)),
    percentage: Number(percentage.toFixed(1)),
    status,
    isExceeded: spent > limit,
  };
}

// Generate simple rule-based Smart Insights using if/else conditions (no AI API).
export function generateSmartInsights(transactions, budgets, currentMonthKey, formatMoney) {
  const insights = [];
  const currentMonthTx = getTransactionsForMonth(transactions, currentMonthKey);
  const previousMonthKey = getPreviousMonthKey(currentMonthKey);
  const prevMonthTx = getTransactionsForMonth(transactions, previousMonthKey);

  const currentIncome = calculateTotalIncome(currentMonthTx);
  const currentExpense = calculateTotalExpenses(currentMonthTx);
  const prevExpense = calculateTotalExpenses(prevMonthTx);
  const currentSavings = currentIncome - currentExpense;
  const elapsedDays = getElapsedDaysInMonth(currentMonthKey);

  // If user has no transactions this month, return a friendly starter insight
  if (currentMonthTx.length === 0) {
    insights.push({
      id: 'no-data',
      type: 'info',
      title: 'Start Tracking This Month',
      message:
        'Add your first income or expense transaction for this month to unlock personalized spending insights, savings rates, and trend comparisons.',
      metric: '0 transactions',
    });
    return insights;
  }

  // 1. Highest spending category insight
  const highestCategory = getHighestSpendingCategory(currentMonthTx);
  if (highestCategory) {
    insights.push({
      id: 'highest-category',
      type: 'category',
      title: 'Highest Spending Category',
      message: `You spent the most on ${highestCategory.name} this month (${highestCategory.percentage}% of your total expenses).`,
      metric: formatMoney(highestCategory.value),
    });
  }

  // 2. Monthly spending comparison insight
  if (prevExpense > 0) {
    const difference = currentExpense - prevExpense;
    const changePercent = Math.abs((difference / prevExpense) * 100).toFixed(1);

    if (difference > 0) {
      insights.push({
        id: 'monthly-comparison',
        type: 'warning',
        title: 'Spending Increased vs Last Month',
        message: `Your expenses are up by ${changePercent}% (${formatMoney(difference)}) compared to last month (${formatMoney(prevExpense)}).`,
        metric: `+${changePercent}%`,
      });
    } else if (difference < 0) {
      insights.push({
        id: 'monthly-comparison',
        type: 'positive',
        title: 'Spending Decreased vs Last Month',
        message: `Great job! Your expenses are down by ${changePercent}% (${formatMoney(Math.abs(difference))}) compared to last month (${formatMoney(prevExpense)}).`,
        metric: `-${changePercent}%`,
      });
    } else {
      insights.push({
        id: 'monthly-comparison',
        type: 'info',
        title: 'Spending Matches Last Month',
        message: `Your spending this month is exactly the same as last month (${formatMoney(prevExpense)}).`,
        metric: '0% change',
      });
    }
  } else if (currentExpense > 0) {
    insights.push({
      id: 'monthly-comparison',
      type: 'info',
      title: 'First Month of Expense Data',
      message: `You have spent ${formatMoney(currentExpense)} so far this month. Once you have last month's data, you will see a month-over-month comparison here.`,
      metric: formatMoney(currentExpense),
    });
  }

  // 3. Savings percentage insight
  if (currentIncome > 0) {
    const savingsRate = ((currentSavings / currentIncome) * 100).toFixed(1);
    const rateNum = Number(savingsRate);

    if (rateNum >= 30) {
      insights.push({
        id: 'savings-rate',
        type: 'positive',
        title: 'Strong Savings Rate',
        message: `You saved ${savingsRate}% of your income this month (${formatMoney(currentSavings)}). Keep up this healthy financial habit!`,
        metric: `${savingsRate}% saved`,
      });
    } else if (rateNum >= 10) {
      insights.push({
        id: 'savings-rate',
        type: 'info',
        title: 'Moderate Savings Rate',
        message: `You saved ${savingsRate}% of your income this month (${formatMoney(currentSavings)}). Aiming for 20–30% can build your cushion faster.`,
        metric: `${savingsRate}% saved`,
      });
    } else if (rateNum >= 0) {
      insights.push({
        id: 'savings-rate',
        type: 'warning',
        title: 'Low Savings Rate',
        message: `You have only saved ${savingsRate}% of your income this month (${formatMoney(currentSavings)}). Consider reviewing non-essential expenses.`,
        metric: `${savingsRate}% saved`,
      });
    } else {
      insights.push({
        id: 'savings-rate',
        type: 'danger',
        title: 'Expenses Exceed Income',
        message: `You spent ${formatMoney(Math.abs(currentSavings))} more than you earned this month. Try cutting back on your top expense category.`,
        metric: `${savingsRate}%`,
      });
    }
  } else if (currentExpense > 0) {
    insights.push({
      id: 'savings-rate',
      type: 'warning',
      title: 'No Income Recorded Yet',
      message: `You logged ${formatMoney(currentExpense)} in expenses this month but no income. Add your income entries to calculate your savings percentage.`,
      metric: 'N/A',
    });
  }

  // 4. Average daily spending insight
  const avgDailyExpense = currentExpense / elapsedDays;
  insights.push({
    id: 'avg-daily',
    type: 'info',
    title: 'Average Daily Spending',
    message: `Over ${elapsedDays} ${elapsedDays === 1 ? 'day' : 'days'} this month, you spent an average of ${formatMoney(avgDailyExpense)} per day.`,
    metric: `${formatMoney(avgDailyExpense)}/day`,
  });

  // 5. Budget warning insights
  const currentMonthBudgets = budgets.filter((b) => b.month === currentMonthKey);
  const exceededBudgets = [];
  const warningBudgets = [];

  currentMonthBudgets.forEach((budget) => {
    const status = calculateBudgetStatus(budget, transactions);
    if (status.isExceeded) {
      exceededBudgets.push({ budget, status });
    } else if (status.percentage >= 80) {
      warningBudgets.push({ budget, status });
    }
  });

  exceededBudgets.forEach(({ budget, status }) => {
    const label = budget.category === 'Overall' ? 'Overall Monthly' : budget.category;
    const overBy = status.spent - status.limit;
    insights.push({
      id: `budget-exceeded-${budget.id}`,
      type: 'danger',
      title: `${label} Budget Exceeded`,
      message: `You spent ${formatMoney(status.spent)} against your ${formatMoney(status.limit)} limit — exceeding it by ${formatMoney(overBy)}.`,
      metric: `${status.percentage}% used`,
    });
  });

  warningBudgets.forEach(({ budget, status }) => {
    const label = budget.category === 'Overall' ? 'Overall Monthly' : budget.category;
    insights.push({
      id: `budget-warning-${budget.id}`,
      type: 'warning',
      title: `${label} Budget Almost Reached`,
      message: `You have used ${status.percentage}% of your ${label} budget. Only ${formatMoney(status.remaining)} remains for this month.`,
      metric: `${status.percentage}% used`,
    });
  });

  if (currentMonthBudgets.length === 0) {
    insights.push({
      id: 'no-budget',
      type: 'info',
      title: 'Set a Monthly Budget',
      message:
        'You have not set any budgets for this month yet. Create an overall or category budget to get automatic overspending alerts.',
      metric: 'No budgets',
    });
  } else if (exceededBudgets.length === 0 && warningBudgets.length === 0) {
    insights.push({
      id: 'budgets-healthy',
      type: 'positive',
      title: 'All Budgets Are On Track',
      message: `You are safely within all ${currentMonthBudgets.length} of your budget limits for this month. Nice discipline!`,
      metric: 'On track',
    });
  }

  return insights;
}
