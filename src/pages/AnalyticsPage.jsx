import { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Flame,
  PieChart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import CategoryPieChart from '../components/charts/CategoryPieChart';
import IncomeExpenseChart from '../components/charts/IncomeExpenseChart';
import SpendingTrendChart from '../components/charts/SpendingTrendChart';
import EmptyState from '../components/common/EmptyState';
import StatCard from '../components/common/StatCard';
import { useFinance } from '../context/FinanceContext';
import {
  buildMonthlyReportData,
  buildWeeklyReportData,
  buildYearlyReportData,
  calculateCategoryBreakdown,
  calculateTotalExpenses,
  calculateTotalIncome,
  getHighestSpendingCategory,
} from '../utils/calculations';
import { formatMonthLabel, getCurrentMonthKey } from '../utils/formatters';

export default function AnalyticsPage() {
  const { transactions, formatMoney } = useFinance();

  const [reportPeriod, setReportPeriod] = useState('monthly'); // weekly | monthly | yearly
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));

  // Build available years dropdown from user's transactions + current year
  const currentYear = new Date().getFullYear();
  const yearSet = new Set([String(currentYear), String(currentYear - 1)]);
  transactions.forEach((tx) => {
    if (tx.date && tx.date.length >= 4) {
      yearSet.add(tx.date.slice(0, 4));
    }
  });
  const availableYears = Array.from(yearSet).sort((a, b) => b.localeCompare(a));

  // Choose report dataset based on active tab
  let report;
  let periodLabel;

  if (reportPeriod === 'weekly') {
    report = buildWeeklyReportData(transactions);
    periodLabel = 'Last 7 Days';
  } else if (reportPeriod === 'yearly') {
    report = buildYearlyReportData(transactions, selectedYear);
    periodLabel = `Year ${selectedYear}`;
  } else {
    report = buildMonthlyReportData(transactions, selectedMonth);
    periodLabel = formatMonthLabel(selectedMonth);
  }

  const periodIncome = calculateTotalIncome(report.transactions);
  const periodExpense = calculateTotalExpenses(report.transactions);
  const periodSavings = periodIncome - periodExpense;
  const avgDailyExpense = report.daysCount > 0 ? periodExpense / report.daysCount : 0;

  const categoryBreakdown = calculateCategoryBreakdown(report.transactions, 'expense');
  const highestCategory = getHighestSpendingCategory(report.transactions);

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Analytics & Reports
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Showing actual data for {periodLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Weekly / Monthly / Yearly tabs */}
          <div
            className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            role="tablist"
            aria-label="Report period"
          >
            {['weekly', 'monthly', 'yearly'].map((period) => (
              <button
                key={period}
                type="button"
                role="tab"
                aria-selected={reportPeriod === period}
                onClick={() => setReportPeriod(period)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  reportPeriod === period
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          {/* Contextual month or year picker */}
          {reportPeriod === 'monthly' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select month"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 shadow-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          )}

          {reportPeriod === 'yearly' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Select year"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 shadow-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Period Income"
          value={formatMoney(periodIncome)}
          subtitle={periodLabel}
          icon={TrendingUp}
          variant="income"
        />
        <StatCard
          title="Period Expenses"
          value={formatMoney(periodExpense)}
          subtitle={`Net: ${formatMoney(periodSavings)}`}
          icon={TrendingDown}
          variant="expense"
        />
        <StatCard
          title="Avg Daily Expense"
          value={formatMoney(avgDailyExpense)}
          subtitle={`Averaged over ${report.daysCount} day(s)`}
          icon={Calendar}
          variant="savings"
        />
        <StatCard
          title="Top Category"
          value={highestCategory ? highestCategory.name : 'None'}
          subtitle={
            highestCategory
              ? `${formatMoney(highestCategory.value)} (${highestCategory.percentage}%)`
              : 'No expenses in this period'
          }
          icon={Flame}
          variant="warning"
        />
      </div>

      {/* Income vs Expense Comparison Chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Income vs Expense Comparison
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Side-by-side breakdown for {periodLabel}
          </p>
        </div>

        {report.transactions.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title={`No transactions in ${periodLabel}`}
            description="Select another period or add transactions to view this chart."
          />
        ) : (
          <IncomeExpenseChart data={report.chartData} height={310} />
        )}
      </div>

      {/* Spending Trend + Category Pie Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Spending Trend
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              How your expenses changed during {periodLabel}
            </p>
          </div>
          {periodExpense === 0 ? (
            <EmptyState
              icon={TrendingDown}
              title="No expenses to plot"
              description="Once you log expenses for this period, the spending trend line will appear here."
            />
          ) : (
            <SpendingTrendChart data={report.chartData} height={275} />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Category Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Expense share by category
            </p>
          </div>
          {categoryBreakdown.length === 0 ? (
            <EmptyState
              icon={PieChart}
              title="No category data"
              description="No expenses recorded for this period."
            />
          ) : (
            <CategoryPieChart data={categoryBreakdown} height={220} />
          )}
        </div>
      </div>

      {/* Detailed Category Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
          Category-wise Spending Details
        </h3>

        {categoryBreakdown.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No category spending data available for {periodLabel}.
          </p>
        ) : (
          <div className="space-y-4">
            {categoryBreakdown.map((item) => (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium text-slate-900 dark:text-white">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {item.percentage}%
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatMoney(item.value)}
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
