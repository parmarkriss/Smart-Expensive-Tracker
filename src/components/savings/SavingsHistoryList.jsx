import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatDate } from '../../utils/formatters';

// Reusable responsive list/table showing separate savings deposits and withdrawals
export default function SavingsHistoryList({ records, onEdit, onDelete }) {
  const { formatMoney } = useFinance();

  return (
    <div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="py-3 pr-4">Description</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="py-3 pl-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {records.map((item) => {
              const isDeposit = item.type === 'deposit';
              return (
                <tr
                  key={item.id}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isDeposit
                            ? 'bg-[#5638F5]/10 text-[#5638F5] dark:bg-[#5638F5]/20 dark:text-purple-300'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                        }`}
                      >
                        {isDeposit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <span className="font-medium text-slate-900 dark:text-white">
                        {item.description}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">
                    {formatDate(item.date)}
                  </td>

                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isDeposit
                          ? 'bg-[#5638F5]/10 text-[#5638F5] dark:bg-[#5638F5]/20 dark:text-purple-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                      }`}
                    >
                      {item.type}
                    </span>
                  </td>

                  <td
                    className={`px-4 py-3.5 text-right font-semibold tabular-nums ${
                      isDeposit
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {isDeposit ? '+' : '-'}
                    {formatMoney(item.amount)}
                  </td>

                  <td className="py-3.5 pl-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                        title="Edit record"
                        aria-label={`Edit ${item.description}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        title="Delete record"
                        aria-label={`Delete ${item.description}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="space-y-3 md:hidden">
        {records.map((item) => {
          const isDeposit = item.type === 'deposit';
          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isDeposit
                        ? 'bg-[#5638F5]/10 text-[#5638F5] dark:bg-[#5638F5]/20 dark:text-purple-300'
                        : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                    }`}
                  >
                    {isDeposit ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {item.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {item.type} • {formatDate(item.date)}
                    </p>
                  </div>
                </div>
                <p
                  className={`shrink-0 text-sm font-bold tabular-nums ${
                    isDeposit
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {isDeposit ? '+' : '-'}
                  {formatMoney(item.amount)}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
