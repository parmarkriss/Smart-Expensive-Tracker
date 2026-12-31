import { ESSENTIAL_EXPENSE_CATEGORIES } from '../constants/categories';
import {
  calculateTotalExpenses,
  calculateTotalIncome,
  getTransactionsForMonth,
} from './calculations';

// All savings math lives in this separate file so existing expense/income/budget
// calculations remain completely unchanged.

// Calculate total accumulated savings across all time:
// Total Savings = Total Deposits - Total Withdrawals
export function calculateTotalSavings(savingsRecords) {
  const totalDeposits = savingsRecords
    .filter((item) => item.type === 'deposit')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalWithdrawals = savingsRecords
    .filter((item) => item.type === 'withdrawal')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  return Number((totalDeposits - totalWithdrawals).toFixed(2));
}

// Calculate savings deposits, withdrawals, and net transfers for a specific month (YYYY-MM)
export function calculateMonthlySavingsTransfers(savingsRecords, monthKey) {
  const monthRecords = savingsRecords.filter(
    (item) => item.date && item.date.startsWith(monthKey)
  );

  const deposits = monthRecords
    .filter((item) => item.type === 'deposit')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const withdrawals = monthRecords
    .filter((item) => item.type === 'withdrawal')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  return {
    deposits: Number(deposits.toFixed(2)),
    withdrawals: Number(withdrawals.toFixed(2)),
    netTransfers: Number((deposits - withdrawals).toFixed(2)),
    monthRecords,
  };
}

// Calculate complete monthly expense & cash-flow analysis using REAL user data.
// Formula:
// Available Balance = Monthly Income - Normal Expenses - Net Savings Transfers
// (where Net Savings Transfers = Savings Deposits - Savings Withdrawals)
export function calculateMonthlyExpenseAnalysis(
  transactions,
  budgets,
  savingsRecords,
  monthKey
) {
  const monthTransactions = getTransactionsForMonth(transactions, monthKey);
  const monthlyIncome = calculateTotalIncome(monthTransactions);

  // Separate Salary income from any other income (Freelance, Bonus, etc.)
  const salaryTransactions = monthTransactions.filter(
    (t) => t.type === 'income' && t.category === 'Salary'
  );
  const monthlySalary = salaryTransactions.reduce(
    (sum, t) => sum + Number(t.amount),
    0
  );
  const otherIncome = Number((monthlyIncome - monthlySalary).toFixed(2));

  // Normal expenses (never include savings records!)
  const monthlyExpenses = calculateTotalExpenses(monthTransactions);
  const monthExpenseItems = monthTransactions.filter((t) => t.type === 'expense');

  const essentialExpenses = monthExpenseItems
    .filter((t) => ESSENTIAL_EXPENSE_CATEGORIES.includes(t.category))
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const nonEssentialExpenses = monthlyExpenses - essentialExpenses;

  // Separate savings transfers for this month
  const { deposits, withdrawals, netTransfers } =
    calculateMonthlySavingsTransfers(savingsRecords, monthKey);

  // Balance before savings transfers (pure Income - Expenses)
  const balanceBeforeSavings = monthlyIncome - monthlyExpenses;

  // Remaining Available Balance after deducting Net Savings Transfers ONCE
  const availableBalance = balanceBeforeSavings - netTransfers;

  // Optional context from an existing Overall monthly budget (if user created one)
  const overallBudget = budgets.find(
    (b) => b.month === monthKey && b.category === 'Overall'
  );
  const overallBudgetLimit = overallBudget ? Number(overallBudget.amount) : 0;

  return {
    monthlyIncome: Number(monthlyIncome.toFixed(2)),
    monthlySalary: Number(monthlySalary.toFixed(2)),
    otherIncome,
    monthlyExpenses: Number(monthlyExpenses.toFixed(2)),
    essentialExpenses: Number(essentialExpenses.toFixed(2)),
    nonEssentialExpenses: Number(nonEssentialExpenses.toFixed(2)),
    monthlyDeposits: deposits,
    monthlyWithdrawals: withdrawals,
    netSavingsTransfers: netTransfers,
    balanceBeforeSavings: Number(balanceBeforeSavings.toFixed(2)),
    availableBalance: Number(availableBalance.toFixed(2)),
    overallBudgetLimit,
  };
}

// Round a suggested savings figure to a friendly number while never exceeding maxLimit
function roundFriendlyAmount(value, maxLimit) {
  let rounded = value;
  if (value >= 1000) {
    rounded = Math.round(value / 100) * 100;
  } else if (value >= 100) {
    rounded = Math.round(value / 10) * 10;
  } else {
    rounded = Math.floor(value);
  }
  return Math.min(Math.max(rounded, 0), maxLimit);
}

// Generate a realistic monthly savings suggestion based on ACTUAL spending data
// (not a blind 50/30/20 rule). Never suggests more than the available balance.
export function calculateSmartSavingsSuggestion(
  analysis,
  savingsGoal = 0,
  totalAccumulatedSavings = 0
) {
  const {
    monthlyIncome,
    monthlyExpenses,
    essentialExpenses,
    availableBalance,
    overallBudgetLimit,
  } = analysis;

  // Case 1: No income entered yet for this month
  if (monthlyIncome <= 0) {
    return {
      suggestedAmount: 0,
      remainingFlexibleBalance: Math.max(availableBalance, 0),
      suggestedPercentOfAvailable: 0,
      status: 'no-income',
      reason:
        'Add your monthly salary or income above so I can analyze your real spending and suggest a realistic savings target.',
    };
  }

  // Case 2: No positive available balance left to save
  if (availableBalance <= 0) {
    return {
      suggestedAmount: 0,
      remainingFlexibleBalance: availableBalance,
      suggestedPercentOfAvailable: 0,
      status: 'no-surplus',
      reason:
        'Your expenses and savings transfers already use your full monthly income. Avoid adding more savings until you add income or trim non-essential spending.',
    };
  }

  // Base share of the remaining available balance calculated from actual spending ratio
  const expenseRatio = monthlyExpenses / monthlyIncome;
  const essentialRatio =
    monthlyExpenses > 0 ? essentialExpenses / monthlyExpenses : 0;

  let saveShare = 0.6; // Default 60% of remaining available balance
  let tierExplanation = '';

  if (expenseRatio >= 0.85) {
    saveShare = 0.4;
    tierExplanation =
      'Your expenses are high relative to income (85%+), so we recommend saving 40% of your remaining balance to keep a safe cushion.';
  } else if (expenseRatio >= 0.65) {
    saveShare = 0.6;
    tierExplanation =
      'Your spending is moderate relative to income, so saving 60% of your remaining balance builds steady savings while keeping flexible cash.';
  } else if (expenseRatio >= 0.4) {
    saveShare = 0.65;
    tierExplanation =
      'You are managing expenses well, leaving healthy room to save 65% of your remaining balance.';
  } else {
    saveShare = 0.7;
    tierExplanation =
      'Your expenses are low compared to your income, making it comfortable to save 70% of your remaining balance.';
  }

  // Keep a slightly larger buffer if essential bills dominate the user's spending
  if (essentialRatio >= 0.75) {
    saveShare = Math.max(0.3, saveShare - 0.05);
    tierExplanation += ' Adjusted slightly lower since essential bills make up most of your spending.';
  }

  // Warn gently if the user is spending close to or above their overall monthly budget
  if (overallBudgetLimit > 0 && monthlyExpenses > overallBudgetLimit) {
    saveShare = Math.min(saveShare, 0.5);
    tierExplanation += ' Kept conservative because you have exceeded your overall monthly budget.';
  }

  let rawSuggestion = availableBalance * saveShare;

  // If the user has a savings goal and is very close to reaching it, cap suggestion at remaining goal
  const remainingToGoal =
    savingsGoal > 0 ? Math.max(savingsGoal - totalAccumulatedSavings, 0) : 0;

  if (savingsGoal > 0 && remainingToGoal > 0 && rawSuggestion > remainingToGoal) {
    rawSuggestion = remainingToGoal;
    tierExplanation = `Only ${remainingToGoal.toFixed(0)} left to reach your savings goal!`;
  }

  // Round cleanly and strictly ensure we NEVER exceed availableBalance
  const suggestedAmount = roundFriendlyAmount(rawSuggestion, availableBalance);
  const remainingFlexibleBalance = Number(
    (availableBalance - suggestedAmount).toFixed(2)
  );
  const suggestedPercentOfAvailable =
    availableBalance > 0
      ? Number(((suggestedAmount / availableBalance) * 100).toFixed(0))
      : 0;

  return {
    suggestedAmount,
    remainingFlexibleBalance,
    suggestedPercentOfAvailable,
    status: 'ready',
    reason: tierExplanation,
  };
}

// Calculate savings goal progress metrics
export function calculateGoalProgress(totalSavings, savingsGoal) {
  const safeGoal = Number(savingsGoal) || 0;
  const safeSavings = Math.max(Number(totalSavings) || 0, 0);

  if (safeGoal <= 0) {
    return {
      goal: 0,
      remainingToGoal: 0,
      percentage: 0,
      isGoalReached: false,
    };
  }

  const remainingToGoal = Math.max(safeGoal - safeSavings, 0);
  const percentage = Number(((safeSavings / safeGoal) * 100).toFixed(1));

  return {
    goal: Number(safeGoal.toFixed(2)),
    remainingToGoal: Number(remainingToGoal.toFixed(2)),
    percentage,
    isGoalReached: safeSavings >= safeGoal,
  };
}
