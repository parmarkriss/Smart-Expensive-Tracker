import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Landmark,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import StatCard from '../components/common/StatCard';
import SavingsForm from '../components/savings/SavingsForm';
import SavingsHistoryList from '../components/savings/SavingsHistoryList';
import { useFinance } from '../context/FinanceContext';
import {
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayDateString,
} from '../utils/formatters';
import {
  calculateGoalProgress,
  calculateMonthlyExpenseAnalysis,
  calculateSmartSavingsSuggestion,
  calculateTotalSavings,
} from '../utils/savingsCalculations';
import {
  validateMonthlyIncome,
  validateSavingsGoal,
} from '../utils/validation';

// Helper to build a sensible default date inside the selected YYYY-MM month
function getDefaultDateForMonth(monthKey) {
  if (monthKey === getCurrentMonthKey()) {
    return getTodayDateString();
  }
  const [year, month] = monthKey.split('-').map(Number);
  const maxDay = new Date(year, month, 0).getDate();
  const safeDay = String(Math.min(new Date().getDate(), maxDay)).padStart(2, '0');
  return `${monthKey}-${safeDay}`;
}

export default function SavingsPlannerPage() {
  const {
    transactions,
    budgets,
    savingsRecords,
    savingsGoal,
    formatMoney,
    setMonthlySalary,
    addSavingsRecord,
    updateSavingsRecord,
    deleteSavingsRecord,
    updateSavingsGoal,
  } = useFinance();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [historyFilter, setHistoryFilter] = useState('all'); // all | deposit | withdrawal

  // Monthly salary quick-edit state (reuses existing Salary income transaction)
  const [salaryInput, setSalaryInput] = useState('');
  const [salaryError, setSalaryError] = useState('');

  // Savings goal modal state
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState('');
  const [goalError, setGoalError] = useState('');

  // Savings deposit / withdrawal / edit modal state
  const [savingsModal, setSavingsModal] = useState({
    isOpen: false,
    type: 'deposit',
    suggestedAmount: null,
    initialDescription: '',
    initialData: null,
  });
  const [deletingRecord, setDeletingRecord] = useState(null);

  // Live financial calculations using REAL user transactions & separate savings ledger
  const totalSavings = calculateTotalSavings(savingsRecords);
  const analysis = calculateMonthlyExpenseAnalysis(
    transactions,
    budgets,
    savingsRecords,
    selectedMonth
  );
  const suggestion = calculateSmartSavingsSuggestion(
    analysis,
    savingsGoal,
    totalSavings
  );
  const goalProgress = calculateGoalProgress(totalSavings, savingsGoal);

  // Keep the inline monthly salary input synced when month or salary transaction changes
  useEffect(() => {
    setSalaryInput(analysis.monthlySalary > 0 ? String(analysis.monthlySalary) : '');
    setSalaryError('');
  }, [selectedMonth, analysis.monthlySalary]);

  // Filter and sort savings history (newest date first)
  const filteredHistory = [...savingsRecords]
    .filter((item) => historyFilter === 'all' || item.type === historyFilter)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const clampedGoalBar = Math.min(Math.max(goalProgress.percentage, 0), 100);

  function handleSalarySubmit(event) {
    event.preventDefault();
    const error = validateMonthlyIncome(salaryInput);
    if (error) {
      setSalaryError(error);
      return;
    }
    setSalaryError('');
    setMonthlySalary(selectedMonth, salaryInput);
  }

  function handleOpenGoalModal() {
    setGoalInput(savingsGoal > 0 ? String(savingsGoal) : '');
    setGoalError('');
    setIsGoalModalOpen(true);
  }

  function handleGoalSubmit(event) {
    event.preventDefault();
    const error = validateSavingsGoal(goalInput);
    if (error) {
      setGoalError(error);
      return;
    }
    updateSavingsGoal(goalInput);
    setIsGoalModalOpen(false);
  }

  function handleOpenSuggestedDeposit() {
    setSavingsModal({
      isOpen: true,
      type: 'deposit',
      suggestedAmount: suggestion.suggestedAmount,
      initialDescription: `${formatMonthLabel(selectedMonth)} Smart Savings`,
      initialData: null,
    });
  }

  function handleOpenManualDeposit() {
    setSavingsModal({
      isOpen: true,
      type: 'deposit',
      suggestedAmount: null,
      initialDescription: 'Manual savings deposit',
      initialData: null,
    });
  }

  function handleOpenWithdraw() {
    setSavingsModal({
      isOpen: true,
      type: 'withdrawal',
      suggestedAmount: null,
      initialDescription: 'Savings withdrawal',
      initialData: null,
    });
  }

  function handleOpenEditRecord(record) {
    setSavingsModal({
      isOpen: true,
      type: record.type,
      suggestedAmount: null,
      initialDescription: record.description,
      initialData: record,
    });
  }

  function handleCloseSavingsModal() {
    setSavingsModal({
      isOpen: false,
      type: 'deposit',
      suggestedAmount: null,
      initialDescription: '',
      initialData: null,
    });
  }

  function handleSavingsFormSubmit(formData) {
    let result;
    if (savingsModal.initialData) {
      result = updateSavingsRecord(savingsModal.initialData.id, formData);
    } else {
      result = addSavingsRecord(formData);
    }

    if (result.success) {
      handleCloseSavingsModal();
    }
    return result;
  }

  return (
    <div className="space-y-6">
      {/* Page Header & Actions */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Monthly Savings Planner
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Plan realistic savings for {formatMonthLabel(selectedMonth)} without altering your normal expenses
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5 xl:flex-nowrap">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Select planner month"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs outline-none focus:border-[#5638F5] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleOpenWithdraw}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowUpRight className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Withdraw
          </button>
          <button
            type="button"
            onClick={handleOpenManualDeposit}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#5638F5] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#472bd9]"
          >
            <Plus className="h-4 w-4" />
            Add Money
          </button>
        </div>
      </div>

      {/* My Savings Dashboard KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Savings"
          value={formatMoney(totalSavings)}
          subtitle="All-time deposits minus withdrawals"
          icon={Landmark}
          variant="default"
        />
        <StatCard
          title="Month Deposits"
          value={formatMoney(analysis.monthlyDeposits)}
          subtitle={
            analysis.monthlyWithdrawals > 0
              ? `Withdrawn: ${formatMoney(analysis.monthlyWithdrawals)}`
              : `In ${formatMonthLabel(selectedMonth)}`
          }
          icon={ArrowDownLeft}
          variant="income"
        />
        <StatCard
          title="Savings Goal"
          value={savingsGoal > 0 ? formatMoney(savingsGoal) : 'Not set'}
          subtitle={
            savingsGoal > 0
              ? goalProgress.isGoalReached
                ? 'Goal achieved!'
                : `${formatMoney(goalProgress.remainingToGoal)} remaining`
              : 'Click Set Goal below to track progress'
          }
          icon={Target}
          variant="savings"
        />
        <StatCard
          title="Available Balance"
          value={formatMoney(analysis.availableBalance)}
          subtitle="Income − Expenses − Net Savings"
          icon={Wallet}
          variant={analysis.availableBalance >= 0 ? 'default' : 'expense'}
        />
      </div>

      {/* Savings Goal Progress Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5638F5]/10 text-[#5638F5] dark:bg-[#5638F5]/20 dark:text-purple-300">
              {goalProgress.isGoalReached ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              ) : (
                <Target className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Savings Goal Progress
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {savingsGoal > 0
                  ? goalProgress.isGoalReached
                    ? `Congratulations! You reached your ${formatMoney(savingsGoal)} savings goal.`
                    : `${formatMoney(totalSavings)} saved of ${formatMoney(savingsGoal)} goal (${formatMoney(goalProgress.remainingToGoal)} to go)`
                  : 'Set a target savings goal to track how close you are.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenGoalModal}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#5638F5] hover:text-[#5638F5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Pencil className="h-3.5 w-3.5" />
            {savingsGoal > 0 ? 'Update Goal' : 'Set Goal'}
          </button>
        </div>

        <div className="mt-4">
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-3 rounded-full transition-all duration-300 ${
                goalProgress.isGoalReached ? 'bg-emerald-500' : 'bg-[#5638F5]'
              }`}
              style={{ width: `${clampedGoalBar}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{goalProgress.isGoalReached ? 'Completed' : 'Progress'}</span>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
              {savingsGoal > 0 ? `${goalProgress.percentage}%` : '0%'}
            </span>
          </div>
        </div>
      </div>

      {/* Smart Savings Suggestion Card + Monthly Income & Expense Analysis */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Smart Suggestion Highlight Card */}
        <div className="flex flex-col justify-between rounded-2xl bg-[#5638F5] p-6 text-white shadow-sm xl:col-span-2">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Savings Suggestion
            </div>

            <p className="mt-4 text-xs uppercase tracking-wide text-purple-200">
              Recommended to save ({formatMonthLabel(selectedMonth)})
            </p>
            <p className="mt-1 text-4xl font-bold tabular-nums">
              {formatMoney(suggestion.suggestedAmount)}
            </p>

            <p className="mt-3 text-sm leading-relaxed text-purple-100">
              {suggestion.reason}
            </p>
          </div>

          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/12 p-3.5 text-xs backdrop-blur-xs">
              <div>
                <p className="text-purple-200">Available Now</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums">
                  {formatMoney(analysis.availableBalance)}
                </p>
              </div>
              <div>
                <p className="text-purple-200">Flexible Balance Left</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums">
                  {formatMoney(suggestion.remainingFlexibleBalance)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenSuggestedDeposit}
              disabled={suggestion.suggestedAmount <= 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#5638F5] shadow-xs transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Landmark className="h-4 w-4" />
              Add to Savings
            </button>
          </div>
        </div>

        {/* Monthly Income & Expense Analysis Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Monthly Income & Expense Analysis
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Reuses your real {formatMonthLabel(selectedMonth)} transactions. Updating salary updates your existing Salary income entry.
          </p>

          {/* Inline Monthly Salary Form */}
          <form onSubmit={handleSalarySubmit} noValidate className="mt-4">
            <label
              htmlFor="planner-salary"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Monthly Salary ({formatMonthLabel(selectedMonth)})
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="planner-salary"
                type="number"
                step="0.01"
                min="0"
                value={salaryInput}
                onChange={(e) => {
                  setSalaryInput(e.target.value);
                  setSalaryError('');
                }}
                placeholder="Enter your monthly salary (e.g. 30000)"
                className={`flex-1 rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none transition focus:bg-white focus:ring-2 dark:bg-slate-800 dark:text-white ${
                  salaryError
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-[#5638F5] focus:ring-[#5638F5]/20 dark:border-slate-700'
                }`}
              />
              <button
                type="submit"
                className="rounded-xl bg-[#5638F5] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#472bd9]"
              >
                {analysis.monthlySalary > 0 ? 'Update Salary' : 'Save Salary'}
              </button>
            </div>
            {salaryError && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                {salaryError}
              </p>
            )}
          </form>

          {/* Real Data Breakdown Rows */}
          <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium text-slate-700 dark:text-slate-200">
                  Monthly Income
                </p>
                {analysis.otherIncome > 0 && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Salary {formatMoney(analysis.monthlySalary)} + Other Income{' '}
                    {formatMoney(analysis.otherIncome)}
                  </p>
                )}
              </div>
              <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatMoney(analysis.monthlyIncome)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium text-slate-700 dark:text-slate-200">
                  Total Monthly Expenses
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Essential: {formatMoney(analysis.essentialExpenses)} • Non-essential:{' '}
                  {formatMoney(analysis.nonEssentialExpenses)}
                </p>
              </div>
              <span className="font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                −{formatMoney(analysis.monthlyExpenses)}
              </span>
            </div>

            <div className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium text-slate-700 dark:text-slate-200">
                  Net Savings Transfers
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Deposits {formatMoney(analysis.monthlyDeposits)} − Withdrawals{' '}
                  {formatMoney(analysis.monthlyWithdrawals)}
                </p>
              </div>
              <span className="font-semibold tabular-nums text-[#5638F5] dark:text-purple-300">
                {analysis.netSavingsTransfers >= 0 ? '−' : '+'}
                {formatMoney(Math.abs(analysis.netSavingsTransfers))}
              </span>
            </div>

            <div className="flex items-center justify-between py-3.5 text-sm">
              <p className="font-semibold text-slate-900 dark:text-white">
                Remaining Available Balance
              </p>
              <span
                className={`text-base font-bold tabular-nums ${
                  analysis.availableBalance >= 0
                    ? 'text-slate-900 dark:text-white'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatMoney(analysis.availableBalance)}
              </span>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            Savings transfers are kept separate — depositing to savings never increases Total Expenses, and withdrawing never counts as Income.
          </p>
        </div>
      </div>

      {/* Savings History Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Savings History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separate ledger of all your savings deposits and withdrawals
            </p>
          </div>

          <div
            className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800"
            role="tablist"
            aria-label="Filter savings history"
          >
            {['all', 'deposit', 'withdrawal'].map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={historyFilter === tab}
                onClick={() => setHistoryFilter(tab)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                  historyFilter === tab
                    ? 'bg-white text-[#5638F5] shadow-xs dark:bg-slate-900 dark:text-purple-300'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All' : `${tab}s`}
              </button>
            ))}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <EmptyState
            icon={Landmark}
            title={
              savingsRecords.length === 0
                ? 'No savings records yet'
                : `No ${historyFilter} records found`
            }
            description={
              savingsRecords.length === 0
                ? 'Use "Add to Savings" or "Add Money" to record your first savings deposit.'
                : 'Switch tabs or add a new savings deposit or withdrawal.'
            }
            actionLabel={savingsRecords.length === 0 ? 'Add Money to Savings' : undefined}
            onAction={savingsRecords.length === 0 ? handleOpenManualDeposit : undefined}
          />
        ) : (
          <SavingsHistoryList
            records={filteredHistory}
            onEdit={handleOpenEditRecord}
            onDelete={(record) => setDeletingRecord(record)}
          />
        )}
      </div>

      {/* Add / Withdraw / Edit Savings Modal */}
      <Modal
        isOpen={savingsModal.isOpen}
        onClose={handleCloseSavingsModal}
        title={
          savingsModal.initialData
            ? 'Edit Savings Record'
            : savingsModal.suggestedAmount !== null
            ? 'Confirm Savings Deposit'
            : savingsModal.type === 'withdrawal'
            ? 'Withdraw from Savings'
            : 'Add Money to Savings'
        }
      >
        <SavingsForm
          initialType={savingsModal.type}
          suggestedAmount={savingsModal.suggestedAmount}
          initialDescription={savingsModal.initialDescription}
          defaultDate={getDefaultDateForMonth(selectedMonth)}
          initialData={savingsModal.initialData}
          availableBalance={analysis.availableBalance}
          totalSavings={totalSavings}
          onSubmit={handleSavingsFormSubmit}
          onCancel={handleCloseSavingsModal}
        />
      </Modal>

      {/* Set / Update Savings Goal Modal */}
      <Modal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        title="Set Savings Goal"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleGoalSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="savings-goal-input"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Target Savings Goal
            </label>
            <input
              id="savings-goal-input"
              type="number"
              step="0.01"
              min="0"
              value={goalInput}
              onChange={(e) => {
                setGoalInput(e.target.value);
                setGoalError('');
              }}
              placeholder="e.g. 50000 (enter 0 to clear)"
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
                goalError
                  ? 'border-rose-400 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-[#5638F5] focus:ring-[#5638F5]/20 dark:border-slate-700'
              }`}
            />
            {goalError && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                {goalError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsGoalModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5638F5] px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#472bd9]"
            >
              Save Goal
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Savings Record Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingRecord)}
        onClose={() => setDeletingRecord(null)}
        onConfirm={() => {
          if (deletingRecord) {
            deleteSavingsRecord(deletingRecord.id);
          }
        }}
        title="Delete Savings Record"
        message={`Are you sure you want to delete "${deletingRecord?.description || ''}" (${formatMoney(
          deletingRecord?.amount || 0
        )})?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
