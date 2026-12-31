import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import BudgetForm from '../components/budgets/BudgetForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import ProgressBar from '../components/common/ProgressBar';
import StatCard from '../components/common/StatCard';
import { getCategoryColor } from '../constants/categories';
import { useFinance } from '../context/FinanceContext';
import {
  calculateBudgetStatus,
  calculateTotalExpenses,
  getTransactionsForMonth,
} from '../utils/calculations';
import { formatMonthLabel, getCurrentMonthKey } from '../utils/formatters';

export default function BudgetsPage() {
  const {
    transactions,
    budgets,
    formatMoney,
    addBudget,
    updateBudget,
    deleteBudget,
  } = useFinance();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingBudget, setDeletingBudget] = useState(null);

  // Filter budgets for the selected month and attach live progress calculations
  const monthBudgets = budgets
    .filter((budget) => budget.month === selectedMonth)
    .map((budget) => ({
      ...budget,
      progress: calculateBudgetStatus(budget, transactions),
    }));

  // Separate Overall Monthly budget from Category-wise budgets
  const overallBudget = monthBudgets.find((b) => b.category === 'Overall');
  const categoryBudgets = monthBudgets.filter((b) => b.category !== 'Overall');

  const monthTransactions = getTransactionsForMonth(transactions, selectedMonth);
  const totalMonthSpent = calculateTotalExpenses(monthTransactions);

  const totalCategoryLimit = categoryBudgets.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  );
  const displayLimit = overallBudget ? overallBudget.progress.limit : totalCategoryLimit;
  const displayRemaining = displayLimit - totalMonthSpent;
  const exceededBudgets = monthBudgets.filter((b) => b.progress.isExceeded);

  function handleOpenAdd() {
    setEditingBudget(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(budget) {
    setEditingBudget(budget);
    setIsModalOpen(true);
  }

  function handleFormSubmit(formData) {
    let result;
    if (editingBudget) {
      result = updateBudget(editingBudget.id, formData);
    } else {
      result = addBudget(formData);
    }

    if (result.success) {
      setIsModalOpen(false);
      setEditingBudget(null);
      setSelectedMonth(formData.month);
    }
    return result;
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Budget Management
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Set monthly and category spending limits for {formatMonthLabel(selectedMonth)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Select budget month"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Set Budget
          </button>
        </div>
      </div>

      {/* Warning banner when any budget is exceeded */}
      {exceededBudgets.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="font-semibold">
              Budget Exceeded Warning ({exceededBudgets.length})
            </p>
            <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
              You have crossed your limit in:{' '}
              {exceededBudgets
                .map((b) => (b.category === 'Overall' ? 'Overall Monthly Budget' : b.category))
                .join(', ')}
              . Consider reducing non-essential expenses for the rest of the month.
            </p>
          </div>
        </div>
      )}

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Planned Budget"
          value={formatMoney(displayLimit)}
          subtitle={
            overallBudget
              ? 'Based on overall monthly budget'
              : `${categoryBudgets.length} category budget(s) combined`
          }
          icon={PiggyBank}
        />
        <StatCard
          title="Total Spent"
          value={formatMoney(totalMonthSpent)}
          subtitle={`Expenses in ${formatMonthLabel(selectedMonth)}`}
          icon={AlertTriangle}
          variant="expense"
        />
        <StatCard
          title="Remaining Budget"
          value={displayLimit > 0 ? formatMoney(Math.abs(displayRemaining)) : formatMoney(0)}
          subtitle={
            displayLimit === 0
              ? 'Set a budget to track remaining amount'
              : displayRemaining >= 0
              ? 'Available to spend this month'
              : 'Exceeded planned budget'
          }
          icon={displayRemaining >= 0 ? CheckCircle2 : AlertTriangle}
          variant={displayLimit === 0 ? 'default' : displayRemaining >= 0 ? 'income' : 'expense'}
        />
      </div>

      {/* Overall Monthly Budget Highlight Card */}
      {overallBudget && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                Overall Monthly Budget
              </span>
              <h3 className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(overallBudget.progress.spent)}{' '}
                <span className="text-base font-medium text-slate-400">
                  / {formatMoney(overallBudget.progress.limit)}
                </span>
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {overallBudget.progress.isExceeded
                  ? `Exceeded by ${formatMoney(Math.abs(overallBudget.progress.remaining))}`
                  : `${formatMoney(overallBudget.progress.remaining)} remaining (${(
                      100 - overallBudget.progress.percentage
                    ).toFixed(1)}% left)`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenEdit(overallBudget)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeletingBudget(overallBudget)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>

          <div className="mt-5">
            <ProgressBar percentage={overallBudget.progress.percentage} height="h-3.5" />
            <div className="mt-2 flex items-center justify-between text-xs font-medium">
              <span
                className={
                  overallBudget.progress.status === 'exceeded'
                    ? 'text-rose-600 dark:text-rose-400'
                    : overallBudget.progress.status === 'warning'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }
              >
                {overallBudget.progress.status === 'exceeded'
                  ? 'Budget exceeded'
                  : overallBudget.progress.status === 'warning'
                  ? 'Approaching limit'
                  : 'On track'}
              </span>
              <span className="tabular-nums text-slate-600 dark:text-slate-400">
                {overallBudget.progress.percentage}% used
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Category-wise Budgets Grid */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Category-wise Budgets
        </h3>

        {monthBudgets.length === 0 ? (
          <EmptyState
            icon={PiggyBank}
            title={`No budgets for ${formatMonthLabel(selectedMonth)}`}
            description="Create an overall monthly budget or set individual limits for categories like Food & Dining, Groceries, or Rent."
            actionLabel="Set Your First Budget"
            onAction={handleOpenAdd}
          />
        ) : categoryBudgets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            You have an overall monthly budget set. Add category-wise budgets for finer tracking.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {categoryBudgets.map((budget) => {
              const color = getCategoryColor(budget.category);
              const { spent, limit, remaining, percentage, status, isExceeded } =
                budget.progress;

              return (
                <div
                  key={budget.id}
                  className={`rounded-2xl border bg-white p-5 shadow-xs transition dark:bg-slate-900 ${
                    isExceeded
                      ? 'border-rose-300 dark:border-rose-500/40'
                      : 'border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <h4 className="font-semibold text-slate-900 dark:text-white">
                        {budget.category}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(budget)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                        aria-label={`Edit ${budget.category} budget`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingBudget(budget)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        aria-label={`Delete ${budget.category} budget`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatMoney(spent)}
                    </p>
                    <p className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                      of {formatMoney(limit)}
                    </p>
                  </div>

                  <div className="mt-3">
                    <ProgressBar percentage={percentage} height="h-2.5" />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold ${
                        status === 'exceeded'
                          ? 'text-rose-600 dark:text-rose-400'
                          : status === 'warning'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {isExceeded
                        ? `Exceeded by ${formatMoney(Math.abs(remaining))}`
                        : `${formatMoney(remaining)} remaining`}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-600 dark:text-slate-400">
                      {percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Budget Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBudget(null);
        }}
        title={editingBudget ? 'Edit Budget' : 'Create Budget'}
      >
        <BudgetForm
          initialData={editingBudget}
          defaultMonth={selectedMonth}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingBudget(null);
          }}
        />
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingBudget)}
        onClose={() => setDeletingBudget(null)}
        onConfirm={() => {
          if (deletingBudget) {
            deleteBudget(deletingBudget.id);
          }
        }}
        title="Delete Budget"
        message={`Are you sure you want to delete the "${deletingBudget?.category || ''}" budget for ${formatMonthLabel(
          deletingBudget?.month
        )}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
