import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Info,
  Lightbulb,
  ShieldAlert,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  calculateTotalExpenses,
  calculateTotalIncome,
  generateSmartInsights,
  getTransactionsForMonth,
} from '../utils/calculations';
import { formatMonthLabel, getCurrentMonthKey } from '../utils/formatters';

export default function InsightsPage() {
  const { transactions, budgets, formatMoney } = useFinance();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());

  const insights = generateSmartInsights(
    transactions,
    budgets,
    selectedMonth,
    formatMoney
  );

  const monthTx = getTransactionsForMonth(transactions, selectedMonth);
  const monthIncome = calculateTotalIncome(monthTx);
  const monthExpense = calculateTotalExpenses(monthTx);
  const monthSavings = monthIncome - monthExpense;
  const savingsPct =
    monthIncome > 0 ? ((monthSavings / monthIncome) * 100).toFixed(1) : '0.0';

  // Pick icon and color styling for each insight type
  function getInsightStyle(type) {
    if (type === 'positive') {
      return {
        icon: CheckCircle2,
        card: 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-500/25 dark:bg-emerald-500/5',
        iconBox: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
      };
    }
    if (type === 'danger') {
      return {
        icon: ShieldAlert,
        card: 'border-rose-200/80 bg-rose-50/40 dark:border-rose-500/25 dark:bg-rose-500/5',
        iconBox: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
        badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
      };
    }
    if (type === 'warning') {
      return {
        icon: AlertTriangle,
        card: 'border-amber-200/80 bg-amber-50/40 dark:border-amber-500/25 dark:bg-amber-500/5',
        iconBox: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
      };
    }
    if (type === 'category') {
      return {
        icon: Flame,
        card: 'border-indigo-200/80 bg-indigo-50/40 dark:border-indigo-500/25 dark:bg-indigo-500/5',
        iconBox: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400',
        badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
      };
    }
    return {
      icon: Info,
      card: 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900',
      iconBox: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
      badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    };
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Smart Insights
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Simple rule-based analysis generated directly from your {formatMonthLabel(selectedMonth)} data
          </p>
        </div>

        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          aria-label="Select month for insights"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {/* Month snapshot strip */}
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-indigo-600 to-indigo-700 p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
              <Lightbulb className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">
                {formatMonthLabel(selectedMonth)} Financial Snapshot
              </h3>
              <p className="mt-0.5 text-sm text-indigo-100">
                Calculated locally with JavaScript — no external AI API required.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-white/15 pt-4 sm:grid-cols-3 sm:gap-4 md:border-t-0 md:pt-0">
            <div>
              <p className="text-xs text-indigo-200">Income</p>
              <p className="mt-0.5 text-base font-bold tabular-nums">
                {formatMoney(monthIncome)}
              </p>
            </div>
            <div>
              <p className="text-xs text-indigo-200">Expenses</p>
              <p className="mt-0.5 text-base font-bold tabular-nums">
                {formatMoney(monthExpense)}
              </p>
            </div>
            <div>
              <p className="text-xs text-indigo-200">Savings Rate</p>
              <p className="mt-0.5 text-base font-bold tabular-nums">{savingsPct}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Insights Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {insights.map((insight) => {
          const style = getInsightStyle(insight.type);
          const Icon = style.icon;

          return (
            <div
              key={insight.id}
              className={`flex items-start gap-4 rounded-2xl border p-5 shadow-xs transition hover:shadow-sm ${style.card}`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.iconBox}`}
              >
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {insight.title}
                  </h4>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${style.badge}`}
                  >
                    {insight.metric}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {insight.message}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick next actions */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <p className="mr-auto text-sm text-slate-600 dark:text-slate-300">
          Want to improve these insights? Update your entries or review your category limits.
        </p>
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Manage Transactions
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/budgets"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Review Budgets
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
