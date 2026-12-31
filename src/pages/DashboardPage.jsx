import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  PieChart,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import CategoryPieChart from '../components/charts/CategoryPieChart';
import IncomeExpenseChart from '../components/charts/IncomeExpenseChart';
import SpendingTrendChart from '../components/charts/SpendingTrendChart';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import ProgressBar from '../components/common/ProgressBar';
import StatCard from '../components/common/StatCard';
import TransactionForm from '../components/transactions/TransactionForm';
import TransactionList from '../components/transactions/TransactionList';
import { useFinance } from '../context/FinanceContext';
import {
  buildDailyTrendForMonth,
  buildMonthlyChartData,
  calculateBalance,
  calculateBudgetStatus,
  calculateCategoryBreakdown,
  calculateTotalExpenses,
  calculateTotalIncome,
  getTransactionsForMonth,
} from '../utils/calculations';
import { formatMonthLabel, getCurrentMonthKey } from '../utils/formatters';

export default function DashboardPage() {
  const {
    transactions,
    budgets,
    formatMoney,
    addTransaction,
    updateTransaction,
    deleteTransaction,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);

  const currentMonthKey = getCurrentMonthKey();

  // All-time summary metrics
  const totalIncome = calculateTotalIncome(transactions);
  const totalExpenses = calculateTotalExpenses(transactions);
  const totalBalance = calculateBalance(transactions);

  // Current month metrics
  const currentMonthTransactions = getTransactionsForMonth(transactions, currentMonthKey);
  const monthlyIncome = calculateTotalIncome(currentMonthTransactions);
  const monthlyExpenses = calculateTotalExpenses(currentMonthTransactions);
  const monthlySavings = monthlyIncome - monthlyExpenses;
  const savingsRate =
    monthlyIncome > 0 ? ((monthlySavings / monthlyIncome) * 100).toFixed(1) : null;

  // Chart data derived automatically from the user's real transactions
  const monthlyComparisonData = buildMonthlyChartData(transactions, currentMonthKey, 6);
  const expenseCategoryData = calculateCategoryBreakdown(currentMonthTransactions, 'expense');
  const dailySpendingData = buildDailyTrendForMonth(transactions, currentMonthKey);

  // Recent 5 transactions sorted newest first
  const recentTransactions = [...transactions]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 5);

  // Current month budgets with progress calculated
  const currentMonthBudgets = budgets
    .filter((budget) => budget.month === currentMonthKey)
    .map((budget) => ({
      ...budget,
      progress: calculateBudgetStatus(budget, transactions),
    }));

  const exceededCount = currentMonthBudgets.filter((b) => b.progress.isExceeded).length;

  function handleOpenAdd() {
    setEditingTx(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(tx) {
    setEditingTx(tx);
    setIsModalOpen(true);
  }

  function handleFormSubmit(formData) {
    if (editingTx) {
      updateTransaction(editingTx.id, formData);
    } else {
      addTransaction(formData);
    }
    setIsModalOpen(false);
    setEditingTx(null);
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Financial Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Live summary for {formatMonthLabel(currentMonthKey)} and all-time totals
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Transaction
        </button>
      </div>

      {/* Budget exceeded warning banner */}
      {exceededCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>
              <strong>Budget alert:</strong> {exceededCount}{' '}
              {exceededCount === 1 ? 'budget has' : 'budgets have'} been exceeded in{' '}
              {formatMonthLabel(currentMonthKey)}.
            </span>
          </div>
          <Link
            to="/budgets"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-rose-700 hover:underline dark:text-rose-300"
          >
            Review budgets
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Balance"
          value={formatMoney(totalBalance)}
          subtitle={totalBalance >= 0 ? 'All-time net cash flow' : 'Expenses exceed income'}
          icon={Wallet}
          variant={totalBalance >= 0 ? 'default' : 'expense'}
        />
        <StatCard
          title="Total Income"
          value={formatMoney(totalIncome)}
          subtitle={`This month: ${formatMoney(monthlyIncome)}`}
          icon={TrendingUp}
          variant="income"
        />
        <StatCard
          title="Total Expenses"
          value={formatMoney(totalExpenses)}
          subtitle={`This month: ${formatMoney(monthlyExpenses)}`}
          icon={TrendingDown}
          variant="expense"
        />
        <StatCard
          title="Monthly Savings"
          value={formatMoney(monthlySavings)}
          subtitle={
            savingsRate !== null
              ? `${savingsRate}% of this month's income`
              : 'Add monthly income to see rate'
          }
          icon={PiggyBank}
          variant={monthlySavings >= 0 ? 'savings' : 'warning'}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Income vs Expense
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Last 6 months comparison
              </p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Full report
            </Link>
          </div>
          {transactions.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No chart data yet"
              description="Add your income and expense entries to see a monthly comparison."
              actionLabel="Add Transaction"
              onAction={handleOpenAdd}
            />
          ) : (
            <IncomeExpenseChart data={monthlyComparisonData} height={290} />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Expense Categories
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatMonthLabel(currentMonthKey)} breakdown
            </p>
          </div>
          {expenseCategoryData.length === 0 ? (
            <EmptyState
              icon={PieChart}
              title="No expenses this month"
              description="Log an expense to visualize where your money goes."
            />
          ) : (
            <CategoryPieChart data={expenseCategoryData} height={210} />
          )}
        </div>
      </div>

      {/* Monthly Spending Overview & Budget Progress */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Monthly Spending Overview
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily expenses for {formatMonthLabel(currentMonthKey)}
              </p>
            </div>
            <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              Spent: {formatMoney(monthlyExpenses)}
            </span>
          </div>

          {monthlyExpenses === 0 ? (
            <EmptyState
              icon={TrendingDown}
              title="No spending recorded this month"
              description="Your daily spending curve will appear automatically as you add expenses."
            />
          ) : (
            <SpendingTrendChart data={dailySpendingData} height={240} />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Budget Progress
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatMonthLabel(currentMonthKey)}
              </p>
            </div>
            <Link
              to="/budgets"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage
            </Link>
          </div>

          {currentMonthBudgets.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="No budgets set"
              description="Create a monthly or category budget to track your spending limits."
            />
          ) : (
            <div className="space-y-4">
              {currentMonthBudgets.slice(0, 4).map((budget) => (
                <div key={budget.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {budget.category === 'Overall' ? 'Overall Monthly' : budget.category}
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        budget.progress.isExceeded
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {budget.progress.percentage}%
                    </span>
                  </div>
                  <ProgressBar percentage={budget.progress.percentage} height="h-2" />
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="tabular-nums">
                      {formatMoney(budget.progress.spent)} of {formatMoney(budget.progress.limit)}
                    </span>
                    <span className="tabular-nums">
                      {budget.progress.isExceeded
                        ? `Over ${formatMoney(Math.abs(budget.progress.remaining))}`
                        : `${formatMoney(budget.progress.remaining)} left`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Transactions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your latest 5 entries
            </p>
          </div>
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No transactions yet"
            description="Click Add Transaction to record your first income or expense."
            actionLabel="Add Transaction"
            onAction={handleOpenAdd}
          />
        ) : (
          <TransactionList
            transactions={recentTransactions}
            onEdit={handleOpenEdit}
            onDelete={(tx) => setDeletingTx(tx)}
          />
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTx(null);
        }}
        title={editingTx ? 'Edit Transaction' : 'Add Transaction'}
      >
        <TransactionForm
          initialData={editingTx}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingTx(null);
          }}
        />
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={() => {
          if (deletingTx) {
            deleteTransaction(deletingTx.id);
          }
        }}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deletingTx?.description || ''}"? This will immediately update your dashboard totals.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
