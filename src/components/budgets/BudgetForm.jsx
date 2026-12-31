import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../../constants/categories';
import { getCurrentMonthKey } from '../../utils/formatters';
import { validateBudgetForm } from '../../utils/validation';

// Controlled form for creating or editing an Overall Monthly or Category-wise Budget
export default function BudgetForm({
  initialData = null,
  defaultMonth = getCurrentMonthKey(),
  onSubmit,
  onCancel,
}) {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    category: initialData?.category || 'Overall',
    month: initialData?.month || defaultMonth,
    amount: initialData ? String(initialData.amount) : '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        category: initialData.category,
        month: initialData.month,
        amount: String(initialData.amount),
      });
    } else {
      setFormData({
        category: 'Overall',
        month: defaultMonth,
        amount: '',
      });
    }
    setErrors({});
    setSubmitError('');
  }, [initialData, defaultMonth]);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setSubmitError('');
  }

  function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validateBudgetForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const result = onSubmit(formData);
    if (result && !result.success) {
      setSubmitError(result.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {submitError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="budget-category"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Budget Type / Category
        </label>
        <select
          id="budget-category"
          name="category"
          value={formData.category}
          onChange={handleChange}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="Overall">Overall Monthly Budget (All Expenses)</option>
          {EXPENSE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        {errors.category && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {errors.category}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="budget-month"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Month
          </label>
          <input
            id="budget-month"
            type="month"
            name="month"
            value={formData.month}
            onChange={handleChange}
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
              errors.month
                ? 'border-rose-400 focus:ring-rose-500/20'
                : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
            }`}
          />
          {errors.month && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.month}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="budget-amount"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Budget Limit
          </label>
          <input
            id="budget-amount"
            type="number"
            name="amount"
            step="0.01"
            min="0"
            value={formData.amount}
            onChange={handleChange}
            placeholder="e.g. 15000"
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
              errors.amount
                ? 'border-rose-400 focus:ring-rose-500/20'
                : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
            }`}
          />
          {errors.amount && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.amount}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          {isEditing ? 'Update Budget' : 'Save Budget'}
        </button>
      </div>
    </form>
  );
}
