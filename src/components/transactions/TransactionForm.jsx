import { useEffect, useState } from 'react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../constants/categories';
import { getTodayDateString } from '../../utils/formatters';
import { validateTransactionForm } from '../../utils/validation';

// Controlled form component used for both Adding and Editing transactions
export default function TransactionForm({ initialData = null, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    type: initialData?.type || 'expense',
    category: initialData?.category || EXPENSE_CATEGORIES[0],
    amount: initialData ? String(initialData.amount) : '',
    date: initialData?.date || getTodayDateString(),
    description: initialData?.description || '',
  });
  const [errors, setErrors] = useState({});

  // Sync form when switching between adding and editing a different transaction
  useEffect(() => {
    if (initialData) {
      setFormData({
        type: initialData.type,
        category: initialData.category,
        amount: String(initialData.amount),
        date: initialData.date,
        description: initialData.description,
      });
    } else {
      setFormData({
        type: 'expense',
        category: EXPENSE_CATEGORIES[0],
        amount: '',
        date: getTodayDateString(),
        description: '',
      });
    }
    setErrors({});
  }, [initialData]);

  // Show different category options depending on Income vs Expense
  const categories =
    formData.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTypeChange(nextType) {
    const nextCategories =
      nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setFormData((prev) => ({
      ...prev,
      type: nextType,
      category: nextCategories[0],
    }));
    setErrors((prev) => ({ ...prev, type: '', category: '' }));
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validateTransactionForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit(formData);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Transaction type toggle */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Transaction type
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              formData.type === 'expense'
                ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              formData.type === 'income'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Income
          </button>
        </div>
      </div>

      {/* Category & Amount */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="tx-category"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Category
          </label>
          <select
            id="tx-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
              errors.category
                ? 'border-rose-400 focus:ring-rose-500/20'
                : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
            }`}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.category}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="tx-amount"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Amount
          </label>
          <input
            id="tx-amount"
            type="number"
            name="amount"
            step="0.01"
            min="0"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0.00"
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

      {/* Date */}
      <div>
        <label
          htmlFor="tx-date"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Date
        </label>
        <input
          id="tx-date"
          type="date"
          name="date"
          value={formData.date}
          onChange={handleChange}
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
            errors.date
              ? 'border-rose-400 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
          }`}
        />
        {errors.date && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {errors.date}
          </p>
        )}
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="tx-description"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Description
        </label>
        <input
          id="tx-description"
          type="text"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="e.g. Monthly salary, grocery shopping, metro card"
          maxLength={120}
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
            errors.description
              ? 'border-rose-400 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
          }`}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {errors.description}
          </p>
        )}
      </div>

      {/* Action buttons */}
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
          {isEditing ? 'Save Changes' : 'Add Transaction'}
        </button>
      </div>
    </form>
  );
}
